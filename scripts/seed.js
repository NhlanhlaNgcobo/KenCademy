// Seeds Cohort 1 (Feb 2027) with all 13 weeks, attaches the workbook PDFs, and creates the admin account.
//   node scripts/seed.js            -> Cohort 1 + admin (ADMIN_EMAIL / ADMIN_PASSWORD from .env)
//   node scripts/seed.js --demo     -> also a demo cohort that started 3 weeks ago, with a demo member,
//                                      so you can see the classroom mid-cohort. Never run --demo in production.
import fs from 'node:fs';
import path from 'node:path';
import { q, one } from '../lib/db.js';
import { hashPassword } from '../lib/password.js';
import { WEEKS, WORKBOOKS } from './content.js';

// Load .env without a dependency
for (const f of ['.env', '.env.local']) {
  if (!fs.existsSync(f)) continue;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
}

const demo = process.argv.includes('--demo');

async function upsertCohort(c) {
  const row = await one(
    `insert into cohorts(slug, name, starts_on, weeks, enrol_opens_at, enrol_closes_at, price_cents, founding_price_cents,
                         founding_seats, founding_until, seat_cap, whatsapp_link, call_link, call_time)
     values ($1,$2,$3,12,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     on conflict (slug) do update set name = excluded.name
     returning id`,
    [c.slug, c.name, c.starts_on, c.enrol_opens_at, c.enrol_closes_at, c.price_cents, c.founding_price_cents,
      c.founding_seats, c.founding_until, c.seat_cap, c.whatsapp_link ?? null, c.call_link ?? null, c.call_time]);
  return row.id;
}

async function fillWeeks(cohortId, { overrides = true } = {}) {
  const have = await one('select count(*)::int as n from modules where cohort_id = $1', [cohortId]);
  if (have.n > 0) { console.log(`  cohort ${cohortId}: modules already exist, left unchanged`); return; }
  const wbDir = path.join(process.cwd(), 'storage', 'workbooks');
  // Prefer the PDF of a workbook; fall back to the Word file.
  const wbFile = (key) => ['.pdf', '.docx'].map((ext) => key + ext).find((f) => fs.existsSync(path.join(wbDir, f))) ?? key + '.pdf';
  for (const w of WEEKS) {
    const m = await one(
      `insert into modules(cohort_id, week, title, summary, body, call_topic, proof_prompt, unlock_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [cohortId, w.week, w.title, w.summary, w.body, w.call_topic, w.proof_prompt, overrides ? w.unlock_at ?? null : null]);
    for (const [i, t] of w.tasks.entries()) await q('insert into tasks(module_id, position, text) values ($1,$2,$3)', [m.id, i, t]);
    for (const key of w.files ?? []) {
      const name = wbFile(key);
      const file = path.join(wbDir, name);
      const title = WORKBOOKS.find(([k]) => k === key)?.[1] ?? key;
      const size = fs.existsSync(file) ? fs.statSync(file).size : 0;
      if (!size) console.warn(`  missing ${file}: attach it later in /admin`);
      await q('insert into files(cohort_id, module_id, title, storage_key, size_bytes) values ($1,$2,$3,$4,$5)', [cohortId, m.id, title, `workbooks/${name}`, size]);
    }
  }
  // Method library: every workbook, available to members from the welcome week
  for (const [key, title] of WORKBOOKS) {
    const name = wbFile(key);
    const file = path.join(wbDir, name);
    const size = fs.existsSync(file) ? fs.statSync(file).size : 0;
    await q('insert into files(cohort_id, module_id, title, storage_key, size_bytes) values ($1,null,$2,$3,$4)', [cohortId, title, `workbooks/${name}`, size]);
  }
  console.log(`  cohort ${cohortId}: 13 weeks seeded`);
}

async function upsertUser(email, name, password, role) {
  const existing = await one('select id from users where email = $1', [email.toLowerCase()]);
  if (existing) { await q('update users set role = $2 where id = $1', [existing.id, role]); return existing.id; }
  const u = await one(
    `insert into users(email, name, password_hash, role, terms_accepted_at) values ($1,$2,$3,$4, now()) returning id`,
    [email.toLowerCase(), name, hashPassword(password), role]);
  return u.id;
}

// Cohort 1. Times are SAST (UTC+2): enrolment 11 Jan 00:00 to 31 Jan 23:59; founding price until 24 Jan 23:59.
const c1 = await upsertCohort({
  slug: 'cohort-1-feb-2027', name: 'Cohort 1: February 2027', starts_on: '2027-02-01',
  enrol_opens_at: '2027-01-10T22:00:00Z', enrol_closes_at: '2027-01-31T21:59:59Z',
  price_cents: 349900, founding_price_cents: 249900, founding_seats: 30, founding_until: '2027-01-24T21:59:59Z',
  seat_cap: 50, call_time: 'Wednesdays, 19:00',
});
console.log('Cohort 1 id', c1);
await fillWeeks(c1);

if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  await upsertUser(process.env.ADMIN_EMAIL, process.env.ADMIN_NAME || 'Admin', process.env.ADMIN_PASSWORD, 'admin');
  console.log('Admin account ready:', process.env.ADMIN_EMAIL);
} else {
  console.log('No ADMIN_EMAIL / ADMIN_PASSWORD in .env: admin account not created.');
}

if (demo) {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed demo data in production');
  const start = new Date(Date.now() - 17 * 86400000);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7)); // back to Monday
  const startsOn = start.toISOString().slice(0, 10);
  const d = await upsertCohort({
    slug: 'demo-cohort', name: 'Demo cohort', starts_on: startsOn,
    enrol_opens_at: new Date(Date.now() - 40 * 86400000).toISOString(), enrol_closes_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    price_cents: 349900, founding_price_cents: 249900, founding_seats: 30, founding_until: new Date(Date.now() - 25 * 86400000).toISOString(),
    seat_cap: 50, call_time: 'Wednesdays, 19:00', whatsapp_link: 'https://chat.whatsapp.com/', call_link: 'https://meet.google.com/',
  });
  await fillWeeks(d, { overrides: false });
  const uid = await upsertUser('demo@kencademy.local', 'Thandi Demo', 'demo-password-123', 'member');
  const has = await one(`select id from enrolments where user_id = $1 and cohort_id = $2 and status = 'active'`, [uid, d]);
  if (!has) {
    await q(`insert into enrolments(user_id, cohort_id, status, ref, price_cents, is_founding, paid_at)
             values ($1,$2,'active','DEMO-'||substr(md5(random()::text),1,8),249900,true, now() - interval '30 days')`, [uid, d]);
  }
  console.log(`Demo cohort (started ${startsOn}) and member demo@kencademy.local / demo-password-123 ready`);
}

process.exit(0);
