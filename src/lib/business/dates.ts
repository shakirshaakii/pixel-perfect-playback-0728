/**
 * Calendar days are date-only strings ("2026-12-20"). All maths runs in UTC on those
 * strings, so a date never shifts with the viewer's timezone. Only "today" depends on
 * a timezone: the studio's, read from the Studio Profile.
 */
export type Day = string;

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDay(value: unknown): value is Day {
  if (typeof value !== "string") return false;
  const m = DAY_RE.exec(value);
  if (!m) return false;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return toDay(date) === value;
}

function toDay(date: Date): Day {
  return date.toISOString().slice(0, 10);
}

function fromDay(day: Day): Date {
  const m = DAY_RE.exec(day);
  if (!m) return new Date(Number.NaN);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

/** Today's date in the given IANA timezone. */
export function todayIn(timeZone: string, now: number): Day {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return toDay(new Date(now));
  }
}

export function addDays(day: Day, amount: number): Day {
  const date = fromDay(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return toDay(date);
}

export function addMonths(day: Day, amount: number): Day {
  const date = fromDay(day);
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(date.getUTCDate(), last));
  return toDay(target);
}

/** Monday = 0 … Sunday = 6. */
export function weekdayIndex(day: Day): number {
  return (fromDay(day).getUTCDay() + 6) % 7;
}

export function monthOf(day: Day): string {
  return day.slice(0, 7);
}

export function startOfWeek(day: Day): Day {
  return addDays(day, -weekdayIndex(day));
}

export function weekDays(day: Day): Day[] {
  const start = startOfWeek(day);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Every day of the month that contains `day`. */
export function daysInMonth(day: Day): Day[] {
  const first = `${monthOf(day)}-01`;
  const out: Day[] = [];
  for (let d = first; monthOf(d) === monthOf(day); d = addDays(d, 1)) out.push(d);
  return out;
}

/** Six Monday-first weeks covering the month (42 days). */
export function monthGrid(day: Day): Day[] {
  const start = startOfWeek(`${monthOf(day)}-01`);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** Formats a date-only value without timezone drift. */
export function formatDay(day: Day, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(fromDay(day));
}

export function formatTime(time: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return time;
  const h = Number(m[1]);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m[2] === "00" ? `${hour} ${suffix}` : `${hour}:${m[2]} ${suffix}`;
}
