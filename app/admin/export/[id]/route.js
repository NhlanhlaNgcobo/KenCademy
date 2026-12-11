import { currentUser } from '@/lib/auth.js';
import { q } from '@/lib/db.js';

const cell = (v) => {
  const s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v);
  const safe = /^[=+\-@]/.test(s) ? "'" + s : s; // stop spreadsheet formula injection
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(req, { params }) {
  const user = await currentUser();
  if (user?.role !== 'admin') return new Response('Forbidden', { status: 403 });
  const { id } = await params;
  const rows = await q(
    `select u.name, u.email, u.phone, u.marketing_opt_in, e.status, e.ref, e.price_cents / 100 as price_rand, e.is_founding, e.paid_at, e.pf_payment_id, e.refund_requested_at, e.refunded_at
       from enrolments e join users u on u.id = e.user_id where e.cohort_id = $1 and e.status <> 'pending' order by e.paid_at`, [Number(id)]);
  const head = ['name', 'email', 'whatsapp', 'marketing_opt_in', 'status', 'reference', 'price_rand', 'founding', 'paid_at', 'payfast_id', 'refund_requested_at', 'refunded_at'];
  const csv = [head.join(','), ...rows.map((r) => Object.values(r).map(cell).join(','))].join('\r\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="kencademy-cohort-${id}.csv"` } });
}
