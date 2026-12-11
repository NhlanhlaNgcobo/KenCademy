import Link from 'next/link';
import { Bar } from '@/components/ui';
import { Footer } from '@/components/footer';
import { currentUser } from '@/lib/auth.js';
import { featuredCohort, seats, price, enrolState, modulesFor, userEnrolment } from '@/lib/cohort.js';
import { fmtDateLong, fmtDate, weekUnlockAt, weekRange, cohortEnd, rand } from '@/lib/schedule.js';

export const dynamic = 'force-dynamic';

const WEEK_RHYTHM = [
  ['Monday 06:00', 'The week opens', 'A short kick-off video, the workbook section, and a task list for the week.'],
  ['Wednesday 19:00', 'Live call', 'An hour together: a live build, pitch practice or problem clinic. Recorded for anyone who misses it.'],
  ['Friday', 'Show your work', 'Post what you made or sent. Every post gets feedback.'],
  ['Sunday', 'Scorecard', 'Hours, rands spent, rands earned, replies, sales. You see your own numbers move week by week.'],
];

const faq = (endWeek1) => [
  ['Will I make money from this?', 'Maybe, maybe not. Nobody honest can promise income. What you will get is a real test of seven methods with your own numbers, so you know which one is worth your time. Results depend on your effort, your area and your budget.'],
  ['How much data does it use?', 'Videos only load when you tap play, and every workbook is a download you can read offline. Live calls can use 500 MB or more an hour on video; joining by audio only uses much less, and every call is recorded.'],
  ['I work full time. Can I keep up?', 'Plan on 8 to 10 hours a week: an hour on weekday evenings and a block on Saturday. Weeks that fall on public holidays are lighter, and every call is recorded.'],
  ['Do I need money to start?', 'No. Most methods start at R0 with a phone and data. Buying stock for Takealot or Amazon in week 6 is optional, and only from money you can afford to lose.'],
  ['What if I join and it is not for me?', `You get a full refund if you ask within 7 days of paying, or until the end of week 1 (${endWeek1}), whichever is later. No conditions.`],
  ['Is there anything about crypto, forex or investing?', 'No. Business methods only.'],
  ['What happens after the 12 weeks?', 'You keep the workbooks and your scorecards, and stay in the alumni community.'],
];

