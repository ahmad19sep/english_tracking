import { describe, expect, it } from "vitest";
import { addDays, dayNumber, diffDays, localDateIn, weekIndex, weekStart, weekday } from "./dates";
import { listeningBand, overallBand, readingBand } from "./ielts";
import { evidenceLevel, normalizeScore, rollingScore, scoreToBand, scoreToLevel } from "./scale";
import { isDue, isMistakeFixed, newSrsState, schedule, type SrsState } from "./srs";
import { moveUpCheck } from "./stages";
import { currentStreak, isActive, longestStreak, type DaySummary } from "./streak";
import { countWords, fillTemplate, findUsedPhrases, wordsPerMinute } from "./text";

describe("score scale", () => {
  it("maps scores to levels at every boundary", () => {
    expect(scoreToLevel(10)).toBe("C2");
    expect(scoreToLevel(9)).toBe("C2");
    expect(scoreToLevel(8.5)).toBe("C1+");
    expect(scoreToLevel(8)).toBe("C1+");
    expect(scoreToLevel(7.5)).toBe("C1");
    expect(scoreToLevel(7)).toBe("C1");
    expect(scoreToLevel(6.5)).toBe("B2+");
    expect(scoreToLevel(6)).toBe("B2+");
    expect(scoreToLevel(5.5)).toBe("B2");
    expect(scoreToLevel(5)).toBe("B2");
    expect(scoreToLevel(4.5)).toBe("B1");
    expect(scoreToLevel(3)).toBe("B1");
    expect(scoreToLevel(2.5)).toBe("A2");
    expect(scoreToLevel(0)).toBe("A2");
    expect(scoreToBand(8)).toBe("8");
    expect(scoreToBand(5.5)).toBe("5.5–6");
  });
  it("normalizes, clamps and rounds to 0.5", () => {
    expect(normalizeScore(6.24)).toBe(6);
    expect(normalizeScore(6.25)).toBe(6.5);
    expect(normalizeScore("7,5")).toBe(7.5);
    expect(normalizeScore(12)).toBe(10);
    expect(normalizeScore(-3)).toBe(0);
    expect(normalizeScore("abc")).toBeNull();
  });
  it("rolling score uses only the last 10", () => {
    expect(rollingScore([1, 1, 1, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5])).toBe(5);
    expect(rollingScore([])).toBeNull();
  });
  it("evidence level averages writing and speaking", () => {
    expect(evidenceLevel(7, 6)).toEqual({ score: 6.5, level: "B2+", band: "6.5" });
    expect(evidenceLevel(null, 8)?.level).toBe("C1+");
    expect(evidenceLevel(null, null)).toBeNull();
  });
});

describe("dates and time zones", () => {
  it("computes the local date in the learner's zone, not UTC", () => {
    const instant = new Date("2026-03-10T20:30:00Z");
    expect(localDateIn("Asia/Karachi", instant)).toBe("2026-03-11"); // UTC+5 → past midnight
    expect(localDateIn("America/New_York", instant)).toBe("2026-03-10");
    expect(localDateIn("UTC", instant)).toBe("2026-03-10");
    expect(localDateIn("Not/AZone", instant)).toBe("2026-03-10");
  });
  it("crosses local midnight correctly (23:59 vs 00:01 in Karachi)", () => {
    expect(localDateIn("Asia/Karachi", new Date("2026-06-01T18:59:00Z"))).toBe("2026-06-01");
    expect(localDateIn("Asia/Karachi", new Date("2026-06-01T19:01:00Z"))).toBe("2026-06-02");
  });
  it("handles DST in New York", () => {
    expect(localDateIn("America/New_York", new Date("2026-03-08T04:30:00Z"))).toBe("2026-03-07");
    expect(localDateIn("America/New_York", new Date("2026-03-08T05:30:00Z"))).toBe("2026-03-08");
  });
  it("does date arithmetic on plain dates", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(diffDays("2026-01-01", "2026-03-01")).toBe(59);
    expect(weekday("2026-12-01")).toBe(2); // Tuesday
    expect(weekStart("2026-12-06")).toBe("2026-11-30"); // Sunday → previous Monday
    expect(weekStart("2026-11-30")).toBe("2026-11-30");
    expect(dayNumber("2026-12-01", "2026-12-01")).toBe(1);
    expect(dayNumber("2026-12-01", "2027-01-06")).toBe(37);
    expect(weekIndex("2026-12-01", "2026-12-06")).toBe(0);
    expect(weekIndex("2026-12-01", "2026-12-07")).toBe(1);
  });
});

