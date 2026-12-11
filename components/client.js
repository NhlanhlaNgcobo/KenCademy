'use client';
import { useState, useTransition } from 'react';
import { toggleTask } from '@/app/actions';

export function TaskList({ tasks }) {
  const [state, setState] = useState(() => Object.fromEntries(tasks.map((t) => [t.id, t.done])));
  const [pending, start] = useTransition();
  const doneCount = Object.values(state).filter(Boolean).length;
  return (
    <>
      <div className="progress" aria-hidden="true"><span style={{ width: `${tasks.length ? (doneCount / tasks.length) * 100 : 0}%` }} /></div>
      <p className="small muted" aria-live="polite">{doneCount} of {tasks.length} done</p>
      <ul className="tasklist">
        {tasks.map((t) => (
          <li key={t.id} className={state[t.id] ? 'done' : ''}>
            <button
              type="button"
              aria-pressed={state[t.id]}
              disabled={pending}
              onClick={() => {
                setState((s) => ({ ...s, [t.id]: !s[t.id] }));
                start(async () => {
                  const r = await toggleTask(t.id);
                  if (!r?.ok) setState((s) => ({ ...s, [t.id]: !s[t.id] }));
                });
              }}
            >
              <span className="box" aria-hidden="true">{state[t.id] ? '✓' : ''}</span>
              <span className="txt">{t.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

// Loads the video player only when tapped, so the page costs no video data until then.
export function Video({ url, title }) {
  const [on, setOn] = useState(false);
  const yt = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  const src = yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0` : url;
  return (
    <div className="video">
      {on ? (
        <iframe src={src} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" onClick={() => setOn(true)}>
          <span className="play" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#0b1f1c"><path d="M8 5v14l11-7z" /></svg>
          </span>
          <span>Play this week's video</span>
          <span className="small" style={{ color: 'var(--mist)' }}>Uses mobile data once you tap play</span>
        </button>
      )}
    </div>
  );
}
