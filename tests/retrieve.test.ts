import { describe, expect, it } from "vitest";
import { chunkPages, chunkText } from "../lib/chunk";
import { tokenize, topChunks } from "../lib/retrieve";

describe("chunkText", () => {
  it("returns nothing for empty text", () => {
    expect(chunkText("   \n\n ")).toEqual([]);
  });

  it("splits long text into overlapping chunks", () => {
    const text = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} talks about topic ${i}.`).join(" ");
    const chunks = chunkText(text, null, 300, 50);
    expect(chunks.length).toBeGreaterThan(3);
    expect(chunks.every((c) => c.text.length <= 300)).toBe(true);
    expect(chunks.map((c) => c.id)).toEqual(chunks.map((_, i) => i));
  });

  it("keeps page numbers and unique ids across pages", () => {
    const chunks = chunkPages(["first page text", "second page text"]);
    expect(chunks.map((c) => c.page)).toEqual([1, 2]);
    expect(new Set(chunks.map((c) => c.id)).size).toBe(2);
  });
});

describe("topChunks", () => {
  const chunks = chunkPages([
    "The refund policy allows returns within 30 days of purchase.",
    "Shipping takes 3 to 5 business days within the EU.",
    "Our office is located in Warsaw and open on weekdays.",
  ]);

  it("drops stop words and punctuation", () => {
    expect(tokenize("What is the Refund policy?")).toEqual(["refund", "policy"]);
  });

  it("ranks the most relevant passage first", () => {
    expect(topChunks(chunks, "how long does shipping take?", 1)[0].page).toBe(2);
    expect(topChunks(chunks, "Can I get a refund?", 1)[0].page).toBe(1);
  });

  it("returns no passages when nothing matches", () => {
    expect(topChunks(chunks, "quantum chromodynamics", 3)).toEqual([]);
  });
});
