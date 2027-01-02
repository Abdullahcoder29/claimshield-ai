import { NextRequest, NextResponse } from "next/server";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import { analyzeText } from "@/lib/analyze";
import { checkApiRateLimit } from "@/lib/rate-limit";
import { consumeMonthlyUsage, monthlyUsageResponse } from "@/lib/monthly-usage";

export const runtime = "nodejs";
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_REQUEST_BYTES = 4 * 1024 * 1024 + 64 * 1024;
const MAX_PDF_PAGES = 30;
const MAX_EXTRACTED_CHARACTERS = 200_000;

function hasBytes(buffer: Buffer, expected: number[]) {
  return expected.every((value, index) => buffer[index] === value);
}

export async function POST(request: NextRequest) {
  const rateLimit = await checkApiRateLimit("analyze");
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: rateLimit.reason === "limited" ? "Too many analysis requests. Please wait one minute and try again." : "Request protection is temporarily unavailable. Please try again shortly." },
      { status: rateLimit.reason === "limited" ? 429 : 503, headers: { "Cache-Control": "no-store", ...(rateLimit.reason === "limited" ? { "Retry-After": "60" } : {}) } }
    );
  }
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: "Request is too large. Upload one file no larger than 4 MB." }, {
        status: 413,
        headers: { "Cache-Control": "no-store" }
      });
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload one PDF, DOCX or TXT file." }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File must be non-empty and no larger than 4 MB." }, { status: 413 });
    }

    const safeName = file.name.split(/[\\\\/]/).pop()?.slice(0, 120) || "uploaded-document";
    const extension = safeName.toLowerCase().split(".").pop();
    if (!extension || !["pdf", "docx", "txt"].includes(extension)) {
      return NextResponse.json({ error: "Unsupported file type. Use PDF, DOCX or TXT." }, { status: 415 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let extracted = "";
    if (extension === "pdf") {
      if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
        return NextResponse.json({ error: "The file does not appear to be a valid PDF." }, { status: 415 });
      }
      // Stop text extraction just beyond the accepted page limit, rather than
      // processing every page of an oversized PDF before rejecting it.
      const result = await pdf(buffer, { max: MAX_PDF_PAGES + 1 });
      if (result.numpages > MAX_PDF_PAGES) {
        return NextResponse.json({ error: "PDFs are limited to 30 pages in this version." }, { status: 413 });
      }
      extracted = result.text;
    } else if (extension === "docx") {
      if (!hasBytes(buffer, [0x50, 0x4b, 0x03, 0x04])) {
        return NextResponse.json({ error: "The file does not appear to be a valid DOCX document." }, { status: 415 });
      }
      const result = await mammoth.extractRawText({ buffer });
      extracted = result.value;
    } else {
      if (buffer.includes(0)) {
        return NextResponse.json({ error: "TXT file contains binary data and cannot be read as plain text." }, { status: 415 });
      }
      try {
        extracted = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
      } catch {
        return NextResponse.json({ error: "TXT file must use valid UTF-8 text encoding." }, { status: 415 });
      }
    }

    const normalized = extracted.trim();
    if (!normalized) {
      return NextResponse.json({ error: "No readable text found. Scanned PDFs need OCR, which is not enabled." }, { status: 422 });
    }
    if (normalized.length > MAX_EXTRACTED_CHARACTERS) {
      return NextResponse.json({ error: "Extracted text exceeds the 200,000 character limit." }, { status: 413 });
    }

    const monthly = await consumeMonthlyUsage("analyze");
    const monthlyError = monthlyUsageResponse(monthly);
    if (monthlyError) return NextResponse.json({ error: monthlyError.error }, { status: monthlyError.status, headers: { "Cache-Control": "no-store" } });

    return NextResponse.json({ analysis: analyzeText(normalized, safeName), usage: monthly }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch {
    return NextResponse.json({ error: "The document could not be processed. Check the file and try again." }, {
      status: 400,
      headers: { "Cache-Control": "no-store" }
    });
  }
}