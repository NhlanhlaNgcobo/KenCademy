import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Bar, Flash } from '@/components/ui';
import { requireAdmin } from '@/lib/auth.js';
import { q } from '@/lib/db.js';
import { getCohortById, modulesFor, seats } from '@/lib/cohort.js';
import { weekUnlockAt, fmtDateTime, fmtDateLong, rand } from '@/lib/schedule.js';
import { saveCohort, duplicateCohort, markRefunded } from '../../actions';

export const dynamic = 'force-dynamic';
const local = (d) => (d ? new Date(new Date(d).getTime() + 2 * 3600000).toISOString().slice(0, 16) : '');
const r = (c) => (c == null ? '' : String(c / 100));

export default async function CohortAdmin({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireAdmin();
  const c = await getCohortById(Number(id));
  if (!c) notFound();
  const [modules, s, enrolments, scoreCounts] = await Promise.all([
    modulesFor(c.id), seats(c),
    q(`select e.*, u.name, u.email, u.phone from enrolments e join users u on u.id = e.user_id
        where e.cohort_id = $1 and e.status <> 'pending' order by e.paid_at nulls last, e.created_at`, [c.id]),
    q('select week, count(*)::int as n from scorecards where cohort_id = $1 group by week', [c.id]),
  ]);
  const sc = Object.fromEntries(scoreCounts.map((x) => [x.week, x.n]));
  const active = enrolments.filter((e) => e.status === 'active').length;

  return (
    <>
      <Bar user={user} current="/admin" />
      <main id="main" className="wrap admin stack">
        <p className="small"><Link href="/admin">Admin</Link> / {c.name}</p>
        <h1 style={{ fontSize: '2rem' }}>{c.name}</h1>
        <Flash sp={sp} />
        <p className="muted">{s.taken} of {c.seat_cap} seats taken (including unpaid checkouts in the last 30 minutes). Founding seats left: {s.foundingLeft}. Public page: <Link href={`/enrol/${c.slug}`}>/enrol/{c.slug}</Link></p>

        <details className="card" open={false}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Cohort settings</summary>
          <form action={saveCohort} style={{ marginTop: 16 }}>
            <input type="hidden" name="id" value={c.id} />
            <div className="formgrid">
              <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" type="text" defaultValue={c.name} /></div>
              <div className="field"><label htmlFor="starts_on">Week 1 starts (a Monday)</label><input id="starts_on" name="starts_on" type="date" defaultValue={c.starts_on} /></div>
              <div className="field"><label htmlFor="enrol_opens_at">Enrolment opens (SAST)</label><input id="enrol_opens_at" name="enrol_opens_at" type="datetime-local" defaultValue={local(c.enrol_opens_at)} /></div>
              <div className="field"><label htmlFor="enrol_closes_at">Enrolment closes (SAST)</label><input id="enrol_closes_at" name="enrol_closes_at" type="datetime-local" defaultValue={local(c.enrol_closes_at)} /></div>
              <div className="field"><label htmlFor="price">Price (rand)</label><input id="price" name="price" type="text" inputMode="decimal" defaultValue={r(c.price_cents)} /></div>
              <div className="field"><label htmlFor="founding_price">Founding price (rand, optional)</label><input id="founding_price" name="founding_price" type="text" inputMode="decimal" defaultValue={r(c.founding_price_cents)} /></div>
              <div className="field"><label htmlFor="founding_seats">Founding seats</label><input id="founding_seats" name="founding_seats" type="number" min="0" defaultValue={c.founding_seats} /></div>
              <div className="field"><label htmlFor="founding_until">Founding price ends (SAST)</label><input id="founding_until" name="founding_until" type="datetime-local" defaultValue={local(c.founding_until)} /></div>
              <div className="field"><label htmlFor="seat_cap">Seat cap</label><input id="seat_cap" name="seat_cap" type="number" min="1" defaultValue={c.seat_cap} /></div>
              <div className="field"><label htmlFor="call_time">Call time (shown to members)</label><input id="call_time" name="call_time" type="text" defaultValue={c.call_time ?? ''} /></div>
              <div className="field"><label htmlFor="call_link">Live call link (Zoom or Google Meet)</label><input id="call_link" name="call_link" type="url" defaultValue={c.call_link ?? ''} /></div>
              <div className="field"><label htmlFor="whatsapp_link">WhatsApp community invite link</label><input id="whatsapp_link" name="whatsapp_link" type="url" defaultValue={c.whatsapp_link ?? ''} /></div>
            </div>
            <button className="btn" type="submit">Save cohort</button>
          </form>
        </details>

        <h2>Weeks</h2>
        <table className="t">
          <thead><tr><th>Week</th><th>Title</th><th>Opens (SAST)</th><th>Scorecards in</th></tr></thead>
          <tbody>
            {modules.map((m) => (
              <tr key={m.id}>
                <td>{m.week}</td>
                <td><Link href={`/admin/modules/${m.id}`}>{m.title}</Link></td>
                <td>{m.week === 0 ? 'On enrolment' : fmtDateTime(weekUnlockAt(c, m.week, m.unlock_at))}{m.unlock_at ? ' (override)' : ''}</td>
                <td>{m.week === 0 ? '-' : `${sc[m.week] || 0} / ${active}`}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>Members ({active} active)</h2>
          <a className="btn small ghost" href={`/admin/export/${c.id}`}>Download CSV</a>
        </div>
        {enrolments.length === 0 ? <p className="muted">No paid enrolments yet.</p> : (
          <table className="t">
            <thead><tr><th>Member</th><th>WhatsApp</th><th>Paid</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {enrolments.map((e) => (
                <tr key={e.id}>
                  <td>{e.name}<br /><span className="small muted">{e.email}<br />Ref {e.ref}</span></td>
                  <td>{e.phone || '-'}</td>
                  <td>{rand(e.price_cents)}{e.is_founding ? ' (founding)' : ''}<br /><span className="small muted">{e.paid_at ? fmtDateLong(e.paid_at) : '-'}</span></td>
                  <td><span className={`pill ${e.status}`}>{e.status}</span>{e.refund_requested_at && e.status === 'active' ? <><br /><span className="small">refund requested</span></> : null}</td>
                  <td>
                    {e.status === 'active' && (
                      <form action={markRefunded}>
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="back" value={`/admin/cohorts/${c.id}`} />
                        <button className="btn small ghost" type="submit">Mark refunded</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <details className="card">
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Create the next cohort from this one</summary>
          <p className="small muted" style={{ marginTop: 12 }}>Copies every week, task and file. Enrolment dates move by the same number of days. Holiday overrides are cleared, so check them after.</p>
          <form action={duplicateCohort}>
            <input type="hidden" name="id" value={c.id} />
            <div className="formgrid">
              <div className="field"><label htmlFor="dname">Name</label><input id="dname" name="name" type="text" placeholder="Cohort 2: May 2027" required /></div>
              <div className="field"><label htmlFor="dstart">Week 1 starts (a Monday)</label><input id="dstart" name="starts_on" type="date" required /></div>
            </div>
            <button className="btn dark" type="submit">Create cohort</button>
          </form>
        </details>
      </main>
    </>
  );
}
