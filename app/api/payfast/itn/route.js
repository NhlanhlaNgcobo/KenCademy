// PayFast ITN: PayFast posts here after each payment. We run PayFast's four checks before activating:
// 1) signature, 2) request came from a PayFast server, 3) amount matches, 4) PayFast confirms the data is VALID.
import { q, one } from '@/lib/db.js';
import { activate } from '@/lib/cohort.js';
import { itnSignatureValid, itnSourceValid, itnServerConfirm, pfConfig } from '@/lib/payfast.js';
import { sendMail, adminEmail } from '@/lib/mail.js';

export async function POST(req) {
  const body = await req.text();
  const entries = [...new URLSearchParams(body).entries()];
  const data = Object.fromEntries(entries);
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  const e = data.m_payment_id ? await one('select * from enrolments where ref = $1', [data.m_payment_id]) : null;
  const log = (valid, note) => q(`insert into payment_events(enrolment_id, source, valid, note, payload) values ($1,'itn',$2,$3,$4)`, [e?.id ?? null, valid, note, data]);

  const checks = [];
  if (!itnSignatureValid(entries)) checks.push('bad signature');
  if (data.merchant_id !== pfConfig().merchantId) checks.push('wrong merchant');
  if (!(await itnSourceValid(ip))) checks.push(`unknown source ip ${ip}`);
  if (!e) checks.push('unknown m_payment_id');
  const gross = Math.round(Number(data.amount_gross) * 100);
  if (e && Math.abs(gross - e.price_cents) > 1) checks.push(`amount ${gross} != ${e.price_cents}`);
  if (!checks.length && !(await itnServerConfirm(entries).catch(() => false))) checks.push('server confirmation failed');

  if (checks.length) {
    await log(false, checks.join('; '));
    return new Response('OK'); // always 200 so PayFast doesn't retry forever; the event is logged for review
  }

  if (data.payment_status === 'COMPLETE') {
    const r = await activate(data.m_payment_id, { pfPaymentId: data.pf_payment_id, grossCents: gross });
    await log(r.ok, r.note);
    if (r.ok && r.note === 'activated') {
      const u = await one('select u.email, u.name, c.name as cohort from users u join enrolments e on e.user_id = u.id join cohorts c on c.id = e.cohort_id where e.id = $1', [e.id]);
      await sendMail({ to: u.email, subject: `You're in: KenCademy ${u.cohort}`, text: `Hi ${u.name},\n\nYour payment is confirmed (reference ${e.ref}). Log in to start the welcome week.\n\nYou can ask for a full refund within 7 days of paying, or until the end of week 1, whichever is later, from your Account page.\n\nKenCademy by Kengan Automations` }).catch(() => {});
      if (adminEmail()) await sendMail({ to: adminEmail(), subject: `New enrolment: ${u.name}`, text: `${u.name} <${u.email}> enrolled in ${u.cohort}. Reference ${e.ref}, PayFast ${data.pf_payment_id}.` }).catch(() => {});
    }
  } else {
    await log(true, `status ${data.payment_status}`);
    if (data.payment_status === 'CANCELLED') await q(`update enrolments set status = 'cancelled' where id = $1 and status = 'pending'`, [e.id]);
  }
  return new Response('OK');
}
