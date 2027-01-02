import { NextRequest, NextResponse } from "next/server";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import { compareEvidenceDocuments } from "@/lib/evidence-match";
import { checkApiRateLimit } from "@/lib/rate-limit";
import { consumeMonthlyUsage, monthlyUsageResponse } from "@/lib/monthly-usage";

export const runtime = "nodejs";
const MAX_FILES = 5;
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_REQUEST_BYTES = 4 * 1024 * 1024 + 64 * 1024;
const MAX_PDF_PAGES = 30;
const MAX_EXTRACTED_CHARACTERS = 200_000;

function hasBytes(buffer: Buffer, expected: number[]) {
  return expected.every((value, index) => buffer[index] === value);
}

async function extract(file: File): Promise<{ fileName: string; text: string }> {
  if (file.size === 0 || file.size > MAX_BYTES) throw new Error("Each file must be non-empty and no larger than 4 MB.");
  const fileName = file.name.split(/[\\\\/]/).pop()?.slice(0, 120) || "uploaded-document";
  const extension = fileName.toLowerCase().split(".").pop();
  if (!extension || !["pdf", "docx", "txt"].includes(extension)) throw new Error("Only PDF, DOCX and TXT files are supported.");
  const buffer = Buffer.from(await file.arrayBuffer());
  let text = "";

  if (extension === "pdf") {
    if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") throw new Error(fileName + ": invalid PDF file.");
    // Bound extraction to one page beyond the accepted limit before rejecting.
    const parsed = await pdf(buffer, { max: MAX_PDF_PAGES + 1 });
    if (parsed.numpages > MAX_PDF_PAGES) throw new Error(fileName + ": PDFs are limited to 30 pages.");
    text = parsed.text;
  } else if (extension === "docx") {
    if (!hasBytes(buffer, [0x50, 0x4b, 0x03, 0x04])) throw new Error(fileName + ": invalid DOCX file.");
    text = (await mammoth.extractRawText({ buffer })).value;
  } else {
    if (buffer.includes(0)) throw new Error(fileName + ": binary data is not valid plain text.");
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    } catch {
      throw new Error(fileName + ": TXT must use UTF-8 encoding.");
    }
  }

  const normalized = text.trim();
  if (!normalized) throw new Error(fileName + ": no readable text found. Scanned PDFs need OCR, which is not enabled.");
  if (normalized.length > MAX_EXTRACTED_CHARACTERS) throw new Error(fileName + ": extracted text exceeds 200,000 characters.");
  return { fileName, text: normalized };
}

export async function POST(request: NextRequest) {
  const rateLimit = await checkApiRateLimit("compare");
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: rateLimit.reason === "limited" ? "Too many comparison requests. Please wait one minute and try again." : "Request protection is temporarily unavailable. Please try again shortly." },
      { status: rateLimit.reason === "limited" ? 429 : 503, headers: { "Cache-Control": "no-store", ...(rateLimit.reason === "limited" ? { "Retry-After": "60" } : {}) } }
    );
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "Comparison request is too large. The combined upload must be no larger than 4 MB on this deployment." }, {
      status: 413,
      headers: { "Cache-Control": "no-store" }
    });
  }

  try {
    const form = await request.formData();
    const files = form.getAll("files").filter((value): value is File => value instanceof File);
    if (files.length < 2) return NextResponse.json({ error: "Upload at least two documents to compare." }, { status: 400 });
    if (files.length > MAX_FILES) return NextResponse.json({ error: "Compare up to five documents at a time." }, { status: 400 });

    const documents = await Promise.all(files.map(extract));
    const totalCharacters = documents.reduce((sum, doc) => sum + doc.text.length, 0);
    if (totalCharacters > 500_000) return NextResponse.json({ error: "Combined extracted text exceeds the 500,000 character limit." }, { status: 413 });

    const monthly = await consumeMonthlyUsage("compare");
    const monthlyError = monthlyUsageResponse(monthly);
    if (monthlyError) return NextResponse.json({ error: monthlyError.error }, { status: monthlyError.status, headers: { "Cache-Control": "no-store" } });

    return NextResponse.json({ result: compareEvidenceDocuments(documents), usage: monthly }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Documents could not be compared.";
    return NextResponse.json({ error: message }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
}
