import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import pdf from "pdf-parse";
import mammoth from "mammoth";
import { analyzeText } from "@/lib/analyze";

export const runtime = "nodejs";
const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const parsed = z.instanceof(File).safeParse(file);
    if (!parsed.success) return NextResponse.json({ error: "Please upload a PDF, DOCX or TXT file." }, { status: 400 });
    const upload = parsed.data;
    if (upload.size === 0 || upload.size > MAX_BYTES) return NextResponse.json({ error: "File must be non-empty and no larger than 8 MB." }, { status: 400 });
    const name = upload.name.toLowerCase();
    const buffer = Buffer.from(await upload.arrayBuffer());
    let text = "";
    if (name.endsWith(".pdf")) {
      const result = await pdf(buffer);
      text = result.text;
    } else if (name.endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else if (name.endsWith(".txt")) {
      text = buffer.toString("utf8");
    } else {
      return NextResponse.json({ error: "Unsupported file type. Use PDF, DOCX or TXT." }, { status: 415 });
    }
    if (!text.trim()) return NextResponse.json({ error: "No readable text found. Scanned PDFs need OCR, which is not enabled in this version." }, { status: 422 });
    return NextResponse.json({ analysis: analyzeText(text, upload.name) });
  } catch {
    return NextResponse.json({ error: "The document could not be processed. Try a text-based PDF, DOCX or TXT file." }, { status: 500 });
  }
}