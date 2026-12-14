import Anthropic from "@anthropic-ai/sdk";
import type { Chunk } from "./chunk";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

const SYSTEM = `You answer questions about a document the user uploaded.
Use only the numbered excerpts you are given. Cite the excerpts you used inline, like [2] or [1][4].
If the excerpts do not contain the answer, say so plainly and suggest what to ask instead.
Answer in the language of the question. Keep answers short unless the user asks for detail.`;

export interface Turn {
  role: "user" | "assistant";
  content: string;
}

export async function answer(question: string, excerpts: Chunk[], history: Turn[] = []) {
  const context = excerpts
    .map((c, i) => `[${i + 1}]${c.page ? ` (page ${c.page})` : ""}\n${c.text}`)
    .join("\n\n");

  const response = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "low" },
    system: SYSTEM,
    messages: [
      ...history.slice(-6).map((t) => ({ role: t.role, content: t.content })),
      { role: "user", content: `Excerpts:\n\n${context}\n\nQuestion: ${question}` },
    ],
  });

  if (response.stop_reason === "refusal") {
    return "Sorry, I can't help with that question.";
  }
  return response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
}
