"use client";

import { useRef, useState } from "react";

interface Source {
  n: number;
  page: number | null;
  preview: string;
}
interface Msg {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}
interface Doc {
  id: string;
  name: string;
  pages: number;
  chunks: number;
}

export default function Home() {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error);
    setDoc(data);
    setMessages([]);
  }

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!doc || !input.trim() || busy) return;
    const question = input.trim();
    const history = messages.map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setBusy(true);
    setError(null);
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ docId: doc.id, question, history }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error);
    setMessages((m) => [...m, { role: "assistant", content: data.answer, sources: data.sources }]);
  }

  return (
    <main className="wrap">
      <header>
        <h1>Docs Chat</h1>
        <p className="muted">Upload a PDF or text file and ask questions about it. Answers cite the passages they use.</p>
      </header>

      <section
        className="drop"
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files[0];
          if (f) upload(f);
        }}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.txt,.md,.csv,.json"
          hidden
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
        {doc ? (
          <span>
            <b>{doc.name}</b> · {doc.pages} page(s) · {doc.chunks} passages indexed — click to replace
          </span>
        ) : (
          <span>Drop a file here or click to choose (PDF, TXT, MD, CSV, JSON · up to 15 MB)</span>
        )}
      </section>

      <section className="chat">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <div className="bubble">{m.content}</div>
            {m.sources?.length ? (
              <details>
                <summary>Sources ({m.sources.length})</summary>
                {m.sources.map((s) => (
                  <p key={s.n} className="source">
                    <b>[{s.n}]</b> {s.page ? `p. ${s.page} — ` : ""}
                    {s.preview}…
                  </p>
                ))}
              </details>
            ) : null}
          </div>
        ))}
        {busy && <div className="muted">Thinking…</div>}
        {error && <div className="error">{error}</div>}
      </section>

      <form onSubmit={ask} className="ask">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={doc ? "Ask something about the document…" : "Upload a document first"}
          disabled={!doc || busy}
        />
        <button disabled={!doc || busy || !input.trim()}>Ask</button>
      </form>
    </main>
  );
}
