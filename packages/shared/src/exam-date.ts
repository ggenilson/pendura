/** DL 112/2026: the practical exam can be requested at least 90 days after the IMT notification. */
export const DAYS_BEFORE_EXAM = 90;

const DAY_MS = 86_400_000;

/** Parses a calendar date ("2026-07-05") as a UTC day, so time zones never shift it. */
const toUtcDay = (isoDate: string): number => {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) throw new Error(`Invalid date: ${isoDate}`);
  return Date.UTC(year, month - 1, day);
};

const formatUtcDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/** The earliest exam date as "YYYY-MM-DD". */
export const minExamDate = (imtNotifiedAt: string): string =>
  formatUtcDay(toUtcDay(imtNotifiedAt) + DAYS_BEFORE_EXAM * DAY_MS);

/** Today as a calendar date in the device's time zone. */
export const localToday = (now: Date = new Date()): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Whole days from `today` until `date` (negative once it has passed). */
export const daysBetween = (today: string, date: string): number =>
  Math.round((toUtcDay(date) - toUtcDay(today)) / DAY_MS);

/** Days left until the exam can be requested; 0 means "now". Null without a notification date. */
export const daysUntilExam = (imtNotifiedAt: string | null, today: string = localToday()): number | null => {
  if (!imtNotifiedAt) return null;
  return Math.max(0, daysBetween(today, minExamDate(imtNotifiedAt)));
};
