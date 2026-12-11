// Cohort calendar. South Africa is UTC+2 all year (no daylight saving), so SAST maths is fixed.
const DAY = 86400000;
const SAST = 2 * 3600000;
export const UNLOCK_HOUR = 6; // modules open at 06:00 SAST on Monday

// 'YYYY-MM-DD' (or Date) -> UTC ms of 00:00 SAST that day
function sastMidnight(d) {
  const s = typeof d === 'string' ? d : d.toISOString().slice(0, 10);
  const [y, m, day] = s.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, day) - SAST;
}

export function startsOnStr(cohort) {
  const v = cohort.starts_on;
  if (typeof v === 'string') return v.slice(0, 10);
  // Date from the driver: midnight UTC or local midnight of that calendar date
  const d = new Date(v.getTime() - v.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

// When week n opens. Week 0 (welcome) is open from enrolment.
export function weekUnlockAt(cohort, n, override) {
  if (override) return new Date(override);
  if (n <= 0) return new Date(0);
  return new Date(sastMidnight(startsOnStr(cohort)) + (n - 1) * 7 * DAY + UNLOCK_HOUR * 3600000);
}

export function weekRange(cohort, n) {
  const start = sastMidnight(startsOnStr(cohort)) + (n - 1) * 7 * DAY;
  return { start: new Date(start), end: new Date(start + 6 * DAY) };
}

export function cohortEnd(cohort) {
  return weekRange(cohort, cohort.weeks).end;
}

// Current week number: 0 before start, 1..weeks during, weeks+1 after.
export function currentWeek(cohort, now = new Date()) {
  const start = sastMidnight(startsOnStr(cohort));
  if (now.getTime() < start) return 0;
  const n = Math.floor((now.getTime() - start) / (7 * DAY)) + 1;
  return n > cohort.weeks ? cohort.weeks + 1 : n;
}

export function isUnlocked(cohort, module, now = new Date()) {
  return weekUnlockAt(cohort, module.week, module.unlock_at) <= now;
}

// en-GB gives "Mon 1 February 2027" (no leading zeros); times are always SAST.
const fmt = (opts) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Johannesburg', ...opts });
export const fmtDate = (d) => fmt({ day: 'numeric', month: 'short' }).format(new Date(d));
export const fmtDateLong = (d) => fmt({ weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d)).replace(',', '');
export const fmtDateTime = (d) => fmt({ weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(d)).replace(',', '');

export function rangeLabel(cohort, n) {
  const { start, end } = weekRange(cohort, n);
  return `${fmtDate(start)} to ${fmtDate(end)}`;
}

export const rand = (cents) => 'R' + Math.round(cents / 100).toLocaleString('en-US');
