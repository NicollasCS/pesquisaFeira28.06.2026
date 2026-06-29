"use client";

import { FormEvent, useEffect, useState } from "react";

type Note = {
  id: string;
  topic: string;
  text: string;
  createdAt: string;
};

export default function Home() {
  const [topic, setTopic] = useState("");
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchNotes();
  }, []);

  async function fetchNotes() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/notes");
      if (!res.ok) throw new Error("Falha ao carregar notas");
      const data = await res.json();
      setNotes(data.notes ?? []);
    } catch (err) {
      setError("Erro ao buscar notas. Verifique a configuração do servidor.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!topic.trim() || !text.trim()) {
      setError("Preencha tópico e texto.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim(), text: text.trim() }),
      });
      if (!res.ok) {
        const payload = await res.json();
        throw new Error(payload?.error || "Não foi possível salvar");
      }
      const data = await res.json();
      setNotes(data.notes);
      setTopic("");
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Notas do Grupo</h1>
      <p>Coloque o tópico e o texto. Todos os integrantes conseguem ver as notas.</p>

      <form onSubmit={handleSubmit} style={{ marginTop: 24, gap: 14, display: "grid" }}>
        <label>
          Tópico
          <input
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="Ex: Planejamento da feira"
          />
        </label>

        <label>
          Texto
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={6}
            placeholder="Escreva sua nota aqui"
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Salvando..." : "Salvar nota"}
        </button>
      </form>

      {error ? <p style={{ color: "#fb7185", marginTop: 16 }}>{error}</p> : null}

      <section style={{ marginTop: 36 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2>Notas salvas</h2>
          <button type="button" onClick={fetchNotes} style={{ background: "#0ea5e9" }}>
            Atualizar
          </button>
        </div>

        {loading && !notes.length ? <p>Carregando...</p> : null}
        {notes.length === 0 && !loading ? <p>Nenhuma nota salva ainda.</p> : null}

        {notes.map((note) => (
          <article key={note.id} className="note-card">
            <div className="note-topic">{note.topic}</div>
            <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{note.text}</p>
            <small style={{ color: "#94a3b8", marginTop: 12, display: "block" }}>
              {new Date(note.createdAt).toLocaleString("pt-BR")}
            </small>
          </article>
        ))}
      </section>

      <footer className="footer">
        Dica: use um token GitHub em Vercel como variável de ambiente para salvar as notas.
      </footer>
    </main>
  );
}
