import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

/**
 * Local calendar dates are plain "yyyy-MM-dd" strings everywhere.
 * Arithmetic on them is done in UTC so it never depends on the server's zone.
 */
export type LocalDate = string;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isLocalDate(s: unknown): s is LocalDate {
  return typeof s === "string" && DATE_RE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The learner's calendar date at `now` in time zone `tz`. */
export function localDateIn(tz: string, now: Date = new Date()): LocalDate {
  const zone = isValidTimeZone(tz) ? tz : "UTC";
  return format(new TZDate(now.getTime(), zone), "yyyy-MM-dd");
}

function toUtc(d: LocalDate): Date {
  return new Date(`${d}T00:00:00Z`);
}
function fromUtc(d: Date): LocalDate {
  return d.toISOString().slice(0, 10);
}

export function addDays(d: LocalDate, n: number): LocalDate {
  const x = toUtc(d);
  x.setUTCDate(x.getUTCDate() + n);
  return fromUtc(x);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: LocalDate, b: LocalDate): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(d: LocalDate): number {
  return toUtc(d).getUTCDay();
}

/** Monday of the week that contains d. Weeks run Monday to Sunday. */
export function weekStart(d: LocalDate): LocalDate {
  const wd = weekday(d);
  return addDays(d, wd === 0 ? -6 : 1 - wd);
}

export function monthStart(d: LocalDate): LocalDate {
  return `${d.slice(0, 7)}-01`;
}

export function dateRange(from: LocalDate, to: LocalDate): LocalDate[] {
  const out: LocalDate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Day 1 is the start date. Calendar days, so missed days still count. */
export function dayNumber(startDate: LocalDate, d: LocalDate): number {
  return diffDays(startDate, d) + 1;
}

/** Weeks since the start week (0-based). */
export function weekIndex(startDate: LocalDate, d: LocalDate): number {
  return Math.floor(diffDays(weekStart(startDate), weekStart(d)) / 7);
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export function formatLocalDate(d: LocalDate, pattern = "EEE, MMM d"): string {
  // Build a date at noon UTC and format its UTC parts so the server zone never shifts it.
  const [y, m, day] = d.split("-").map(Number);
  return format(new TZDate(Date.UTC(y, m - 1, day, 12), "UTC"), pattern);
}
