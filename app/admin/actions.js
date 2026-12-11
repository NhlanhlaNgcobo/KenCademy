'use server';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, one } from '@/lib/db.js';
import { requireAdmin } from '@/lib/auth.js';
import { sendMail } from '@/lib/mail.js';

const str = (fd, k) => String(fd.get(k) ?? '').trim();
const back = (p, params) => redirect(`${p}?${new URLSearchParams(params)}`);
// <input type="datetime-local"> values are entered in SAST
const sast = (v) => (v ? new Date(`${v}:00+02:00`) : null);
const cents = (v) => { const n = Number(String(v ?? '').replace(/[^\d.]/g, '')); return Number.isFinite(n) && String(v).trim() !== '' ? Math.round(n * 100) : null; };

export async function saveCohort(fd) {
  await requireAdmin();
  const id = Number(fd.get('id'));
  const vals = {
    name: str(fd, 'name'), starts_on: str(fd, 'starts_on'),
    enrol_opens_at: sast(str(fd, 'enrol_opens_at')), enrol_closes_at: sast(str(fd, 'enrol_closes_at')),
    price_cents: cents(fd.get('price')), founding_price_cents: cents(fd.get('founding_price')),
    founding_seats: Number(fd.get('founding_seats') || 0), founding_until: sast(str(fd, 'founding_until')),
    seat_cap: Number(fd.get('seat_cap') || 0),
    whatsapp_link: str(fd, 'whatsapp_link') || null, call_link: str(fd, 'call_link') || null, call_time: str(fd, 'call_time') || null,
  };
  if (!vals.name || !vals.starts_on || !vals.enrol_opens_at || !vals.enrol_closes_at || !vals.price_cents) back(`/admin/cohorts/${id}`, { error: 'Name, start date, enrolment dates and price are required.' });
  await q(
    `update cohorts set name=$2, starts_on=$3, enrol_opens_at=$4, enrol_closes_at=$5, price_cents=$6, founding_price_cents=$7,
       founding_seats=$8, founding_until=$9, seat_cap=$10, whatsapp_link=$11, call_link=$12, call_time=$13 where id=$1`,
    [id, ...Object.values(vals)]);
  revalidatePath('/', 'layout');
  back(`/admin/cohorts/${id}`, { ok: 'Cohort saved.' });
}

