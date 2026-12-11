import { Bar, Flash } from '@/components/ui';
import { forgot } from '@/app/actions';

export const metadata = { title: 'Reset your password' };

export default async function Forgot({ searchParams }) {
  const sp = await searchParams;
  return (
    <>
      <Bar user={null} />
      <main id="main" className="auth">
        <div className="card">
          <h1>Reset your password</h1>
          <Flash sp={sp} />
          <p className="muted small">Enter the email you signed up with. We will send you a link to set a new password.</p>
          <form action={forgot}>
            <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
            <button className="btn" type="submit" style={{ width: '100%' }}>Send reset link</button>
          </form>
        </div>
      </main>
    </>
  );
}
