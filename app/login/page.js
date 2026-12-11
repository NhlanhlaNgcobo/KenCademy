import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Bar, Flash } from '@/components/ui';
import { currentUser } from '@/lib/auth.js';
import { login } from '@/app/actions';

export const metadata = { title: 'Log in' };

export default async function Login({ searchParams }) {
  const sp = await searchParams;
  const next = typeof sp.next === 'string' ? sp.next : '/learn';
  if (await currentUser()) redirect(next.startsWith('/') ? next : '/learn');
  return (
    <>
      <Bar user={null} current="/login" />
      <main id="main" className="auth">
        <div className="card">
          <h1>Log in</h1>
          <Flash sp={sp} />
          <form action={login}>
            <input type="hidden" name="next" value={next} />
            <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
            <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required /></div>
            <button className="btn" type="submit" style={{ width: '100%' }}>Log in</button>
          </form>
          <p className="small" style={{ marginTop: 16 }}><Link href="/forgot">Forgot your password?</Link></p>
          <p className="small muted">New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></p>
        </div>
      </main>
    </>
  );
}
