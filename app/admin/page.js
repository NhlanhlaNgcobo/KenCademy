import Link from 'next/link';
import { Bar, Flash } from '@/components/ui';
import { requireAdmin } from '@/lib/auth.js';
import { q } from '@/lib/db.js';
import { fmtDateLong, fmtDateTime, rand } from '@/lib/schedule.js';
import { missingBusinessFields } from '@/lib/business.js';
import { isPayfastConfigured, pfConfig } from '@/lib/payfast.js';
import { markRefunded } from './actions';

export const metadata = { title: 'Admin' };
export const dynamic = 'force-dynamic';

export default async function Admin({ searchParams }) {
  const sp = await searchParams;
  const user = await requireAdmin();
  const cohorts = await q(`
    select c.id, c.name, c.slug, c.starts_on::text as starts_on, c.seat_cap,
      count(e.*) filter (where e.status = 'active')::int as active,
      count(e.*) filter (where e.status = 'refunded')::int as refunded,
      coalesce(sum(e.price_cents) filter (where e.status = 'active'), 0)::int as revenue
    from cohorts c left join enrolments e on e.cohort_id = c.id group by c.id order by c.starts_on`);
  const refunds = await q(`
    select e.id, e.ref, e.price_cents, e.refund_requested_at, e.refund_reason, e.pf_payment_id, u.name, u.email, c.name as cohort
      from enrolments e join users u on u.id = e.user_id join cohorts c on c.id = e.cohort_id
     where e.status = 'active' and e.refund_requested_at is not null order by e.refund_requested_at`);
  const events = await q(`select p.*, e.ref from payment_events p left join enrolments e on e.id = p.enrolment_id order by p.received_at desc limit 15`);
  const missing = missingBusinessFields();
  const pf = pfConfig();

  return (
    <>
      <Bar user={user} current="/admin" />
      <main id="main" className="wrap admin stack">
        <h1 style={{ fontSize: '2rem' }}>Admin</h1>
        <Flash sp={sp} />
        {missing.length > 0 && <p className="warn">Before taking payments, add these business details to .env (ECT Act s43): {missing.join(', ')}.</p>}
        {!isPayfastConfigured() ? <p className="error">PayFast is not configured.</p> : pf.sandbox && <p className="warn">PayFast is in sandbox mode: no real money moves. Set PAYFAST_SANDBOX=false with your live merchant details to go live.</p>}

        <h2>Cohorts</h2>
        <table className="t">
          <thead><tr><th>Cohort</th><th>Starts</th><th>Seats taken</th><th>Refunded</th><th>Revenue (active)</th></tr></thead>
          <tbody>
            {cohorts.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/admin/cohorts/${c.id}`}>{c.name}</Link></td>
                <td>{fmtDateLong(c.starts_on + 'T12:00:00+02:00')}</td>
                <td>{c.active} / {c.seat_cap}</td>
                <td>{c.refunded}</td>
                <td>{rand(c.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>Refund requests</h2>
        {refunds.length === 0 ? <p className="muted">No open refund requests.</p> : (
          <table className="t">
            <thead><tr><th>Member</th><th>Cohort</th><th>Amount</th><th>Asked</th><th>Reason</th><th></th></tr></thead>
            <tbody>
              {refunds.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}<br /><span className="small muted">{r.email}<br />Ref {r.ref}, PayFast {r.pf_payment_id || '-'}</span></td>
                  <td>{r.cohort}</td>
                  <td>{rand(r.price_cents)}</td>
                  <td>{fmtDateTime(r.refund_requested_at)}</td>
                  <td className="small">{r.refund_reason || '-'}</td>
                  <td>
                    <form action={markRefunded}>
                      <input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value="/admin" />
                      <button className="btn small dark" type="submit">Mark refunded</button>
                    </form>
                    <span className="small muted">Refund in the PayFast dashboard first.</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h2>Latest payment notifications</h2>
        {events.length === 0 ? <p className="muted">None yet.</p> : (
          <table className="t">
            <thead><tr><th>When</th><th>Source</th><th>Reference</th><th>Valid</th><th>Note</th></tr></thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>{fmtDateTime(e.received_at)}</td><td>{e.source}</td><td>{e.ref || '-'}</td>
                  <td><span className={`pill ${e.valid ? 'active' : 'refunded'}`}>{e.valid ? 'yes' : 'no'}</span></td>
                  <td className="small">{e.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </>
  );
}
