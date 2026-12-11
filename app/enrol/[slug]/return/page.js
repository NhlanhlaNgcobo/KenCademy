import Link from 'next/link';
import { Bar } from '@/components/ui';
import { requireUser } from '@/lib/auth.js';
import { one } from '@/lib/db.js';

export const metadata = { title: 'Payment' };

export default async function Return({ searchParams }) {
  const { ref } = await searchParams;
  const user = await requireUser('/learn');
  const e = ref ? await one('select status from enrolments where ref = $1 and user_id = $2', [ref, user.id]) : null;
  const active = e?.status === 'active';
  return (
    <>
      {!active && <meta httpEquiv="refresh" content="5" />}
      <Bar user={user} />
      <main id="main" className="auth">
        <div className="card">
          {active ? (
            <>
              <h1>You're in</h1>
              <p>Your payment went through and your seat is confirmed. The welcome week is open now.</p>
              <Link className="btn" href="/learn">Go to your classroom</Link>
            </>
          ) : (
            <>
              <h1>Confirming your payment</h1>
              <p>PayFast is confirming your payment with us. This usually takes a few seconds; this page checks again every 5 seconds.</p>
              <p className="small muted">If it takes more than 10 minutes, email us with reference {ref}. Don't pay again.</p>
            </>
          )}
        </div>
      </main>
    </>
  );
}