export async function duplicateCohort(fd) {
  await requireAdmin();
  const id = Number(fd.get('id'));
  const startsOn = str(fd, 'starts_on');
  const name = str(fd, 'name');
  const src = await one('select *, starts_on::text as starts_on from cohorts where id = $1', [id]);
  if (!src || !startsOn || !name) back(`/admin/cohorts/${id}`, { error: 'Give the new cohort a name and a start date.' });
  const shift = new Date(startsOn + 'T00:00:00Z') - new Date(src.starts_on + 'T00:00:00Z');
  const mv = (d) => (d ? new Date(new Date(d).getTime() + shift) : null);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cohort-' + Date.now();
  const c = await one(
    `insert into cohorts(slug, name, starts_on, weeks, enrol_opens_at, enrol_closes_at, price_cents, founding_price_cents, founding_seats, founding_until, seat_cap, call_time)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
    [slug, name, startsOn, src.weeks, mv(src.enrol_opens_at), mv(src.enrol_closes_at), src.price_cents, src.founding_price_cents, src.founding_seats, mv(src.founding_until), src.seat_cap, src.call_time]);
  for (const m of await q('select * from modules where cohort_id = $1 order by week', [id])) {
    const nm = await one(
      `insert into modules(cohort_id, week, title, summary, body, video_url, call_topic, proof_prompt, unlock_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,null) returning id`,
      [c.id, m.week, m.title, m.summary, m.body, m.video_url, m.call_topic, m.proof_prompt]);
    await q('insert into tasks(module_id, position, text) select $1, position, text from tasks where module_id = $2', [nm.id, m.id]);
    await q('insert into files(cohort_id, module_id, title, storage_key, size_bytes) select $1, $2, title, storage_key, size_bytes from files where module_id = $3', [c.id, nm.id, m.id]);
  }
  await q('insert into files(cohort_id, module_id, title, storage_key, size_bytes) select $1, null, title, storage_key, size_bytes from files where cohort_id = $2 and module_id is null', [c.id, id]);
  back(`/admin/cohorts/${c.id}`, { ok: 'New cohort created. Check its dates, holiday overrides and links.' });
}

export async function saveModule(fd) {
  await requireAdmin();
  const id = Number(fd.get('id'));
  const m = await one('select * from modules where id = $1', [id]);
  if (!m) redirect('/admin');
  await q(
    `update modules set title=$2, summary=$3, body=$4, video_url=$5, call_topic=$6, proof_prompt=$7, unlock_at=$8 where id=$1`,
    [id, str(fd, 'title'), str(fd, 'summary') || null, String(fd.get('body') ?? ''), str(fd, 'video_url') || null,
      str(fd, 'call_topic') || null, str(fd, 'proof_prompt') || null, sast(str(fd, 'unlock_at'))]);
  // Tasks: one per line. Existing tasks keep their id (and members' ticks) by position.
  const lines = String(fd.get('tasks') ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const existing = await q('select id from tasks where module_id = $1 order by position, id', [id]);
  for (const [i, text] of lines.entries()) {
    if (existing[i]) await q('update tasks set text = $2, position = $3 where id = $1', [existing[i].id, text, i]);
    else await q('insert into tasks(module_id, position, text) values ($1,$2,$3)', [id, i, text]);
  }
  for (const t of existing.slice(lines.length)) await q('delete from tasks where id = $1', [t.id]);
  revalidatePath('/learn', 'layout');
  back(`/admin/modules/${id}`, { ok: 'Week saved.' });
}

const ALLOWED = new Set(['.pdf', '.docx', '.xlsx', '.zip', '.png', '.jpg']);

export async function uploadFile(fd) {
  await requireAdmin();
  const moduleId = Number(fd.get('module_id'));
  const m = await one('select * from modules where id = $1', [moduleId]);
  const file = fd.get('file');
  if (!m || !file || typeof file === 'string' || !file.size) back(`/admin/modules/${moduleId}`, { error: 'Choose a file to upload.' });
  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED.has(ext)) back(`/admin/modules/${moduleId}`, { error: 'Upload a PDF, Word, Excel, ZIP, PNG or JPG file.' });
  if (file.size > 50 * 1024 * 1024) back(`/admin/modules/${moduleId}`, { error: 'Files must be under 50 MB.' });
  const key = `uploads/${crypto.randomBytes(8).toString('hex')}${ext}`;
  const full = path.join(process.cwd(), 'storage', key);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, Buffer.from(await file.arrayBuffer()));
  await q('insert into files(cohort_id, module_id, title, storage_key, size_bytes) values ($1,$2,$3,$4,$5)',
    [m.cohort_id, moduleId, str(fd, 'title') || file.name.replace(/\.[^.]+$/, ''), key, file.size]);
  back(`/admin/modules/${moduleId}`, { ok: 'File uploaded.' });
}

export async function removeFile(fd) {
  await requireAdmin();
  const id = Number(fd.get('id'));
  const f = await one('delete from files where id = $1 returning module_id', [id]);
  back(`/admin/modules/${f?.module_id ?? ''}`, { ok: 'File removed from this week.' });
}

export async function markRefunded(fd) {
  await requireAdmin();
  const id = Number(fd.get('id'));
  const e = await one(`update enrolments set status = 'refunded', refunded_at = now() where id = $1 and status = 'active' returning *`, [id]);
  if (e) {
    const u = await one('select email, name from users where id = $1', [e.user_id]);
    await sendMail({ to: u.email, subject: 'Your KenCademy refund has been processed', text: `Hi ${u.name},\n\nWe've refunded your payment (reference ${e.ref}) in full. Depending on your bank it can take a few working days to show.\n\nThank you for trying KenCademy.\n\nKenCademy by Kengan Automations` });
  }
  back(String(fd.get('back') || '/admin'), { ok: e ? 'Marked as refunded and access removed.' : 'Nothing changed.' });
}
