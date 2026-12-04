import { Client } from "pg";

const REPO = process.env.GITHUB_REPO || "lismaawaty/papibros";
const FILE = "data/leaderboard.json";

const TABLE = `create table if not exists leaderboard (
  id serial primary key,
  name varchar(50) not null,
  stage integer not null default 1,
  score integer not null default 0,
  coins integer not null default 0,
  time_ms integer not null default 0,
  created_at timestamptz not null default now()
)`;

function pgClient() {
  const url = process.env.DATABASE_URL;
  if (!url || !/^postgres(ql)?:\/\//.test(url) || !url.includes("@")) return null;
  return new Client({
    connectionString: url.replace(/^postgresql\+psycopg:\/\//, "postgres://"),
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  });
}

async function gh(method, path, body) {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN || ""}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "papibros-leaderboard",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function githubRead() {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN belum diset");
  const r = await gh("GET", `/repos/${REPO}/contents/${FILE}`);
  if (r.status === 404) return [];
  if (r.status !== 200) throw new Error(r.data?.message || `GitHub ${r.status}`);
  return JSON.parse(Buffer.from(r.data.content || "", "base64").toString("utf8") || "[]");
}

async function githubWrite(list) {
  const cur = await gh("GET", `/repos/${REPO}/contents/${FILE}`);
  const body = {
    message: "Update leaderboard",
    content: Buffer.from(JSON.stringify(list, null, 2)).toString("base64"),
  };
  if (cur.status === 200 && cur.data && cur.data.sha) body.sha = cur.data.sha;
  const r = await gh("PUT", `/repos/${REPO}/contents/${FILE}`, body);
  if (r.status !== 200 && r.status !== 201) {
    throw new Error(r.data?.message || `GitHub ${r.status}`);
  }
}

function normalize(body) {
  const data = typeof body === "string" ? JSON.parse(body || "{}") : body || {};
  const name = String(data.name || data.username || "").trim().slice(0, 50);
  if (!name) throw new Error("Nama wajib diisi");
  return {
    name,
    stage: Math.max(1, Math.min(999, Number(data.stage) || 1)),
    score: Math.max(0, Number(data.score) || 0),
    coins: Math.max(0, Number(data.coins) || 0),
    time_ms: Math.max(0, Number(data.time_ms) || 0),
  };
}

const sortRows = (rows) =>
  rows.sort((a, b) => (b.score || 0) - (a.score || 0) || (a.time_ms || 0) - (b.time_ms || 0)).slice(0, 10);

export default async function handler(req, res) {
  if (req.method === "GET") {
    const db = pgClient();
    if (db) {
      try {
        await db.connect();
        await db.query(TABLE);
        const { rows } = await db.query(
          "select name, stage, score, coins, time_ms from leaderboard order by score desc, time_ms asc limit 10"
        );
        res.setHeader("Cache-Control", "no-store");
        return res.status(200).json(rows);
      } catch {} finally {
        try { await db.end(); } catch {}
      }
    }
    try {
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json(sortRows(await githubRead()));
    } catch (err) {
      return res.status(500).json({ error: err && err.message ? err.message : String(err) });
    }
  }

  if (req.method === "POST") {
    let entry;
    try {
      entry = normalize(req.body);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    const db = pgClient();
    if (db) {
      try {
        await db.connect();
        await db.query(TABLE);
        await db.query(
          "insert into leaderboard (name, stage, score, coins, time_ms) values ($1,$2,$3,$4,$5)",
          [entry.name, entry.stage, entry.score, entry.coins, entry.time_ms]
        );
        return res.status(201).json({ ok: true });
      } catch {} finally {
        try { await db.end(); } catch {}
      }
    }

    try {
      const rows = sortRows([...(await githubRead()), entry]);
      await githubWrite(rows);
      return res.status(201).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ error: err && err.message ? err.message : String(err) });
    }
  }

  return res.status(405).json({ error: "Method tidak didukung" });
}
