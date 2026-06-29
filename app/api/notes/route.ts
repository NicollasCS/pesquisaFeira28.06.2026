import { NextResponse } from "next/server";

type Note = {
  id: string;
  topic: string;
  text: string;
  createdAt: string;
};

const owner = process.env.GITHUB_OWNER;
const repo = process.env.GITHUB_REPO;
const token = process.env.GITHUB_TOKEN;
const notesPath = process.env.GITHUB_NOTES_PATH || "notes.sql";

const githubApiUrl = (path: string) => `https://api.github.com/repos/${owner}/${repo}/${path}`;

async function parseGitHubError(res: Response) {
  try {
    const payload = await res.json();
    return payload?.message || `GitHub error ${res.status}`;
  } catch {
    return `GitHub error ${res.status}`;
  }
}

function encodeSqlValue(value: string) {
  return Buffer.from(value, "utf-8").toString("base64");
}

function decodeSqlValue(value: string) {
  return Buffer.from(value, "base64").toString("utf-8");
}

function buildSqlContent(notes: Note[]) {
  const header = `-- Notas do grupo\nCREATE TABLE IF NOT EXISTS notes (\n  id TEXT PRIMARY KEY,\n  topic TEXT,\n  text TEXT,\n  createdAt TEXT\n);\n\n`;
  const inserts = notes
    .map(
      (note) =>
        `INSERT INTO notes (id, topic, text, createdAt) VALUES ('${note.id}','${encodeSqlValue(
          note.topic,
        )}','${encodeSqlValue(note.text)}','${encodeSqlValue(note.createdAt)}');`,
    )
    .join("\n");

  return header + inserts + (inserts ? "\n" : "");
}

function parseSqlNotes(content: string): Note[] {
  const rows: Note[] = [];
  const insertRegex = /^INSERT INTO notes\s*\(\s*id\s*,\s*topic\s*,\s*text\s*,\s*createdAt\s*\)\s*VALUES\s*\(\s*'([^']*)','([^']*)','([^']*)','([^']*)'\s*\);$/;

  for (const line of content.split(/\r?\n/)) {
    const match = line.match(insertRegex);
    if (!match) continue;
    rows.push({
      id: match[1],
      topic: decodeSqlValue(match[2]),
      text: decodeSqlValue(match[3]),
      createdAt: decodeSqlValue(match[4]),
    });
  }

  return rows;
}

async function getNotes(): Promise<Note[]> {
  if (!owner || !repo) return [];

  const res = await fetch(githubApiUrl(`contents/${notesPath}`), {
    headers: {
      Accept: "application/vnd.github.v3+json",
      Authorization: token ? `token ${token}` : "",
    },
  });

  if (res.status === 404) return [];
  if (!res.ok) {
    const message = await parseGitHubError(res);
    throw new Error(message);
  }

  const payload = await res.json();
  if (!payload.content) return [];
  const content = Buffer.from(payload.content, payload.encoding).toString("utf-8");
  return parseSqlNotes(content);
}

async function saveNotes(notes: Note[], sha?: string) {
  if (!owner || !repo || !token) {
    throw new Error("Variáveis de ambiente GitHub não configuradas");
  }

  const content = Buffer.from(JSON.stringify(notes, null, 2), "utf-8").toString("base64");
  const body: Record<string, unknown> = {
    message: "Atualiza notas do grupo",
    content,
  };
  if (sha) body.sha = sha;

  const res = await fetch(githubApiUrl(`contents/${notesPath}`), {
    method: "PUT",
    headers: {
      Accept: "application/vnd.github.v3+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const message = await parseGitHubError(res);
    throw new Error(message);
  }
}

export async function GET() {
  try {
    const notes = await getNotes();
    return NextResponse.json({ notes });
  } catch (error) {
    return NextResponse.json({ notes: [], error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const topic = String(body.topic || "").trim();
    const text = String(body.text || "").trim();

    if (!topic || !text) {
      return NextResponse.json({ error: "Tópico e texto são obrigatórios" }, { status: 400 });
    }

    const currentRes = await fetch(githubApiUrl(`contents/${notesPath}`), {
      headers: {
        Accept: "application/vnd.github.v3+json",
        Authorization: token ? `token ${token}` : "",
      },
    });

    let sha: string | undefined;
    let notes: Note[] = [];

    if (currentRes.ok) {
      const payload = await currentRes.json();
      sha = payload.sha;
      const content = Buffer.from(payload.content, payload.encoding).toString("utf-8");
      notes = JSON.parse(content) as Note[];
    }

    const note: Note = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      topic,
      text,
      createdAt: new Date().toISOString(),
    };

    notes.unshift(note);

    await saveNotes(notes, sha);

    return NextResponse.json({ notes });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
