import crypto from 'node:crypto';
import { q, one } from './db.js';
import { weekRange } from './schedule.js';

const COHORT_COLS = `id, slug, name, starts_on::text as starts_on, weeks, enrol_opens_at, enrol_closes_at,
  price_cents, founding_price_cents, founding_seats, founding_until, seat_cap, whatsapp_link, call_link, call_time`;

export const getCohort = (slug) => one(`select ${COHORT_COLS} from cohorts where slug = $1`, [slug]);
export const getCohortById = (id) => one(`select ${COHORT_COLS} from cohorts where id = $1`, [id]);
export const allCohorts = () => q(`select ${COHORT_COLS} from cohorts order by starts_on`);

// The cohort to sell on the home page: open for enrolment now, else the next one to open, else the latest.
export async function featuredCohort() {
  return (
    (await one(`select ${COHORT_COLS} from cohorts where enrol_opens_at <= now() and enrol_closes_at > now() order by starts_on limit 1`)) ||
    (await one(`select ${COHORT_COLS} from cohorts where enrol_opens_at > now() order by enrol_opens_at limit 1`)) ||
    (await one(`select ${COHORT_COLS} from cohorts order by starts_on desc limit 1`))
  );
}

// A checkout that has not been paid holds its seat for 30 minutes.
const HOLD = `(status = 'active' or (status = 'pending' and created_at > now() - interval '30 minutes'))`;

export async function seats(cohort) {
  const r = await one(
    `select count(*) filter (where ${HOLD})::int as taken,
            count(*) filter (where ${HOLD} and is_founding)::int as founding_taken
       from enrolments where cohort_id = $1`, [cohort.id]);
  return { taken: r.taken, left: Math.max(0, cohort.seat_cap - r.taken), foundingLeft: Math.max(0, cohort.founding_seats - r.founding_taken) };
}

export function price(cohort, s, now = new Date()) {
  const foundingOpen = cohort.founding_price_cents && cohort.founding_until && now < new Date(cohort.founding_until) && s.foundingLeft > 0;
  return foundingOpen ? { cents: cohort.founding_price_cents, isFounding: true } : { cents: cohort.price_cents, isFounding: false };
}

export function enrolState(cohort, s, now = new Date()) {
  if (now < new Date(cohort.enrol_opens_at)) return 'not_open';
  if (now >= new Date(cohort.enrol_closes_at)) return 'closed';
  if (s.left <= 0) return 'full';
  return 'open';
}

export async function userEnrolment(userId, cohortId) {
  return one(`select * from enrolments where user_id = $1 and cohort_id = $2 order by (status = 'active') desc, created_at desc limit 1`, [userId, cohortId]);
}

// The member's current cohort for the classroom (active enrolment, most recent start).
export async function activeEnrolment(userId) {
  const e = await one(
    `select e.*, c.slug from enrolments e join cohorts c on c.id = e.cohort_id
      where e.user_id = $1 and e.status = 'active' order by c.starts_on desc limit 1`, [userId]);
  if (!e) return null;
  return { enrolment: e, cohort: await getCohortById(e.cohort_id) };
}

export async function createPendingEnrolment(userId, cohort, p) {
  const ref = 'KC' + crypto.randomBytes(6).toString('hex').toUpperCase();
  await q(`delete from enrolments where user_id = $1 and cohort_id = $2 and status = 'pending'`, [userId, cohort.id]);
  return one(
    `insert into enrolments(user_id, cohort_id, status, ref, price_cents, is_founding)
     values ($1,$2,'pending',$3,$4,$5) returning *`, [userId, cohort.id, ref, p.cents, p.isFounding]);
}

export async function activate(ref, { pfPaymentId = null, grossCents }) {
  const e = await one('select * from enrolments where ref = $1', [ref]);
  if (!e) return { ok: false, note: 'unknown reference' };
  if (grossCents !== undefined && Math.abs(grossCents - e.price_cents) > 1) return { ok: false, note: `amount mismatch: paid ${grossCents}, expected ${e.price_cents}`, enrolment: e };
  if (e.status === 'active') return { ok: true, note: 'already active', enrolment: e };
  const upd = await one(
    `update enrolments set status = 'active', paid_at = now(), pf_payment_id = $2 where id = $1 returning *`, [e.id, pfPaymentId]);
  return { ok: true, note: 'activated', enrolment: upd };
}

// ECT Act s44 cooling-off is 7 days; we also allow refunds until the end of week 1, whichever is later.
export function refundDeadline(enrolment, cohort) {
  const paid = enrolment.paid_at ? new Date(enrolment.paid_at).getTime() : Date.now();
  const sevenDays = paid + 7 * 86400000;
  const endWeek1 = weekRange(cohort, 1).end.getTime() + 86400000 - 1000; // Sunday 23:59:59 SAST
  return new Date(Math.max(sevenDays, endWeek1));
}

export async function modulesFor(cohortId) {
  return q('select * from modules where cohort_id = $1 order by week', [cohortId]);
}
