import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Bar, Flash } from '@/components/ui';
import { currentUser } from '@/lib/auth.js';
import { signup } from '@/app/actions';

export const metadata = { title: 'Create an account' };

export default async function Signup({ searchParams }) {
  const sp = await searchParams;
  const next = typeof sp.next === 'string' ? sp.next : '/learn';
  if (await currentUser()) redirect(next.startsWith('/') ? next : '/learn');
  const remind = sp.remind === '1';
  return (
    <>
      <Bar user={null} />
      <main id="main" className="auth">
        <div className="card">
          <h1>{remind ? 'Get a reminder' : 'Create your account'}</h1>
          <p className="muted small">{remind ? 'Create a free account and tick the box below. We will email you when enrolment opens.' : 'You need an account to enrol and to use the classroom.'}</p>
          <Flash sp={sp} />
          <form action={signup}>
            <input type="hidden" name="next" value={next} />
            <div className="field"><label htmlFor="name">Full name</label><input id="name" name="name" type="text" autoComplete="name" required /></div>
            <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
            <div className="field">
              <label htmlFor="phone">WhatsApp number <span className="muted">(optional)</span></label>
              <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="082 123 4567" />
              <span className="hint">Only used to add you to the cohort's WhatsApp community.</span>
            </div>
            <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required /><span className="hint">At least 10 characters.</span></div>
            <label className="check"><input type="checkbox" name="optin" defaultChecked={remind} /><span>Email me about new cohorts and free workshops. You can unsubscribe at any time.</span></label>
            <label className="check"><input type="checkbox" name="terms" required /><span>I accept the <Link href="/legal/terms" target="_blank">terms</Link> and <Link href="/legal/privacy" target="_blank">privacy policy</Link>.</span></label>
            <button className="btn" type="submit" style={{ width: '100%' }}>Create account</button>
          </form>
          <p className="small muted" style={{ marginTop: 16 }}>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></p>
        </div>
      </main>
    </>
  );
}
