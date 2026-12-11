import Link from 'next/link';
import { business } from '@/lib/business.js';

const missing = 'To be added';

export function Footer() {
  const b = business();
  return (
    <footer className="footer">
      <div className="wrap">
        <p style={{ margin: 0 }}>
          KenCademy is run by {b.legalName || b.tradingName}{b.regNumber ? ` (reg. ${b.regNumber})` : ''}.{' '}
          Address: {b.address || missing}. Phone: {b.phone || missing}. Email: {b.email || missing}.
        </p>
        <nav className="row" aria-label="Legal">
          <Link href="/legal/terms">Terms</Link>
          <Link href="/legal/privacy">Privacy</Link>
          <Link href="/legal/refunds">Refunds</Link>
          <a href={b.website}>kenganautomation.co.za</a>
        </nav>
        <p style={{ margin: 0 }}>Results vary. Nothing on this site is financial advice.</p>
      </div>
    </footer>
  );
}
