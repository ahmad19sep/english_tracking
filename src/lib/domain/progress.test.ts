import { describe, expect, it } from "vitest";
import { buildCoachReport } from "./coach-report";
import { EMPTY_INSIGHT_CONTEXT, INSIGHT_RULES, pickInsight } from "./insights";
import { compareSubScores, heatmap, journeyHours, pace, projectedFinish, rollingSeries, weeklyMinutesByTrack } from "./progress";

describe("progress measures", () => {
  it("journey hours, pace and projected finish", () => {
    expect(journeyHours(9000)).toBe(150);
    const m = new Map<string, number>();
    for (let i = 0; i < 14; i++) m.set(`2026-12-${String(i + 1).padStart(2, "0")}`, 90);
    m.set("2026-11-30", 600); // outside the 14 days → ignored
    expect(pace(m, "2026-12-14")).toBe(10.5); // 1260 min / 60 / 2
    expect(projectedFinish(150, 600, 10.5, "2026-12-14")).toEqual({ weeks: 42.9, date: "2027-10-10", remaining: 450 });
    expect(projectedFinish(10, 600, 0, "2026-12-14")).toBeNull();
    expect(projectedFinish(700, 600, 5, "2026-12-14")?.weeks).toBe(0);
  });
  it("rolling series uses the last 10 points", () => {
    const pts = Array.from({ length: 12 }, (_, i) => ({ date: "2026-12-01", overall: i < 2 ? 0 : 6, criteria: {} }));
    const s = rollingSeries(pts);
    expect(s[0].rolling).toBe(0);
    expect(s[11].rolling).toBe(6);
  });
  it("sub-scores compare the last 30 days to the 30 before and flag the weakest", () => {
    const pts = [
      { date: "2026-12-10", overall: 6, criteria: { task: 7, grammar: 5 } },
      { date: "2026-12-01", overall: 6, criteria: { task: 6, grammar: 6 } },
      { date: "2026-10-20", overall: 5, criteria: { task: 5, grammar: 4 } },
    ];
    const r = compareSubScores(pts, ["task", "grammar"], "2026-12-14");
    expect(r.rows).toEqual([
      { key: "task", current: 6.5, previous: 5 },
      { key: "grammar", current: 5.5, previous: 4 },
    ]);
    expect(r.weakest).toBe("grammar");
  });
  it("weekly minutes by track and heatmap levels", () => {
    const w = weeklyMinutesByTrack(
      [
        { local_date: "2026-12-14", track: "writing", minutes: 25 },
        { local_date: "2026-12-15", track: "writing", minutes: 20 },
        { local_date: "2026-12-08", track: "speaking", minutes: 15 },
      ],
      "2026-12-16",
      2,
    );
    expect(w).toEqual([
      { week: "2026-12-07", speaking: 15 },
      { week: "2026-12-14", writing: 45 },
    ]);
    const h = heatmap(new Map([["2026-12-01", 90], ["2026-12-02", 20]]), "2026-12-01", "2026-12-03", 90);
    expect(h.map((x) => x.level)).toEqual([4, 1, 0]);
  });
});

describe("insights", () => {
  it("has at least 15 rules with unique ids", () => {
    expect(INSIGHT_RULES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(INSIGHT_RULES.map((r) => r.id)).size).toBe(INSIGHT_RULES.length);
  });
  it("returns nothing when there is nothing to say", () => {
    expect(pickInsight(EMPTY_INSIGHT_CONTEXT)).toBeNull();
  });
  it("uses the brief's example wording", () => {
    expect(pickInsight({ ...EMPTY_INSIGHT_CONTEXT, writingCriteria: { grammar: 5, vocabulary: 6.5 }, grammarUnitTitle: "articles" })?.message).toBe(
      "Your grammar score is 1.5 below your vocabulary score. This week's unit: articles.",
    );
    expect(pickInsight({ ...EMPTY_INSIGHT_CONTEXT, skippedThisWeek: { speaking: 3 } })?.message).toBe("You skipped Speaking 3 times this week.");
    expect(pickInsight({ ...EMPTY_INSIGHT_CONTEXT, dueCards: 12 })?.message).toBe("12 deck items are due. 5 minutes clears them.");
  });
  it("follows priority order", () => {
    const c = { ...EMPTY_INSIGHT_CONTEXT, dueCards: 40, missedYesterday: true };
    expect(pickInsight(c)?.id).toBe("missed-yesterday");
  });
  it("every rule can fire", () => {
    const ctx = {
      ...EMPTY_INSIGHT_CONTEXT,
      examInDays: 10,
      moveUpReady: ["writing" as const],
      missedYesterday: true,
      writingCriteria: { grammar: 5, vocabulary: 6.5 },
      skippedThisWeek: { speaking: 2, writing: 2 },
      dueCards: 12,
      topCategoryLast7: { category: "articles", count: 4 },
      rollingChange: { track: "writing" as const, from: 7, to: 6 },
      recentWpm: [90, 95, 100],
      hoursPerWeek: 2,
      plannedHoursPerWeek: 9,
      reviewsLast7: 30,
      reviewAccuracy7: 0.5,
      deckSize: 50,
      usedInWildLast14: 0,
      rewriteGain: 1.5,
      writingStage: 3,
      daysSinceMock: null,
      fixedThisMonth: 6,
      streak: 14,
    };
    for (const r of INSIGHT_RULES) {
      expect(r.when(ctx), r.id).toBe(true);
      expect(r.say(ctx).length, r.id).toBeGreaterThan(10);
    }
  });
});

describe("coach report", () => {
  it("builds from numbers and ends with the coaching request", () => {
    const text = buildCoachReport({
      name: "Ahmad",
      date: "2026-12-14",
      dayNumber: 14,
      level: "B2+",
      levelScore: 6.2,
      ieltsTarget: 8.5,
      module: "Academic",
      examDate: null,
      journeyHours: 19.5,
      journeyTarget: 600,
      pace: 9.8,
      stages: { writing: 1, speaking: 1 },
      tracks: [{ track: "Writing", rolling: 6.3, previous: 6, checks: 11 }],
      subScores: [{ key: "grammar", current: 5.5, previous: 5 }],
      topMistakes: [{ category: "articles", count: 7, examples: [{ wrong: "in hospital", right: "in the hospital" }] }],
      week: { activeDays: 5, plannedDays: 6, minutes: 410, plannedMinutes: 550 },
      lastWritings: [{ date: "2026-12-12", title: "Remote work", score: 6.5, text: "Text." }],
    });
    expect(text).toContain("Day 14");
    expect(text).toContain("Writing: 6.3 (+0.3 vs. before)");
    expect(text).toContain('wrote "in hospital" → should be "in the hospital"');
    expect(text).toContain("Active days: 5 of 6");
    expect(text.trim().endsWith("give me 5 practice sentences that target my top mistake.")).toBe(true);
  });
});
