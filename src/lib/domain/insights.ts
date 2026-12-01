/**
 * Insight rules. Today shows at most one insight a day: the first rule (in priority order)
 * whose condition holds. Deterministic, from stored rows only. Honest, no hype.
 */
export type InsightContext = {
  dueCards: number;
  writingCriteria: Partial<Record<"task" | "coherence" | "vocabulary" | "grammar", number>>; // mean of recent first checks
  grammarUnitTitle: string | null;
  skippedThisWeek: Partial<Record<"writing" | "speaking" | "vocabulary", number>>; // planned on past days this week, not done
  moveUpReady: Array<"writing" | "speaking">;
  topCategoryLast7: { category: string; count: number } | null;
  recentWpm: number[]; // last speaking checks, newest first
  missedYesterday: boolean;
  streak: number;
  examInDays: number | null;
  hoursPerWeek: number;
  plannedHoursPerWeek: number;
  deckSize: number;
  usedInWildLast14: number;
  rewriteGain: number | null; // latest rewrite first-check minus its original's first check
  rollingChange: { track: "writing" | "speaking"; from: number; to: number } | null;
  reviewAccuracy7: number | null; // 0..1
  reviewsLast7: number;
  daysSinceMock: number | null;
  writingStage: number;
  fixedThisMonth: number;
};

export type InsightRule = { id: string; when: (c: InsightContext) => boolean; say: (c: InsightContext) => string };

const fmt = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const cat = (s: string) => s.replaceAll("_", " ");

export const INSIGHT_RULES: InsightRule[] = [
  {
    id: "exam-soon",
    when: (c) => c.examInDays != null && c.examInDays >= 0 && c.examInDays <= 30,
    say: (c) => `Your exam is in ${c.examInDays} days. Do a full timed mock on Saturday and log it.`,
  },
  {
    id: "move-up",
    when: (c) => c.moveUpReady.length > 0,
    say: (c) => `Your ${c.moveUpReady.join(" and ")} scores meet the move-up rule. Open Progress to move up a stage.`,
  },
  {
    id: "missed-yesterday",
    when: (c) => c.missedYesterday,
    say: () => "Yesterday was missed. Do the first two tasks today and the habit holds.",
  },
  {
    id: "grammar-gap",
    when: (c) => c.writingCriteria.grammar != null && c.writingCriteria.vocabulary != null && c.writingCriteria.vocabulary - c.writingCriteria.grammar >= 1,
    say: (c) =>
      `Your grammar score is ${fmt(c.writingCriteria.vocabulary! - c.writingCriteria.grammar!)} below your vocabulary score.${c.grammarUnitTitle ? ` This week's unit: ${c.grammarUnitTitle}.` : ""}`,
  },
  {
    id: "skipped-speaking",
    when: (c) => (c.skippedThisWeek.speaking ?? 0) >= 2,
    say: (c) => `You skipped Speaking ${c.skippedThisWeek.speaking} times this week.`,
  },
  {
    id: "skipped-writing",
    when: (c) => (c.skippedThisWeek.writing ?? 0) >= 2,
    say: (c) => `You skipped Writing ${c.skippedThisWeek.writing} times this week. Writing carries your score.`,
  },
  {
    id: "deck-due",
    when: (c) => c.dueCards >= 10,
    say: (c) => `${c.dueCards} deck items are due. ${Math.max(5, Math.ceil(c.dueCards * 0.4))} minutes clears them.`,
  },
  {
    id: "repeat-mistake",
    when: (c) => !!c.topCategoryLast7 && c.topCategoryLast7.count >= 3,
    say: (c) => `${cat(c.topCategoryLast7!.category)[0].toUpperCase()}${cat(c.topCategoryLast7!.category).slice(1)} came up ${c.topCategoryLast7!.count} times this week. Check for it before every check.`,
  },
  {
    id: "rolling-drop",
    when: (c) => !!c.rollingChange && c.rollingChange.from - c.rollingChange.to >= 0.5,
    say: (c) => `Your ${c.rollingChange!.track} average fell from ${fmt(c.rollingChange!.from)} to ${fmt(c.rollingChange!.to)}. Slow down and fix your top mistake first.`,
  },
  {
    id: "slow-speech",
    when: (c) => c.recentWpm.length >= 3 && c.recentWpm.slice(0, 3).every((w) => w < 110),
    say: (c) => `You speak at about ${Math.round(c.recentWpm.slice(0, 3).reduce((a, b) => a + b, 0) / 3)} words per minute. Aim for 120–150, with shorter pauses.`,
  },
  {
    id: "behind-pace",
    when: (c) => c.plannedHoursPerWeek > 0 && c.hoursPerWeek < c.plannedHoursPerWeek * 0.6,
    say: (c) => `Last 2 weeks: ${fmt(c.hoursPerWeek)} hours a week. Your plan is ${fmt(c.plannedHoursPerWeek)}.`,
  },
  {
    id: "low-recall",
    when: (c) => c.reviewsLast7 >= 20 && c.reviewAccuracy7 != null && c.reviewAccuracy7 < 0.7,
    say: (c) => `You recall ${Math.round(c.reviewAccuracy7! * 100)}% of reviewed phrases. Review daily, and use each one in a sentence.`,
  },
  {
    id: "unused-deck",
    when: (c) => c.deckSize >= 30 && c.usedInWildLast14 === 0,
    say: () => "None of your deck phrases appeared in your texts for 2 weeks. Use the \"Try to use\" phrases in your next piece.",
  },
  {
    id: "rewrite-gain",
    when: (c) => c.rewriteGain != null && c.rewriteGain >= 1,
    say: (c) => `Your last rewrite scored ${fmt(c.rewriteGain!)} higher than the first version. Rewriting works.`,
  },
  {
    id: "no-mock",
    when: (c) => c.writingStage >= 3 && (c.daysSinceMock == null || c.daysSinceMock > 30),
    say: () => "No IELTS mock in 30 days. Try an official practice test and log it.",
  },
  {
    id: "fixed",
    when: (c) => c.fixedThisMonth >= 5,
    say: (c) => `You fixed ${c.fixedThisMonth} mistakes this month. They stayed fixed for 14 days.`,
  },
  {
    id: "streak",
    when: (c) => [7, 14, 21, 30, 50, 100, 150, 200, 365].includes(c.streak),
    say: (c) => `${c.streak} active days in a row.`,
  },
];

export function pickInsight(c: InsightContext): { id: string; message: string } | null {
  for (const r of INSIGHT_RULES) if (r.when(c)) return { id: r.id, message: r.say(c) };
  return null;
}

export const EMPTY_INSIGHT_CONTEXT: InsightContext = {
  dueCards: 0,
  writingCriteria: {},
  grammarUnitTitle: null,
  skippedThisWeek: {},
  moveUpReady: [],
  topCategoryLast7: null,
  recentWpm: [],
  missedYesterday: false,
  streak: 0,
  examInDays: null,
  hoursPerWeek: 0,
  plannedHoursPerWeek: 0,
  deckSize: 0,
  usedInWildLast14: 0,
  rewriteGain: null,
  rollingChange: null,
  reviewAccuracy7: null,
  reviewsLast7: 0,
  daysSinceMock: null,
  writingStage: 1,
  fixedThisMonth: 0,
};
