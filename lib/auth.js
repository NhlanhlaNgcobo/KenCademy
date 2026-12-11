import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { q, one } from './db.js';
export { hashPassword, verifyPassword } from './password.js';

const COOKIE = 'kc_session';
const SESSION_DAYS = 30;

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const newToken = () => crypto.randomBytes(32).toString('base64url');

export const normEmail = (e) => String(e || '').trim().toLowerCase();

export async function startSession(userId) {
  const token = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000);
  await q('insert into sessions(token_hash, user_id, expires_at) values ($1,$2,$3)', [sha256(token), userId, expires]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q('delete from sessions where token_hash = $1', [sha256(token)]);
  jar.delete(COOKIE);
}

export async function currentUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return one(
    `select u.id, u.email, u.name, u.phone, u.role, u.marketing_opt_in
       from sessions s join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  );
}

export async function requireUser(next = '/learn') {
  const u = await currentUser();
  if (!u) redirect('/login?next=' + encodeURIComponent(next));
  return u;
}

export async function requireAdmin() {
  const u = await requireUser('/admin');
  if (u.role !== 'admin') redirect('/learn');
  return u;
}

export async function createReset(userId) {
  const token = newToken();
  await q('insert into password_resets(token_hash, user_id, expires_at) values ($1,$2,$3)', [sha256(token), userId, new Date(Date.now() + 3600000)]);
  return token;
}

export async function useReset(token) {
  const row = await one(
    `update password_resets set used_at = now()
      where token_hash = $1 and used_at is null and expires_at > now()
      returning user_id`, [sha256(token)]);
  return row?.user_id ?? null;
}

export async function peekReset(token) {
  return one('select user_id from password_resets where token_hash = $1 and used_at is null and expires_at > now()', [sha256(token)]);
}
