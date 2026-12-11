import Link from 'next/link';
import { Bar, Flash } from '@/components/ui';
import { peekReset } from '@/lib/auth.js';
import { resetPassword } from '@/app/actions';

export const metadata = { title: 'Set a new password' };

export default async function Reset({ params, searchParams }) {
  const { token } = await params;
  const sp = await searchParams;
  const valid = await peekReset(token);
  return (
    <>
      <Bar user={null} />
      <main id="main" className="auth">
        <div className="card">
          <h1>Set a new password</h1>
          <Flash sp={sp} />
          {valid ? (
            <form action={resetPassword}>
              <input type="hidden" name="token" value={token} />
              <div className="field"><label htmlFor="password">New password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required /><span className="hint">At least 10 characters.</span></div>
              <button className="btn" type="submit" style={{ width: '100%' }}>Save password and log in</button>
            </form>
          ) : (
            <p>This link has expired or was already used. <Link href="/forgot">Request a new one.</Link></p>
          )}
        </div>
      </main>
    </>
  );
}
