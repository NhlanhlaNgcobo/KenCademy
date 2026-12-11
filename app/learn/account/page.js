import { Bar, Flash } from '@/components/ui';
import { requireUser } from '@/lib/auth.js';
import { activeEnrolment, refundDeadline } from '@/lib/cohort.js';
import { fmtDateLong, fmtDateTime, rand } from '@/lib/schedule.js';
import { updateAccount, changePassword, requestRefund, logout } from '@/app/actions';

export const metadata = { title: 'Account' };
export const dynamic = 'force-dynamic';

export default async function Account({ searchParams }) {
  const sp = await searchParams;
  const user = await requireUser('/learn/account');
  const ae = await activeEnrolment(user.id);
  const deadline = ae ? refundDeadline(ae.enrolment, ae.cohort) : null;
  const canRefund = ae && new Date() <= deadline;

  return (
    <>
      <Bar user={user} current="/learn/account" />
      <main id="main" className="wrap" style={{ padding: '32px 20px 64px', maxWidth: 760 }}>
        <h1 style={{ fontSize: '2rem' }}>Your account</h1>
        <Flash sp={sp} />
        <div className="stack">
          <div className="card">
            <h2 style={{ fontSize: '1.3rem' }}>Details</h2>
            <form action={updateAccount}>
              <div className="field"><label htmlFor="name">Full name</label><input id="name" name="name" type="text" defaultValue={user.name} required /></div>
              <div className="field"><label>Email</label><p style={{ margin: 0 }}>{user.email}</p></div>
              <div className="field"><label htmlFor="phone">WhatsApp number</label><input id="phone" name="phone" type="tel" defaultValue={user.phone ?? ''} /></div>
              <label className="check"><input type="checkbox" name="optin" defaultChecked={user.marketing_opt_in} /><span>Email me about new cohorts and free workshops.</span></label>
              <button className="btn small" type="submit">Save details</button>
            </form>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.3rem' }}>Change password</h2>
            <form action={changePassword}>
              <div className="field"><label htmlFor="current">Current password</label><input id="current" name="current" type="password" autoComplete="current-password" required /></div>
              <div className="field"><label htmlFor="password">New password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required /></div>
              <button className="btn small" type="submit">Change password</button>
            </form>
          </div>

          {ae && (
            <div className="card">
              <h2 style={{ fontSize: '1.3rem' }}>Your enrolment</h2>
              <dl className="kv">
                <dt>Cohort</dt><dd>{ae.cohort.name}</dd>
                <dt>Paid</dt><dd>{rand(ae.enrolment.price_cents)} on {fmtDateLong(ae.enrolment.paid_at)}</dd>
                <dt>Reference</dt><dd>{ae.enrolment.ref}</dd>
                <dt>Refund until</dt><dd>{fmtDateTime(deadline)}</dd>
              </dl>
              {ae.enrolment.refund_requested_at ? (
                <p className="notice" style={{ marginTop: 16 }}>You asked for a refund on {fmtDateLong(ae.enrolment.refund_requested_at)}. It will be paid back to your card or account within 30 days at the latest.</p>
              ) : canRefund ? (
                <form action={requestRefund} style={{ marginTop: 16 }}>
                  <div className="field"><label htmlFor="reason">Ask for a full refund <span className="muted">(reason optional)</span></label><textarea id="reason" name="reason" /></div>
                  <button className="btn ghost small" type="submit">Request a full refund</button>
                </form>
              ) : (
                <p className="small muted" style={{ marginTop: 16 }}>The refund period for this cohort has ended.</p>
              )}
            </div>
          )}

          <form action={logout}><button className="btn ghost small" type="submit">Log out</button></form>
        </div>
      </main>
    </>
  );
}
