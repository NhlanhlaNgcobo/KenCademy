'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, one } from '@/lib/db.js';
import {
  requireUser, startSession, endSession, normEmail, hashPassword, verifyPassword, createReset, useReset,
} from '@/lib/auth.js';
import { getCohort, seats, price, enrolState, createPendingEnrolment, userEnrolment, activate, activeEnrolment, refundDeadline } from '@/lib/cohort.js';
import { isUnlocked } from '@/lib/schedule.js';
import { sendMail, adminEmail } from '@/lib/mail.js';
import { appUrl } from '@/lib/business.js';

const back = (path, params) => redirect(`${path}${path.includes('?') ? '&' : '?'}${new URLSearchParams(params)}`);
const safeNext = (n) => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') ? n : '/learn');
const str = (fd, k) => String(fd.get(k) ?? '').trim();

// Simple in-memory brake on password guessing: 8 failures per email per 15 minutes.
const fails = (globalThis.__kcFails ??= new Map());
function tooMany(email) {
  const f = fails.get(email);
  if (!f || f.until < Date.now()) return false;
  return f.n >= 8;
}
function noteFail(email) {
  const f = fails.get(email);
  if (!f || f.until < Date.now()) fails.set(email, { n: 1, until: Date.now() + 15 * 60000 });
  else f.n += 1;
}

export async function signup(fd) {
  const next = safeNext(str(fd, 'next'));
  const name = str(fd, 'name');
  const email = normEmail(fd.get('email'));
  const phone = str(fd, 'phone');
  const password = String(fd.get('password') ?? '');
  const base = `/signup?next=${encodeURIComponent(next)}`;
  if (!name || !email.includes('@')) back(base, { error: 'Enter your name and a valid email address.' });
  if (password.length < 10) back(base, { error: 'Use a password of at least 10 characters.' });
  if (!fd.get('terms')) back(base, { error: 'Tick the box to accept the terms and privacy policy.' });
  if (await one('select 1 from users where email = $1', [email])) back(`/login?next=${encodeURIComponent(next)}`, { error: 'That email already has an account. Log in instead.' });
  const u = await one(
    `insert into users(email, name, phone, password_hash, marketing_opt_in, terms_accepted_at)
     values ($1,$2,$3,$4,$5, now()) returning id`,
    [email, name, phone || null, hashPassword(password), Boolean(fd.get('optin'))]);
  await startSession(u.id);
  redirect(next);
}

export async function login(fd) {
  const next = safeNext(str(fd, 'next'));
  const email = normEmail(fd.get('email'));
  const password = String(fd.get('password') ?? '');
  const base = `/login?next=${encodeURIComponent(next)}`;
  if (tooMany(email)) back(base, { error: 'Too many attempts. Wait 15 minutes or reset your password.' });
  const u = await one('select id, password_hash from users where email = $1', [email]);
  if (!u || !verifyPassword(password, u.password_hash)) {
    noteFail(email);
    back(base, { error: 'That email and password don\'t match. Check them or reset your password.' });
  }
  fails.delete(email);
  await startSession(u.id);
  redirect(next);
}

export async function logout() {
  await endSession();
  redirect('/');
}

export async function forgot(fd) {
  const email = normEmail(fd.get('email'));
  const u = await one('select id, name from users where email = $1', [email]);
  if (u) {
    const token = await createReset(u.id);
    await sendMail({
      to: email,
      subject: 'Reset your KenCademy password',
      text: `Hi ${u.name},\n\nUse this link to set a new password. It works once and expires in 1 hour:\n${appUrl()}/reset/${token}\n\nIf you didn't ask for this, ignore this email.\n\nKenCademy by Kengan Automations`,
    });
  }
  back('/forgot', { ok: 'If that email has an account, a reset link is on its way. Check your inbox and spam folder.' });
}

export async function resetPassword(fd) {
  const token = str(fd, 'token');
  const password = String(fd.get('password') ?? '');
  if (password.length < 10) back(`/reset/${token}`, { error: 'Use a password of at least 10 characters.' });
  const userId = await useReset(token);
  if (!userId) back('/forgot', { error: 'That reset link has expired or was already used. Request a new one.' });
  await q('update users set password_hash = $2 where id = $1', [userId, hashPassword(password)]);
  await q('delete from sessions where user_id = $1', [userId]);
  await startSession(userId);
  redirect('/learn');
}

export async function startCheckout(fd) {
  const slug = str(fd, 'cohort');
  const user = await requireUser(`/enrol/${slug}`);
  const cohort = await getCohort(slug);
  if (!cohort) redirect('/');
  const existing = await userEnrolment(user.id, cohort.id);
  if (existing?.status === 'active') redirect('/learn');
  if (!fd.get('agree')) back(`/enrol/${slug}`, { error: 'Tick the box to confirm you have read the terms and refund policy.' });
  const s = await seats(cohort);
  const state = enrolState(cohort, s);
  if (state !== 'open') back(`/enrol/${slug}`, { error: state === 'full' ? 'This cohort is full. Join the waiting list for the next one.' : 'Enrolment for this cohort is not open.' });
  const p = price(cohort, s);
  const e = await createPendingEnrolment(user.id, cohort, p);
  redirect(`/enrol/${slug}/pay?ref=${e.ref}`);
}

// Local testing only: marks a pending enrolment paid without PayFast.
export async function devSimulatePayment(fd) {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEV_PAYMENTS !== 'true') throw new Error('Not available');
  const user = await requireUser();
  const ref = str(fd, 'ref');
  const e = await one('select * from enrolments where ref = $1 and user_id = $2', [ref, user.id]);
  if (!e) redirect('/');
  const r = await activate(ref, { pfPaymentId: 'DEV', grossCents: e.price_cents });
  await q(`insert into payment_events(enrolment_id, source, valid, note) values ($1,'dev',true,$2)`, [e.id, r.note]);
  redirect('/learn?welcome=1');
}

