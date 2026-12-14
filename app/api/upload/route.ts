import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { chunkPages, chunkText } from "@/lib/chunk";
import { saveDoc } from "@/lib/store";

export const runtime = "nodejs";

const MAX_BYTES = 15 * 1024 * 1024;

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File is larger than 15 MB" }, { status: 413 });
  }

  const name = file.name;
  const bytes = new Uint8Array(await file.arrayBuffer());

  try {
    if (name.toLowerCase().endsWith(".pdf")) {
      const pdf = await getDocumentProxy(bytes);
      const { text, totalPages } = await extractText(pdf, { mergePages: false });
      const chunks = chunkPages(text as string[]);
      if (!chunks.length) {
        return NextResponse.json({ error: "No text found in this PDF (is it a scan?)" }, { status: 422 });
      }
      const doc = saveDoc(name, totalPages, chunks);
      return NextResponse.json({ id: doc.id, name, pages: totalPages, chunks: chunks.length });
    }

    if (/\.(txt|md|csv|json)$/i.test(name)) {
      const chunks = chunkText(new TextDecoder().decode(bytes));
      const doc = saveDoc(name, 1, chunks);
      return NextResponse.json({ id: doc.id, name, pages: 1, chunks: chunks.length });
    }

    return NextResponse.json({ error: "Supported formats: PDF, TXT, MD, CSV, JSON" }, { status: 415 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not read this file" }, { status: 422 });
  }
}
