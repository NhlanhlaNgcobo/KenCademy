import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Bar, Text, Flash } from '@/components/ui';
import { TaskList, Video } from '@/components/client';
import { requireUser } from '@/lib/auth.js';
import { q, one } from '@/lib/db.js';
import { isUnlocked, weekUnlockAt, fmtDateTime, rangeLabel } from '@/lib/schedule.js';
import { classroom } from '../../data';
import { saveScorecard } from '@/app/actions';

export const dynamic = 'force-dynamic';

const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default async function Week({ params, searchParams }) {
  const { n } = await params;
  const sp = await searchParams;
  const week = Number(n);
  const user = await requireUser(`/learn/week/${n}`);
  const c = await classroom(user.id);
  if (!c) redirect('/learn');
  const { cohort, modules } = c;
  const m = modules.find((x) => x.week === week);
  if (!m) notFound();

  if (!isUnlocked(cohort, m)) {
    return (
      <>
        <Bar user={user} current="/learn" />
        <main id="main" className="wrap section">
          <div className="card locked">
            <h1 style={{ fontSize: '1.8rem' }}>Week {week} opens {fmtDateTime(weekUnlockAt(cohort, week, m.unlock_at))}</h1>
            <p className="muted">Everyone in {cohort.name} moves together, so each week opens on its Monday morning.</p>
            <Link className="btn" href="/learn">Back to the classroom</Link>
          </div>
        </main>
      </>
    );
  }

  const [tasks, files, score] = await Promise.all([
    q(`select t.id, t.text, (d.task_id is not null) as done from tasks t left join task_done d on d.task_id = t.id and d.user_id = $1
        where t.module_id = $2 order by t.position, t.id`, [user.id, m.id]),
    q('select id, title, size_bytes, storage_key from files where module_id = $1 order by id', [m.id]),
    one('select * from scorecards where user_id = $1 and cohort_id = $2 and week = $3', [user.id, cohort.id, week]),
  ]);
  const prev = modules.find((x) => x.week === week - 1);
  const next = modules.find((x) => x.week === week + 1 && isUnlocked(cohort, x));
  const r = (cents) => (cents == null ? '' : String(Math.round(cents / 100)));

  return (
    <>
      <Bar user={user} current="/learn" />
      <main id="main">
        <section className="band">
          <div className="wrap">
            <p className="sub" style={{ margin: 0 }}><Link href="/learn" style={{ color: 'var(--mist)' }}>Classroom</Link> / Week {week}{week > 0 ? `, ${rangeLabel(cohort, week)}` : ''}</p>
            <h1>{m.title}</h1>
            <p className="sub" style={{ margin: 0 }}>{m.summary}</p>
          </div>
        </section>
        <div className="wrap lesson">
          <article className="body read">
            <Flash sp={sp} />
            {m.video_url && <Video url={m.video_url} title={`Week ${week}: ${m.title}`} />}
            <Text>{m.body}</Text>
            {week > 0 && (
              <section id="scorecard" style={{ marginTop: 32, borderTop: '1px solid var(--line)', paddingTop: 24 }}>
                <h2 style={{ fontSize: '1.4rem' }}>Week {week} scorecard</h2>
                <p className="small muted">Fill this in on Sunday. Only you and the Kengan team can see it. Leave blank anything that doesn't apply.</p>
                <form action={saveScorecard}>
                  <input type="hidden" name="week" value={week} />
                  <div className="scoregrid">
                    <div className="field"><label htmlFor="hours">Hours spent</label><input id="hours" name="hours" type="text" inputMode="decimal" defaultValue={score?.hours ?? ''} /></div>
                    <div className="field"><label htmlFor="spent">Rands spent</label><input id="spent" name="spent" type="text" inputMode="numeric" defaultValue={r(score?.spent_cents)} /></div>
                    <div className="field"><label htmlFor="earned">Rands earned</label><input id="earned" name="earned" type="text" inputMode="numeric" defaultValue={r(score?.earned_cents)} /></div>
                    <div className="field"><label htmlFor="outreach">Outreach sent</label><input id="outreach" name="outreach" type="text" inputMode="numeric" defaultValue={score?.outreach ?? ''} /></div>
                    <div className="field"><label htmlFor="replies">Replies</label><input id="replies" name="replies" type="text" inputMode="numeric" defaultValue={score?.replies ?? ''} /></div>
                    <div className="field"><label htmlFor="videos">Videos posted</label><input id="videos" name="videos" type="text" inputMode="numeric" defaultValue={score?.videos ?? ''} /></div>
                    <div className="field"><label htmlFor="sales">Sales</label><input id="sales" name="sales" type="text" inputMode="numeric" defaultValue={score?.sales ?? ''} /></div>
                  </div>
                  <div className="field"><label htmlFor="best">Best thing that happened</label><textarea id="best" name="best" defaultValue={score?.best ?? ''} /></div>
                  <div className="field"><label htmlFor="change">What you'll do differently next week</label><textarea id="change" name="change" defaultValue={score?.change ?? ''} /></div>
                  <button className="btn" type="submit">Save scorecard</button>
                </form>
              </section>
            )}
            <nav className="pager" aria-label="Weeks">
              {prev ? <Link className="btn ghost small" href={`/learn/week/${prev.week}`}>Week {prev.week}</Link> : <span />}
              {next && <Link className="btn ghost small" href={`/learn/week/${next.week}`}>Week {next.week}</Link>}
            </nav>
          </article>
          <aside>
            {tasks.length > 0 && <div className="card"><h3>Tasks</h3><TaskList tasks={tasks} /></div>}
            {m.proof_prompt && <div className="card"><h3>Proof to post on Friday</h3><p className="small" style={{ margin: 0 }}>{m.proof_prompt}</p></div>}
            {m.call_topic && <div className="card"><h3>Live call</h3><p className="small" style={{ margin: 0 }}>{cohort.call_time || 'Wednesdays, 19:00'}: {m.call_topic}</p></div>}
            {files.length > 0 && (
              <div className="card">
                <h3>Downloads</h3>
                <ul className="files">
                  {files.map((f) => (
                    <li key={f.id}><a href={`/files/${f.id}`}>{f.title}</a><span className="small muted">{f.storage_key.endsWith('.pdf') ? 'PDF' : 'Word'}, {size(f.size_bytes)}</span></li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
