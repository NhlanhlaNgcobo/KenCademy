import Link from 'next/link';
import { Bar, Rail } from '@/components/ui';
import { requireUser } from '@/lib/auth.js';
import { featuredCohort } from '@/lib/cohort.js';
import { currentWeek, isUnlocked, weekUnlockAt, weekRange, fmtDateLong, fmtDateTime, rangeLabel, fmtDate } from '@/lib/schedule.js';
import { classroom } from './data';

export const metadata = { title: 'Classroom' };
export const dynamic = 'force-dynamic';

export default async function Learn({ searchParams }) {
  const sp = await searchParams;
  const user = await requireUser('/learn');
  const c = await classroom(user.id);
  const first = user.name.split(' ')[0];

  if (!c) {
    const next = await featuredCohort();
    return (
      <>
        <Bar user={user} current="/learn" />
        <main id="main" className="wrap section">
          <h1>Hi {first}</h1>
          <p className="read">You are not enrolled in a cohort yet.{next ? ` ${next.name} starts ${fmtDateLong(weekRange(next, 1).start)}.` : ''}</p>
          {next && <Link className="btn" href={`/enrol/${next.slug}`}>See {next.name}</Link>}
        </main>
      </>
    );
  }

  const { cohort, modules, progress, scored } = c;
  const now = new Date();
  const cw = currentWeek(cohort, now);
  const thisWeek = modules.find((m) => m.week === Math.min(cw, cohort.weeks));
  const nextLocked = modules.find((m) => !isUnlocked(cohort, m, now));
  const p = thisWeek ? progress[thisWeek.id] : null;
  const heading = cw === 0 ? `Welcome, ${first}. We start ${fmtDateLong(weekRange(cohort, 1).start)}.`
    : cw > cohort.weeks ? `Well done, ${first}. ${cohort.name} is complete.`
    : `Week ${cw}, ${first}: ${thisWeek?.title}`;

  return (
    <>
      <Bar user={user} current="/learn" />
      <main id="main">
        <section className="band">
          <div className="wrap">
            {sp.welcome && <p className="notice" role="status">Your seat is confirmed. Start with the welcome week below.</p>}
            <h1>{heading}</h1>
            <p className="sub">{cohort.name}{cw >= 1 && cw <= cohort.weeks ? `, ${rangeLabel(cohort, cw)}` : ''}</p>
            <Rail cohort={cohort} modules={modules} now={now} />
          </div>
        </section>
        <div className="wrap dash">
          <div className="stack">
            {thisWeek && (
              <div className="card">
                <h2 style={{ fontSize: '1.4rem' }}>{thisWeek.week === 0 ? 'Before we start' : 'This week'}</h2>
                <h3>{thisWeek.title}</h3>
                <p className="muted">{thisWeek.summary}</p>
                {p && <><div className="progress" aria-hidden="true"><span style={{ width: `${(p.done / p.total) * 100}%` }} /></div><p className="small muted">{p.done} of {p.total} tasks done</p></>}
                <Link className="btn" href={`/learn/week/${thisWeek.week}`}>Open week {thisWeek.week}</Link>
              </div>
            )}
            <div className="card">
              <h2 style={{ fontSize: '1.4rem' }}>All weeks</h2>
              <ul className="weeklist">
                {modules.map((m) => {
                  const open = isUnlocked(cohort, m, now);
                  const pr = progress[m.id];
                  const status = open
                    ? [pr ? `${pr.done} of ${pr.total} tasks` : '', m.week > 0 && scored.has(m.week) ? 'scorecard in' : ''].filter(Boolean).join(', ')
                    : `Opens ${fmtDate(weekUnlockAt(cohort, m.week, m.unlock_at))}`;
                  return (
                    <li key={m.id} className={m.week === cw ? 'now' : open ? 'open' : ''}>
                      <span className="n">{m.week}</span>
                      <span>
                        {open ? <Link href={`/learn/week/${m.week}`}>{m.title}</Link> : <span style={{ fontWeight: 600, color: 'var(--stone)' }}>{m.title}</span>}
                        <span className="meta" style={{ display: 'block' }}>{m.week === 0 ? 'Before week 1' : rangeLabel(cohort, m.week)}</span>
                      </span>
                      <span className="meta">{status}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <aside className="side">
            <div className="card">
              <h3>Live call</h3>
              <p className="small">{cohort.call_time || 'Wednesdays, 19:00'}{thisWeek?.call_topic ? `. This week: ${thisWeek.call_topic}.` : ''}</p>
              {cohort.call_link ? <a className="btn small" href={cohort.call_link} target="_blank" rel="noopener">Join the call</a> : <p className="small muted">The call link appears here before the first call.</p>}
            </div>
            <div className="card">
              <h3>Cohort community</h3>
              <p className="small">Questions, Friday "show your work" posts and Sunday scorecards happen in the cohort's WhatsApp community.</p>
              {cohort.whatsapp_link ? <a className="btn small" href={cohort.whatsapp_link} target="_blank" rel="noopener">Open WhatsApp community</a> : <p className="small muted">The invite link appears here during welcome week.</p>}
            </div>
            {nextLocked && (
              <div className="card">
                <h3>Next to open</h3>
                <p className="small">Week {nextLocked.week}: {nextLocked.title}<br /><span className="muted">{fmtDateTime(weekUnlockAt(cohort, nextLocked.week, nextLocked.unlock_at))}</span></p>
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
