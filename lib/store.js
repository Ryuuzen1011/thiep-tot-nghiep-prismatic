// Lưu trữ RSVP: dùng Postgres khi có DATABASE_URL, ngược lại lưu file JSON (chỉ dùng khi chạy local).
import { promises as fs } from 'node:fs';
import path from 'node:path';

const DATABASE_URL = process.env.DATABASE_URL;

let pool = null;
let ready = null;

async function getPool() {
  if (!pool) {
    const { default: pg } = await import('pg');
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 3 });
  }
  if (!ready) {
    ready = pool.query(`
      CREATE TABLE IF NOT EXISTS rsvps (
        id          UUID PRIMARY KEY,
        name        TEXT NOT NULL,
        phone       TEXT,
        attending   TEXT NOT NULL,
        guests      INT  NOT NULL DEFAULT 1,
        message     TEXT,
        character   JSONB,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`).catch((err) => { ready = null; throw err; });
  }
  await ready;
  return pool;
}

// ---------- File fallback ----------
const FILE = path.join(process.cwd(), 'data', 'rsvps.json');

async function readFile() {
  try {
    return JSON.parse(await fs.readFile(FILE, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeFile(rows) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(rows, null, 2), 'utf8');
}

function assertWritableEnv() {
  if (process.env.VERCEL) {
    throw new Error('Chưa cấu hình DATABASE_URL trên Vercel, không thể lưu dữ liệu.');
  }
}

// ---------- Public API ----------
export async function upsertRsvp(r) {
  const now = new Date().toISOString();
  if (DATABASE_URL) {
    const db = await getPool();
    const { rows } = await db.query(
      `INSERT INTO rsvps (id, name, phone, attending, guests, message, character)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name, phone = EXCLUDED.phone, attending = EXCLUDED.attending,
         guests = EXCLUDED.guests, message = EXCLUDED.message, character = EXCLUDED.character,
         updated_at = now()
       RETURNING id, created_at, updated_at`,
      [r.id, r.name, r.phone, r.attending, r.guests, r.message, JSON.stringify(r.character)]
    );
    return rows[0];
  }
  assertWritableEnv();
  const rows = await readFile();
  const i = rows.findIndex((x) => x.id === r.id);
  if (i >= 0) {
    rows[i] = { ...rows[i], ...r, updated_at: now };
  } else {
    rows.push({ ...r, created_at: now, updated_at: now });
  }
  await writeFile(rows);
  return { id: r.id };
}

export async function listRsvps() {
  if (DATABASE_URL) {
    const db = await getPool();
    const { rows } = await db.query('SELECT * FROM rsvps ORDER BY created_at DESC');
    return rows;
  }
  const rows = await readFile();
  return rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function getStats() {
  if (DATABASE_URL) {
    const db = await getPool();
    const { rows } = await db.query(
      `SELECT COUNT(*) FILTER (WHERE attending = 'yes')::int AS confirmed,
              COALESCE(SUM(guests) FILTER (WHERE attending = 'yes'), 0)::int AS people
       FROM rsvps`
    );
    return rows[0];
  }
  const rows = await readFile();
  const yes = rows.filter((r) => r.attending === 'yes');
  return { confirmed: yes.length, people: yes.reduce((s, r) => s + (r.guests || 0), 0) };
}
