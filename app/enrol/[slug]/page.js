import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Bar, Flash } from '@/components/ui';
import { Footer } from '@/components/footer';
import { requireUser } from '@/lib/auth.js';
import { getCohort, seats, price, enrolState, userEnrolment } from '@/lib/cohort.js';
import { fmtDateLong, cohortEnd, rand } from '@/lib/schedule.js';
import { startCheckout } from '@/app/actions';

export const metadata = { title: 'Enrol' };

export default async function Enrol({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  const cohort = await getCohort(slug);
  if (!cohort) notFound();
  const user = await requireUser(`/enrol/${slug}`);
  const mine = await userEnrolment(user.id, cohort.id);
  if (mine?.status === 'active') redirect('/learn');
  const s = await seats(cohort);
  const p = price(cohort, s);
  const state = enrolState(cohort, s);

  return (
    <>
      <Bar user={user} />
      <main id="main" className="auth">
        <div className="card" style={{ maxWidth: 560 }}>
          <h1>Enrol in {cohort.name}</h1>
          <Flash sp={sp} />
          {sp.cancelled && <p className="warn">Payment was cancelled. Nothing was charged. You can try again below.</p>}
          <dl className="kv" style={{ margin: '16px 0 20px' }}>
            <dt>Starts</dt><dd>{fmtDateLong(cohort.starts_on + 'T12:00:00+02:00')}</dd>
            <dt>Ends</dt><dd>{fmtDateLong(cohortEnd(cohort))}</dd>
            <dt>Live calls</dt><dd>{cohort.call_time || 'Wednesdays, 19:00'}</dd>
            <dt>Price</dt><dd>{rand(p.cents)}{p.isFounding ? ` (founding price; then ${rand(cohort.price_cents)})` : ''}</dd>
          </dl>
          {state === 'open' ? (
            <form action={startCheckout}>
              <input type="hidden" name="cohort" value={cohort.slug} />
              <p className="small">You pay once, in rands, through PayFast. You can ask for a full refund within 7 days of paying, or until the end of week 1, whichever is later.</p>
              <label className="check"><input type="checkbox" name="agree" required /><span>I have read the <Link href="/legal/terms" target="_blank">terms</Link> and <Link href="/legal/refunds" target="_blank">refund policy</Link>, and I understand that results vary and income is not promised.</span></label>
              <button className="btn" type="submit" style={{ width: '100%' }}>Continue to payment</button>
            </form>
          ) : (
            <p className="warn">
              {state === 'not_open' && `Enrolment opens ${fmtDateLong(cohort.enrol_opens_at)}.`}
              {state === 'closed' && 'Enrolment for this cohort has closed.'}
              {state === 'full' && 'This cohort is full.'}
            </p>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
