import { addDays, weekday, type LocalDate } from "./dates";

export type DaySummary = {
  local_date: LocalDate;
  day_number?: number;
  is_rest_day: boolean;
  planned_minutes: number;
  planned_tasks: number;
  done_tasks: number;
  done_planned_tasks: number;
  minutes_done: number;
};

/** Active day: 3 or more tasks done, or at least half of the day's planned minutes. */
export function isActive(d: DaySummary | undefined): boolean {
  if (!d) return false;
  if (d.done_tasks >= 3) return true;
  return d.planned_minutes > 0 && d.minutes_done >= d.planned_minutes / 2;
}

/** Perfect day: every planned (non-bonus) task is done. */
export function isPerfect(d: DaySummary | undefined): boolean {
  return !!d && d.planned_tasks > 0 && d.done_planned_tasks >= d.planned_tasks;
}

export type DayState = "active" | "rest" | "missed" | "today-open" | "future" | "before-start";

/**
 * The state of each calendar day. A day with no plan row on the learner's rest weekday is a rest day.
 * Today is "today-open" until it becomes active; it never breaks the streak.
 */
export function dayState(
  d: LocalDate,
  byDate: Map<LocalDate, DaySummary>,
  opts: { today: LocalDate; startDate: LocalDate; restWeekday: number },
): DayState {
  if (d < opts.startDate) return "before-start";
  if (d > opts.today) return "future";
  const row = byDate.get(d);
  if (isActive(row)) return "active";
  const rest = row ? row.is_rest_day : weekday(d) === opts.restWeekday;
  if (rest && d !== opts.startDate) return "rest";
  if (d === opts.today) return "today-open";
  return "missed";
}

/**
 * Current streak: consecutive active days ending today (or yesterday if today is still open).
 * Rest days are skipped: they neither count nor break the streak.
 */
export function currentStreak(
  days: DaySummary[],
  opts: { today: LocalDate; startDate: LocalDate; restWeekday: number },
): number {
  const byDate = new Map(days.map((d) => [d.local_date, d]));
  let streak = 0;
  for (let d = opts.today; d >= opts.startDate; d = addDays(d, -1)) {
    const s = dayState(d, byDate, opts);
    if (s === "active") streak++;
    else if (s === "rest" || s === "today-open") continue;
    else break;
  }
  return streak;
}

export function longestStreak(
  days: DaySummary[],
  opts: { today: LocalDate; startDate: LocalDate; restWeekday: number },
): number {
  const byDate = new Map(days.map((d) => [d.local_date, d]));
  let best = 0;
  let run = 0;
  for (let d = opts.startDate; d <= opts.today; d = addDays(d, 1)) {
    const s = dayState(d, byDate, opts);
    if (s === "active") {
      run++;
      best = Math.max(best, run);
    } else if (s === "rest" || s === "today-open") {
      continue;
    } else {
      run = 0;
    }
  }
  return best;
}

export function activeDaysBetween(days: DaySummary[], from: LocalDate, to: LocalDate): number {
  return days.filter((d) => d.local_date >= from && d.local_date <= to && isActive(d)).length;
}
