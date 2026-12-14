export interface Chunk {
  id: number;
  text: string;
  /** 1-based page number when the source was a PDF, otherwise null */
  page: number | null;
}

/**
 * Splits text into overlapping chunks of roughly `size` characters,
 * cutting on paragraph or sentence boundaries where possible.
 */
export function chunkText(
  text: string,
  page: number | null = null,
  size = 900,
  overlap = 150,
  startId = 0,
): Chunk[] {
  const clean = text.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];

  const chunks: Chunk[] = [];
  let start = 0;
  let id = startId;

  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);
    if (end < clean.length) {
      const window = clean.slice(start, end);
      const breakAt = Math.max(window.lastIndexOf("\n\n"), window.lastIndexOf(". "));
      if (breakAt > size * 0.5) end = start + breakAt + 1;
    }
    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push({ id: id++, text: piece, page });
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}

/** Chunks a document given as an array of pages (page 1 first). */
export function chunkPages(pages: string[]): Chunk[] {
  const all: Chunk[] = [];
  pages.forEach((p, i) => all.push(...chunkText(p, i + 1, 900, 150, all.length)));
  return all;
}
