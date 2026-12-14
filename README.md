# Docs Chat

Upload a PDF or text file and ask questions about it. Every answer cites the passages it was built from, so you can check it against the source.

Built with **Next.js (App Router), TypeScript and the Claude API**.

## How it works

1. **Upload** – `POST /api/upload` reads the file (PDF via `unpdf`, or plain text), splits it into overlapping ~900-character passages and keeps them in memory for one hour.
2. **Retrieve** – for each question, `lib/retrieve.ts` ranks passages with BM25 and picks the six most relevant. No vector database needed for documents up to a few hundred pages.
3. **Answer** – `lib/claude.ts` sends the question, the selected passages and the last few chat turns to Claude, which answers only from those passages and cites them as `[1]`, `[2]`…
4. **Show sources** – the UI lists the cited passages with page numbers under each answer.

```
app/
  page.tsx            chat UI (upload, messages, sources)
  api/upload/route.ts file parsing + chunking
  api/ask/route.ts    validation (zod), retrieval, Claude call, error handling
lib/
  chunk.ts            text → overlapping passages
  retrieve.ts         BM25 ranking
  store.ts            in-memory document store with TTL
  claude.ts           Claude API call
tests/                unit tests for chunking and ranking (Vitest)
```

## Run locally

```bash
npm install
cp .env.example .env.local   # add your ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
npm test
```

## Possible next steps

- Persist documents in PostgreSQL + pgvector for multi-user use
- Stream answers token by token
- Support DOCX and scanned PDFs (OCR)

## License

MIT
