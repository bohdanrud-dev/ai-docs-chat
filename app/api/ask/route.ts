import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { answer } from "@/lib/claude";
import { topChunks } from "@/lib/retrieve";
import { getDoc } from "@/lib/store";

export const runtime = "nodejs";

const Body = z.object({
  docId: z.string().uuid(),
  question: z.string().trim().min(2).max(2000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(8000) }))
    .max(20)
    .default([]),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { docId, question, history } = parsed.data;

  const doc = getDoc(docId);
  if (!doc) {
    return NextResponse.json({ error: "Document expired, please upload it again" }, { status: 404 });
  }

  const excerpts = topChunks(doc.chunks, question, 6);

  try {
    const text = await answer(question, excerpts, history);
    return NextResponse.json({
      answer: text,
      sources: excerpts.map((c, i) => ({ n: i + 1, page: c.page, preview: c.text.slice(0, 220) })),
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Too many requests, try again in a minute" }, { status: 429 });
    }
    if (err instanceof Anthropic.AuthenticationError) {
      return NextResponse.json({ error: "Server is missing a valid ANTHROPIC_API_KEY" }, { status: 500 });
    }
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json({ error: "AI service error, try again" }, { status: 502 });
    }
    console.error(err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