async function memberModule(userId, moduleId) {
  const ae = await activeEnrolment(userId);
  if (!ae) return null;
  const m = await one('select * from modules where id = $1 and cohort_id = $2', [moduleId, ae.cohort.id]);
  if (!m || !isUnlocked(ae.cohort, m)) return null;
  return { ...ae, module: m };
}

export async function toggleTask(taskId) {
  const user = await requireUser();
  const t = await one('select module_id from tasks where id = $1', [taskId]);
  if (!t || !(await memberModule(user.id, t.module_id))) return { ok: false };
  const del = await q('delete from task_done where user_id = $1 and task_id = $2 returning task_id', [user.id, taskId]);
  if (!del.length) await q('insert into task_done(user_id, task_id) values ($1,$2) on conflict do nothing', [user.id, taskId]);
  revalidatePath('/learn');
  return { ok: true, done: !del.length };
}

const intOrNull = (v) => { const s = String(v ?? '').replace(/[^\d.]/g, ''); return s === '' ? null : Math.round(Number(s)); };

export async function saveScorecard(fd) {
  const user = await requireUser();
  const ae = await activeEnrolment(user.id);
  const week = Number(fd.get('week'));
  if (!ae || !Number.isInteger(week)) redirect('/learn');
  const m = await one('select * from modules where cohort_id = $1 and week = $2', [ae.cohort.id, week]);
  if (!m || !isUnlocked(ae.cohort, m)) redirect('/learn');
  const hours = String(fd.get('hours') ?? '').replace(',', '.').replace(/[^\d.]/g, '');
  await q(
    `insert into scorecards(user_id, cohort_id, week, hours, spent_cents, earned_cents, outreach, replies, videos, sales, best, change, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, now())
     on conflict (user_id, cohort_id, week) do update set hours = excluded.hours, spent_cents = excluded.spent_cents,
       earned_cents = excluded.earned_cents, outreach = excluded.outreach, replies = excluded.replies, videos = excluded.videos,
       sales = excluded.sales, best = excluded.best, change = excluded.change, updated_at = now()`,
    [user.id, ae.cohort.id, week, hours === '' ? null : Number(hours),
      intOrNull(fd.get('spent')) === null ? null : intOrNull(fd.get('spent')) * 100,
      intOrNull(fd.get('earned')) === null ? null : intOrNull(fd.get('earned')) * 100,
      intOrNull(fd.get('outreach')), intOrNull(fd.get('replies')), intOrNull(fd.get('videos')), intOrNull(fd.get('sales')),
      str(fd, 'best').slice(0, 1000) || null, str(fd, 'change').slice(0, 1000) || null]);
  back(`/learn/week/${week}`, { ok: 'Scorecard saved.' });
}

export async function requestRefund(fd) {
  const user = await requireUser();
  const ae = await activeEnrolment(user.id);
  if (!ae) back('/learn/account', { error: 'There is no active enrolment to refund.' });
  const { enrolment, cohort } = ae;
  if (new Date() > refundDeadline(enrolment, cohort)) back('/learn/account', { error: 'The refund period for this cohort has ended. Reply to any KenCademy email if something has gone wrong.' });
  const reason = str(fd, 'reason').slice(0, 1000);
  await q('update enrolments set refund_requested_at = now(), refund_reason = $2 where id = $1', [enrolment.id, reason || null]);
  if (adminEmail()) {
    await sendMail({
      to: adminEmail(), subject: `Refund request: ${user.name} (${enrolment.ref})`,
      text: `${user.name} <${user.email}> asked for a refund of ${cohort.name}.\nReference: ${enrolment.ref}\nPayFast payment ID: ${enrolment.pf_payment_id || '-'}\nReason: ${reason || '(none given)'}\n\nRefund it in the PayFast dashboard, then mark it refunded in /admin. ECT Act: pay within 30 days.`,
    });
  }
  await sendMail({
    to: user.email, subject: 'We received your refund request',
    text: `Hi ${user.name},\n\nWe received your request to refund ${cohort.name} (reference ${enrolment.ref}). You will get the full amount back to the card or account you paid with, within 30 days at the latest. You keep access until the refund is processed.\n\nKenCademy by Kengan Automations`,
  });
  back('/learn/account', { ok: 'Refund requested. We have emailed you a confirmation.' });
}

export async function updateAccount(fd) {
  const user = await requireUser();
  const name = str(fd, 'name');
  if (!name) back('/learn/account', { error: 'Your name can\'t be empty.' });
  await q('update users set name = $2, phone = $3, marketing_opt_in = $4 where id = $1', [user.id, name, str(fd, 'phone') || null, Boolean(fd.get('optin'))]);
  back('/learn/account', { ok: 'Account updated.' });
}

export async function changePassword(fd) {
  const user = await requireUser();
  const row = await one('select password_hash from users where id = $1', [user.id]);
  if (!verifyPassword(String(fd.get('current') ?? ''), row.password_hash)) back('/learn/account', { error: 'Your current password is wrong.' });
  const pw = String(fd.get('password') ?? '');
  if (pw.length < 10) back('/learn/account', { error: 'Use a new password of at least 10 characters.' });
  await q('update users set password_hash = $2 where id = $1', [user.id, hashPassword(pw)]);
  back('/learn/account', { ok: 'Password changed.' });
}

