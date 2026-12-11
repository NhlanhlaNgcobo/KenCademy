// One tiny query helper over two drivers:
//  - DATABASE_URL set  -> real Postgres via node-postgres (production)
//  - not set           -> PGlite, an embedded Postgres stored in ./data/pglite (local development)
// Both speak the same SQL, so the schema and queries are identical.
import fs from 'node:fs';
import path from 'node:path';

const g = globalThis;

async function open() {
  if (process.env.DATABASE_URL) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
    return { query: (text, params) => pool.query(text, params), exec: (text) => pool.query(text) };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const dir = path.join(process.cwd(), 'data', 'pglite');
  fs.mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir);
  await db.waitReady;
  return { query: (text, params) => db.query(text, params), exec: (text) => db.exec(text) };
}

async function migrate(conn) {
  const dir = path.join(process.cwd(), 'migrations');
  await conn.exec('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await conn.query('select name from schema_migrations')).rows.map((r) => r.name));
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    await conn.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
    await conn.query('insert into schema_migrations(name) values ($1)', [f]);
  }
}

export function getDb() {
  if (!g.__kenDb) {
    g.__kenDb = open().then(async (conn) => { await migrate(conn); return conn; });
    g.__kenDb.catch(() => { g.__kenDb = undefined; });
  }
  return g.__kenDb;
}

export async function q(text, params = []) {
  const db = await getDb();
  return (await db.query(text, params)).rows;
}

export async function one(text, params = []) {
  return (await q(text, params))[0] ?? null;
}
