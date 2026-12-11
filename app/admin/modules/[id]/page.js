import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Bar, Flash } from '@/components/ui';
import { requireAdmin } from '@/lib/auth.js';
import { q, one } from '@/lib/db.js';
import { getCohortById } from '@/lib/cohort.js';
import { weekUnlockAt, fmtDateTime } from '@/lib/schedule.js';
import { saveModule, uploadFile, removeFile } from '../../actions';

export const dynamic = 'force-dynamic';
const local = (d) => (d ? new Date(new Date(d).getTime() + 2 * 3600000).toISOString().slice(0, 16) : '');

export default async function ModuleAdmin({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireAdmin();
  const m = await one('select * from modules where id = $1', [Number(id)]);
  if (!m) notFound();
  const c = await getCohortById(m.cohort_id);
  const [tasks, files] = await Promise.all([
    q('select * from tasks where module_id = $1 order by position, id', [m.id]),
    q('select * from files where module_id = $1 order by id', [m.id]),
  ]);

  return (
    <>
      <Bar user={user} current="/admin" />
      <main id="main" className="wrap admin stack" style={{ maxWidth: 860 }}>
        <p className="small"><Link href="/admin">Admin</Link> / <Link href={`/admin/cohorts/${c.id}`}>{c.name}</Link> / Week {m.week}</p>
        <h1 style={{ fontSize: '2rem' }}>Week {m.week}: {m.title}</h1>
        <Flash sp={sp} />
        <p className="muted">Opens {m.week === 0 ? 'on enrolment' : fmtDateTime(weekUnlockAt(c, m.week, m.unlock_at))}.</p>
        <form action={saveModule} className="card">
          <input type="hidden" name="id" value={m.id} />
          <div className="field"><label htmlFor="title">Title</label><input id="title" name="title" type="text" defaultValue={m.title} required /></div>
          <div className="field"><label htmlFor="summary">One-line summary</label><input id="summary" name="summary" type="text" defaultValue={m.summary ?? ''} /></div>
          <div className="field"><label htmlFor="video_url">Kick-off video link (YouTube, unlisted is fine)</label><input id="video_url" name="video_url" type="url" defaultValue={m.video_url ?? ''} /></div>
          <div className="field">
            <label htmlFor="body">Lesson text</label>
            <textarea id="body" name="body" defaultValue={m.body ?? ''} style={{ minHeight: 280 }} />
            <span className="hint">Leave a blank line between paragraphs. Start a line with "- " for a bullet point.</span>
          </div>
          <div className="field"><label htmlFor="tasks">Tasks, one per line</label><textarea id="tasks" name="tasks" defaultValue={tasks.map((t) => t.text).join('\n')} /></div>
          <div className="field"><label htmlFor="proof_prompt">Proof to post on Friday</label><input id="proof_prompt" name="proof_prompt" type="text" defaultValue={m.proof_prompt ?? ''} /></div>
          <div className="field"><label htmlFor="call_topic">Live call topic</label><input id="call_topic" name="call_topic" type="text" defaultValue={m.call_topic ?? ''} /></div>
          <div className="field">
            <label htmlFor="unlock_at">Open at a different time (SAST, optional)</label>
            <input id="unlock_at" name="unlock_at" type="datetime-local" defaultValue={local(m.unlock_at)} />
            <span className="hint">Use this when Monday is a public holiday. Leave empty to open on Monday at 06:00.</span>
          </div>
          <button className="btn" type="submit">Save week</button>
        </form>

        <div className="card">
          <h2 style={{ fontSize: '1.3rem' }}>Files for this week</h2>
          {files.length === 0 ? <p className="muted">No files yet.</p> : (
            <ul className="files">
              {files.map((f) => (
                <li key={f.id}>
                  <a href={`/files/${f.id}`}>{f.title}</a>
                  <form action={removeFile}><input type="hidden" name="id" value={f.id} /><button className="linkbtn" type="submit">Remove</button></form>
                </li>
              ))}
            </ul>
          )}
          <form action={uploadFile} style={{ marginTop: 16 }}>
            <input type="hidden" name="module_id" value={m.id} />
            <div className="formgrid">
              <div className="field"><label htmlFor="ftitle">Title shown to members</label><input id="ftitle" name="title" type="text" /></div>
              <div className="field"><label htmlFor="file">File (PDF, Word, Excel, ZIP, image; up to 50 MB)</label><input id="file" name="file" type="file" required /></div>
            </div>
            <button className="btn small dark" type="submit">Upload</button>
          </form>
        </div>
      </main>
    </>
  );
}