function day(local_date: string, p: Partial<DaySummary> = {}): DaySummary {
  return {
    local_date,
    is_rest_day: false,
    planned_minutes: 90,
    planned_tasks: 6,
    done_tasks: 0,
    done_planned_tasks: 0,
    minutes_done: 0,
    ...p,
  };
}
const active = (d: string) => day(d, { done_tasks: 3, done_planned_tasks: 3, minutes_done: 40 });

describe("streak", () => {
  const opts = { startDate: "2026-11-23", restWeekday: 0 }; // Monday start, Sunday rest
  it("active day definition", () => {
    expect(isActive(day("2026-11-23", { done_tasks: 3 }))).toBe(true);
    expect(isActive(day("2026-11-23", { done_tasks: 2, minutes_done: 45 }))).toBe(true);
    expect(isActive(day("2026-11-23", { done_tasks: 2, minutes_done: 44 }))).toBe(false);
    expect(isActive(undefined)).toBe(false);
  });
  it("today not yet done does not break the streak", () => {
    const days = [active("2026-11-23"), active("2026-11-24"), day("2026-11-25")];
    expect(currentStreak(days, { ...opts, today: "2026-11-25" })).toBe(2);
  });
  it("a rest day neither counts nor breaks", () => {
    // Sat 28 active, Sun 29 rest (no plan row), Mon 30 active
    const days = [active("2026-11-27"), active("2026-11-28"), active("2026-11-30")];
    expect(currentStreak(days, { ...opts, today: "2026-11-30" })).toBe(3);
    // A rest-day plan row that has is_rest_day = true behaves the same
    const days2 = [...days, day("2026-11-29", { is_rest_day: true, planned_minutes: 10, planned_tasks: 1 })];
    expect(currentStreak(days2, { ...opts, today: "2026-11-30" })).toBe(3);
  });
  it("a missed day breaks the streak and stays visible", () => {
    const days = [active("2026-11-23"), active("2026-11-24"), active("2026-11-26")];
    expect(currentStreak(days, { ...opts, today: "2026-11-26" })).toBe(1);
    expect(longestStreak(days, { ...opts, today: "2026-11-26" })).toBe(2);
  });
  it("custom rest day (Wednesday)", () => {
    const o = { startDate: "2026-11-23", restWeekday: 3 };
    const days = [active("2026-11-23"), active("2026-11-24"), active("2026-11-26")];
    expect(currentStreak(days, { ...o, today: "2026-11-26" })).toBe(3);
  });
  it("streak across local midnight: today's date comes from the zone", () => {
    const days = [active("2026-11-23"), active("2026-11-24")];
    // 19:30 UTC on the 24th is 00:30 on the 25th in Karachi: today is the 25th and still open.
    const today = localDateIn("Asia/Karachi", new Date("2026-11-24T19:30:00Z"));
    expect(today).toBe("2026-11-25");
    expect(currentStreak(days, { ...opts, today })).toBe(2);
    // In UTC it is still the 24th.
    expect(currentStreak(days, { ...opts, today: localDateIn("UTC", new Date("2026-11-24T19:30:00Z")) })).toBe(2);
  });
});

