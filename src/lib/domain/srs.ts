import { addDays, type LocalDate } from "./dates";

/**
 * SM-2 style scheduler with four ratings (Again, Hard, Good, Easy).
 * Intervals are whole days; due dates are local calendar dates, so a missed day
 * simply leaves cards overdue (due_date <= today) until they are reviewed.
 */
export type Rating = "again" | "hard" | "good" | "easy";
export type CardState = "new" | "learning" | "review" | "mature";

export type SrsState = {
  state: CardState;
  ease: number;
  interval_days: number;
  due_date: LocalDate | null;
  reps: number;
  lapses: number;
  last_reviewed: LocalDate | null;
};

export const MIN_EASE = 1.3;
export const MATURE_DAYS = 21;
export const MAX_INTERVAL = 365;

export function newSrsState(): SrsState {
  return { state: "new", ease: 2.5, interval_days: 0, due_date: null, reps: 0, lapses: 0, last_reviewed: null };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function schedule(prev: SrsState, rating: Rating, today: LocalDate): SrsState {
  let { ease, interval_days: interval, reps, lapses } = prev;
  const wasReview = prev.state === "review" || prev.state === "mature";

  if (rating === "again") {
    if (wasReview) {
      lapses += 1;
      ease = Math.max(MIN_EASE, ease - 0.2);
    }
    // Seen again in the same session; due today so it stays in today's count until passed.
    return {
      state: "learning",
      ease: round2(ease),
      interval_days: 0,
      due_date: today,
      reps: 0,
      lapses,
      last_reviewed: today,
    };
  }

  if (!wasReview) {
    // Learning steps: first success 1 day, second success 3 days (hard stays at 1).
    if (rating === "hard") interval = 1;
    else if (rating === "good") interval = reps === 0 ? 1 : 3;
    else interval = reps === 0 ? 4 : 6; // easy
    if (rating === "easy") ease += 0.15;
  } else {
    // Overdue reviews that were still remembered earn credit for the extra days.
    const daysLate = prev.due_date ? Math.max(0, diff(prev.due_date, today)) : 0;
    const base = Math.max(1, interval);
    if (rating === "hard") {
      interval = Math.max(base + 1, Math.round(base * 1.2));
      ease -= 0.15;
    } else if (rating === "good") {
      interval = Math.max(base + 1, Math.round((base + daysLate / 2) * ease));
    } else {
      interval = Math.max(base + 2, Math.round((base + daysLate) * ease * 1.3));
      ease += 0.15;
    }
  }

  ease = Math.max(MIN_EASE, ease);
  interval = Math.min(MAX_INTERVAL, interval);
  reps += 1;
  const state: CardState = interval >= MATURE_DAYS ? "mature" : reps >= 2 || wasReview ? "review" : "learning";
  return {
    state,
    ease: round2(ease),
    interval_days: interval,
    due_date: addDays(today, interval),
    reps,
    lapses,
    last_reviewed: today,
  };
}

function diff(a: LocalDate, b: LocalDate) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Cards due today: introduced cards whose due date is today or earlier (overdue after a missed day). */
export function isDue(s: Pick<SrsState, "due_date" | "state">, today: LocalDate): boolean {
  return s.state !== "new" && s.due_date != null && s.due_date <= today;
}

/** A mistake is fixed after 3 correct reviews in a row and 14 days without reappearing. */
export function isMistakeFixed(m: { correct_streak: number; last_seen: LocalDate }, today: LocalDate): boolean {
  return m.correct_streak >= 3 && diff(m.last_seen, today) >= 14;
}
