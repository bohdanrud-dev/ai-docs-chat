import { randomUUID } from "node:crypto";
import type { Chunk } from "./chunk";

export interface StoredDoc {
  id: string;
  name: string;
  pages: number;
  chunks: Chunk[];
  createdAt: number;
}

const TTL_MS = 1000 * 60 * 60; // documents live for one hour
const MAX_DOCS = 50;

// Kept on globalThis so the store survives hot reloads in `next dev`.
const g = globalThis as unknown as { __docs?: Map<string, StoredDoc> };
const docs = (g.__docs ??= new Map<string, StoredDoc>());

function sweep() {
  const now = Date.now();
  for (const [id, d] of docs) if (now - d.createdAt > TTL_MS) docs.delete(id);
  while (docs.size > MAX_DOCS) docs.delete(docs.keys().next().value as string);
}

export function saveDoc(name: string, pages: number, chunks: Chunk[]): StoredDoc {
  sweep();
  const doc: StoredDoc = { id: randomUUID(), name, pages, chunks, createdAt: Date.now() };
  docs.set(doc.id, doc);
  return doc;
}

export function getDoc(id: string): StoredDoc | undefined {
  sweep();
  return docs.get(id);
}