describe("SM-2 scheduler", () => {
  const t0 = "2026-12-01";
  it("new card: good → 1 day, then 3 days, then grows with ease", () => {
    let s = schedule(newSrsState(), "good", t0);
    expect(s).toMatchObject({ interval_days: 1, due_date: "2026-12-02", reps: 1, state: "learning" });
    s = schedule(s, "good", "2026-12-02");
    expect(s).toMatchObject({ interval_days: 3, due_date: "2026-12-05", state: "review" });
    s = schedule(s, "good", "2026-12-05");
    expect(s.interval_days).toBe(8); // round(3 * 2.5)
    expect(s.due_date).toBe("2026-12-13");
  });
  it("again resets to today and costs ease only on review cards", () => {
    let s = schedule(newSrsState(), "again", t0);
    expect(s).toMatchObject({ state: "learning", due_date: t0, ease: 2.5, lapses: 0 });
    s = schedule(schedule(schedule(newSrsState(), "good", t0), "good", "2026-12-02"), "again", "2026-12-05");
    expect(s).toMatchObject({ state: "learning", lapses: 1, ease: 2.3, interval_days: 0 });
  });
  it("easy and hard adjust ease, with a floor of 1.3", () => {
    let s: SrsState = { ...newSrsState(), state: "review", interval_days: 10, ease: 1.35, reps: 4, due_date: t0 };
    s = schedule(s, "hard", t0);
    expect(s.ease).toBe(1.3);
    expect(s.interval_days).toBe(12);
    const e = schedule({ ...s, due_date: "2026-12-13" }, "easy", "2026-12-13");
    expect(e.ease).toBe(1.45);
  });
  it("becomes mature at 21+ days", () => {
    const s = schedule({ ...newSrsState(), state: "review", interval_days: 10, ease: 2.5, reps: 3, due_date: t0 }, "good", t0);
    expect(s.interval_days).toBe(25);
    expect(s.state).toBe("mature");
  });
  it("due counts are right after a missed day (overdue cards stay due)", () => {
    const cards = [
      { state: "review" as const, due_date: "2026-12-01" },
      { state: "review" as const, due_date: "2026-12-02" },
      { state: "learning" as const, due_date: "2026-12-03" },
      { state: "new" as const, due_date: null },
    ];
    // Learner skipped Dec 2. On Dec 3, all three introduced cards are due.
    expect(cards.filter((c) => isDue(c, "2026-12-03"))).toHaveLength(3);
    expect(cards.filter((c) => isDue(c, "2026-12-01"))).toHaveLength(1);
  });
  it("an overdue card that was remembered gets credit for the extra days", () => {
    const s = schedule({ ...newSrsState(), state: "review", interval_days: 4, ease: 2.5, reps: 3, due_date: "2026-12-01" }, "good", "2026-12-05");
    expect(s.interval_days).toBe(15); // round((4 + 4/2) * 2.5)
  });
  it("mistakes are fixed after 3 correct in a row and 14 days unseen", () => {
    expect(isMistakeFixed({ correct_streak: 3, last_seen: "2026-11-17" }, "2026-12-01")).toBe(true);
    expect(isMistakeFixed({ correct_streak: 3, last_seen: "2026-11-18" }, "2026-12-01")).toBe(false);
    expect(isMistakeFixed({ correct_streak: 2, last_seen: "2026-10-01" }, "2026-12-01")).toBe(false);
  });
});

