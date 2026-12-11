import Link from 'next/link';
import { logout } from '@/app/actions';
import { weekUnlockAt, fmtDate, currentWeek } from '@/lib/schedule.js';

export function Mark() {
  return (
    <Link href="/" className="mark" aria-label="KenCademy home">
      <span className="dot" aria-hidden="true" />
      <span>Ken<b>Cademy</b></span>
    </Link>
  );
}

export function Bar({ user, current }) {
  const cur = (href) => (current === href ? 'page' : undefined);
  return (
    <header className="bar">
      <div className="wrap">
        <Mark />
        <nav aria-label="Main">
          {user ? (
            <>
              <Link href="/learn" aria-current={cur('/learn')}>Classroom</Link>
              <Link href="/learn/account" aria-current={cur('/learn/account')}>Account</Link>
              {user.role === 'admin' && <Link href="/admin" aria-current={cur('/admin')}>Admin</Link>}
              <form action={logout} className="bar-logout"><button className="linkbtn" type="submit">Log out</button></form>
            </>
          ) : (
            <>
              <Link href="/login" aria-current={cur('/login')}>Log in</Link>
              <Link href="/#enrol">Enrol</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

// Plain text -> paragraphs and bullet lists. Content is escaped by React; no HTML is interpreted.
export function Text({ children }) {
  const blocks = String(children || '').replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((b, i) => {
    const isBullet = (l) => /^\s*-\s+/.test(l);
    const lines = b.split('\n');
    const lead = isBullet(lines[0]) ? null : lines[0];
    const rest = lead === null ? lines : lines.slice(1);
    if (rest.length && rest.every(isBullet)) {
      return (
        <div key={i}>
          {lead && <p>{lead}</p>}
          <ul>{rest.map((l, j) => <li key={j}>{l.replace(/^\s*-\s+/, '')}</li>)}</ul>
        </div>
      );
    }
    return <p key={i}>{lines.join(' ')}</p>;
  });
}

// Horizontal rail of weeks 0..N. Opened weeks link; the current week is highlighted.
export function Rail({ cohort, modules, linkable = true, now = new Date() }) {
  const cw = currentWeek(cohort, now);
  const stops = Array.from({ length: cohort.weeks + 1 }, (_, n) => n);
  const pct = Math.min(cw, cohort.weeks) / cohort.weeks;
  return (
    <div className="railwrap">
      <div className="rail" role="list" aria-label="Cohort weeks">
        <span className="seg" style={{ width: `calc(${pct} * (100% - 100% / 13))` }} aria-hidden="true" />
        {stops.map((n) => {
          const m = modules.find((x) => x.week === n);
          const open = m ? weekUnlockAt(cohort, n, m.unlock_at) <= now : false;
          const state = n === cw ? 'now' : n < cw ? 'done' : '';
          const label = n === 0 ? 'Welcome' : fmtDate(weekUnlockAt(cohort, n));
          const inner = (
            <>
              <span className="pin">{n}</span>
              <span>{label}</span>
            </>
          );
          return linkable && open ? (
            <Link key={n} role="listitem" href={`/learn/week/${n}`} className={`stop ${state}`} aria-current={n === cw ? 'step' : undefined} aria-label={`Week ${n}${n === cw ? ', this week' : ''}`}>{inner}</Link>
          ) : (
            <span key={n} role="listitem" className={`stop ${state}`} aria-label={`Week ${n}${open ? '' : ', opens ' + label}`}>{inner}</span>
          );
        })}
      </div>
    </div>
  );
}

export function Flash({ sp }) {
  if (sp?.error) return <p className="error" role="alert">{sp.error}</p>;
  if (sp?.ok) return <p className="notice" role="status">{sp.ok}</p>;
  return null;
}