export default async function Home() {
  const user = await currentUser();
  const cohort = await featuredCohort();
  if (!cohort) {
    return (
      <>
        <Bar user={user} />
        <main id="main" className="wrap section"><h1>KenCademy</h1><p>The next cohort will be announced soon.</p></main>
      </>
    );
  }
  const [s, modules, mine] = await Promise.all([seats(cohort), modulesFor(cohort.id), user ? userEnrolment(user.id, cohort.id) : null]);
  const p = price(cohort, s);
  const state = enrolState(cohort, s);
  const enrolled = mine?.status === 'active';
  const start = weekRange(cohort, 1).start;
  const end = cohortEnd(cohort);
  const endWeek1 = `Sunday ${fmtDate(weekRange(cohort, 1).end)}`;

  const cta = enrolled ? (
    <Link className="btn" href="/learn">Go to your classroom</Link>
  ) : state === 'open' ? (
    <Link className="btn" href={`/enrol/${cohort.slug}`}>Enrol for {rand(p.cents)}</Link>
  ) : state === 'not_open' ? (
    <Link className="btn" href="/signup?next=/&remind=1">Remind me when enrolment opens</Link>
  ) : (
    <Link className="btn" href="/signup?next=/&remind=1">Join the waiting list for the next cohort</Link>
  );

  const statusLine = enrolled
    ? 'You are enrolled in this cohort.'
    : state === 'open'
      ? `${s.left} of ${cohort.seat_cap} seats left. Enrolment closes ${fmtDateLong(cohort.enrol_closes_at)} at 23:59.`
      : state === 'not_open'
        ? `Enrolment opens ${fmtDateLong(cohort.enrol_opens_at)}.`
        : state === 'full' ? 'This cohort is full.' : 'Enrolment for this cohort has closed.';

  return (
    <>
      <Bar user={user} />
      <main id="main">
        <section className="hero">
          <div className="wrap">
            <div>
              <h1>Test seven ways to earn online in South Africa, then commit to the one that works for you.</h1>
              <p className="lede">KenCademy is a 12-week cohort by Kengan Automations. Everyone starts on the same Monday and moves through it together: websites, AI automations, freelancing, Takealot and Amazon, content and streaming.</p>
              <dl className="facts">
                <div><dt>Starts</dt><dd>{fmtDateLong(start)}</dd></div>
                <div><dt>Ends</dt><dd>{fmtDateLong(end)}</dd></div>
                <div><dt>Time each week</dt><dd>8 to 10 hours</dd></div>
                <div><dt>{p.isFounding ? 'Founding price' : 'Price'}</dt><dd>{rand(p.cents)}</dd></div>
              </dl>
              <div className="row">{cta}<Link className="btn ghost" href="#weeks">See the 12 weeks</Link></div>
              <p className="price-note">
                {statusLine}{' '}
                {p.isFounding && !enrolled && `Founding price for the first ${cohort.founding_seats} members or until ${fmtDateLong(cohort.founding_until)}, then ${rand(cohort.price_cents)}.`}
              </p>
            </div>
            <div className="railbox" id="weeks">
              <h2>{cohort.name}</h2>
              <ol className="vrail">
                {modules.map((m) => (
                  <li key={m.week} className={[0, 8, cohort.weeks].includes(m.week) ? 'key' : ''}>
                    <span className="pin" aria-hidden="true">{m.week}</span>
                    <span className="t">{m.title}</span>
                    <span className="d">{m.week === 0 ? 'before we start' : fmtDate(weekUnlockAt(cohort, m.week))}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <h2>How every week runs</h2>
            <p className="muted read">Weeks 1 to 7 test one method each, with a small task you can finish in a week. Week 8 you score your tests and choose. Weeks 9 to 12 you commit to your method with others who chose the same one.</p>
            <div className="weekgrid">
              {WEEK_RHYTHM.map(([when, title, text]) => (
                <div className="card" key={when}>
                  <p className="when">{when}</p>
                  <h3>{title}</h3>
                  <p className="muted small">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section alt">
          <div className="wrap twocol">
            <div>
              <h2>What you need</h2>
              <ul>
                <li>A smartphone and mobile data. A laptop helps in weeks 2 to 4 (websites and automations).</li>
                <li>8 to 10 hours a week, from {fmtDateLong(start)} to {fmtDateLong(end)}.</li>
                <li>R0 to start. Stock for Takealot or Amazon is optional.</li>
                <li>A WhatsApp number for the cohort community.</li>
              </ul>
            </div>
            <div>
              <h2>What this is not</h2>
              <ul>
                <li>Not a promise of income. You will see your own numbers, good and bad.</li>
                <li>Not investing, crypto or forex.</li>
                <li>Not a pile of videos to watch alone: you post work every week and get feedback.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section" id="enrol">
          <div className="wrap twocol">
            <div>
              <h2>Price and refunds</h2>
              <p><strong>{rand(p.cents)}</strong>{p.isFounding ? ` founding price, then ${rand(cohort.price_cents)}` : ''}, paid once in rands through PayFast: card, instant EFT or SnapScan. No dollar charges or forex fees.</p>
              <p>Included: all 12 weeks, the weekly live calls and recordings, feedback on your work, all eight workbooks with the scripts, templates and profit calculator, and your scorecards.</p>
              <p>Full refund if you ask within 7 days of paying, or until {endWeek1}, whichever is later. <Link href="/legal/refunds">Refund policy</Link></p>
              <div className="row">{cta}</div>
              <p className="muted small" style={{ marginTop: 12 }}>{statusLine}</p>
            </div>
            <div className="faq">
              <h2>Questions</h2>
              {faq(endWeek1).map(([qq, a]) => (
                <details key={qq}><summary>{qq}</summary><p>{a}</p></details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