describe("IELTS bands", () => {
  it("rounds the overall band the IELTS way", () => {
    // Worked examples A, B and C from ielts.org "IELTS scoring in detail" (checked 2026-12-01).
    expect(overallBand([6.5, 6.5, 5, 7])).toBe(6.5); // A: 6.25 → 6.5
    expect(overallBand([6.5, 6.5, 5.5, 6])).toBe(6); // C: 6.125 → 6.0
    expect(overallBand([6.5, 6.5, 6, 7])).toBe(6.5); // 6.5
    expect(overallBand([4, 3.5, 4, 4])).toBe(4); // 3.875 → 4
    expect(overallBand([6.5, 7, 7, 7.5])).toBe(7); // 7.0
    expect(overallBand([7, 7, 7.5, 7.5])).toBe(7.5); // 7.25 → 7.5
    expect(overallBand([7.5, 7.5, 8, 8])).toBe(8); // 7.75 → 8
    expect(overallBand([6, 6, 6, 6.5])).toBe(6); // 6.125 → 6
    expect(overallBand([6.5, 6.5, 6.5, 6])).toBe(6.5); // 6.375 → 6.5
    expect(overallBand([7, 7, 7, 6.5])).toBe(7); // 6.875 → 7
  });
  it("converts raw scores with module-specific reading tables", () => {
    expect(listeningBand(40)).toBe(9);
    expect(listeningBand(30)).toBe(7);
    expect(listeningBand(23)).toBe(6);
    expect(readingBand(30, "academic")).toBe(7);
    expect(readingBand(30, "general")).toBe(6);
    expect(readingBand(34, "general")).toBe(7);
    expect(readingBand(0, "academic")).toBe(0);
  });
});

describe("stage move-up rule", () => {
  const base = { stage: 1 as const, sinceDate: "2026-11-01", today: "2026-11-20", checksInStage: 10 };
  it("eligible only when all three conditions hold", () => {
    expect(moveUpCheck({ ...base, lastFirstCheckScores: Array(10).fill(6.5) }).eligible).toBe(true);
    expect(moveUpCheck({ ...base, lastFirstCheckScores: Array(10).fill(6) }).eligible).toBe(false);
    expect(moveUpCheck({ ...base, checksInStage: 9, lastFirstCheckScores: Array(10).fill(7) }).eligible).toBe(false);
    expect(moveUpCheck({ ...base, today: "2026-11-14", lastFirstCheckScores: Array(10).fill(7) }).eligible).toBe(false);
    expect(moveUpCheck({ ...base, today: "2026-11-15", lastFirstCheckScores: Array(10).fill(7) }).eligible).toBe(true);
  });
  it("uses only the last 10 scores", () => {
    const scores = [...Array(5).fill(3), ...Array(10).fill(7.5)];
    expect(moveUpCheck({ ...base, stage: 2, lastFirstCheckScores: scores }).eligible).toBe(true);
  });
  it("needs 10 scores, and stage 4 never moves", () => {
    expect(moveUpCheck({ ...base, lastFirstCheckScores: Array(9).fill(9) }).eligible).toBe(false);
    expect(moveUpCheck({ ...base, stage: 4, lastFirstCheckScores: Array(10).fill(10) }).eligible).toBe(false);
  });
});

describe("text helpers", () => {
  it("counts words", () => {
    expect(countWords("I've been working here since 2019 — it's well-paid.")).toBe(8);
    expect(countWords("   ")).toBe(0);
  });
  it("computes words per minute", () => {
    expect(wordsPerMinute(260, 120)).toBe(130);
    expect(wordsPerMinute(10, 0)).toBeNull();
  });
  it("fills templates and leaves unknown variables visible", () => {
    expect(fillTemplate("Hi {{name}}, band {{ielts_target}} {{missing}}", { name: "A", ielts_target: 8.5 })).toBe(
      "Hi A, band 8.5 {{missing}}",
    );
  });
  it("finds deck phrases used in the wild, with inflections and placeholders", () => {
    const deck = [
      { id: "1", phrase: "raise a concern" },
      { id: "2", phrase: "come to terms with" },
      { id: "3", phrase: "shed light on" },
      { id: "4", phrase: "keep sb in the loop" },
      { id: "5", phrase: "a steep decline" },
      { id: "6", phrase: "scope creep" },
    ];
    const text =
      "The client raised a concern about cost. We finally came to terms with the delay. This report sheds light on churn. Please keep me in the loop.";
    expect(findUsedPhrases(text, deck).map((d) => d.id)).toEqual(["1", "2", "3", "4"]);
  });
});
