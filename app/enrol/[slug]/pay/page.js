import { notFound, redirect } from 'next/navigation';
import { Bar } from '@/components/ui';
import { requireUser } from '@/lib/auth.js';
import { one } from '@/lib/db.js';
import { getCohort } from '@/lib/cohort.js';
import { checkoutForm, isPayfastConfigured } from '@/lib/payfast.js';
import { appUrl } from '@/lib/business.js';
import { rand } from '@/lib/schedule.js';
import { devSimulatePayment } from '@/app/actions';

export const metadata = { title: 'Pay' };

export default async function Pay({ params, searchParams }) {
  const { slug } = await params;
  const { ref } = await searchParams;
  const user = await requireUser(`/enrol/${slug}`);
  const cohort = await getCohort(slug);
  if (!cohort) notFound();
  const e = await one('select * from enrolments where ref = $1 and user_id = $2 and cohort_id = $3', [ref, user.id, cohort.id]);
  if (!e) redirect(`/enrol/${slug}`);
  if (e.status === 'active') redirect('/learn');
  const form = isPayfastConfigured()
    ? checkoutForm({ ref: e.ref, amountCents: e.price_cents, itemName: `KenCademy ${cohort.name}`, itemDescription: '12-week cohort', user, appUrl: appUrl(), cohortSlug: slug })
    : null;
  const devPay = process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEV_PAYMENTS === 'true';

  return (
    <>
      <Bar user={user} />
      <main id="main" className="auth">
        <div className="card" style={{ maxWidth: 520 }}>
          <h1>Pay {rand(e.price_cents)}</h1>
          <p className="muted small">Reference {e.ref}. Your seat is held for 30 minutes.</p>
          {form ? (
            <form action={form.action} method="post">
              {form.fields.map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <button className="btn" type="submit" style={{ width: '100%' }}>Pay with PayFast</button>
              <p className="small muted" style={{ marginTop: 12 }}>Card, instant EFT, SnapScan and more. You will come back here after paying.</p>
            </form>
          ) : (
            <p className="error">Payments are not set up yet: add the PayFast merchant details to .env.</p>
          )}
          {devPay && (
            <form action={devSimulatePayment} style={{ marginTop: 20, borderTop: '1px solid var(--line)', paddingTop: 16 }}>
              <input type="hidden" name="ref" value={e.ref} />
              <p className="small warn">Local testing only. This button never appears in production.</p>
              <button className="btn ghost small" type="submit">Simulate a successful payment</button>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
