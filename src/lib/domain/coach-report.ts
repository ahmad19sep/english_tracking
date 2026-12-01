import { APP_NAME } from "@/config/app";

/** Plain-text summary the learner pastes into ChatGPT or Claude to discuss progress. No AI in the app. */
export type CoachReportData = {
  name: string;
  date: string;
  dayNumber: number;
  level: string | null;
  levelScore: number | null;
  ieltsTarget: number;
  module: string;
  examDate: string | null;
  journeyHours: number;
  journeyTarget: number;
  pace: number;
  stages: { writing: number; speaking: number };
  tracks: Array<{ track: string; rolling: number | null; previous: number | null; checks: number }>;
  subScores: Array<{ key: string; current: number | null; previous: number | null }>;
  topMistakes: Array<{ category: string; count: number; examples: Array<{ wrong: string; right: string }> }>;
  week: { activeDays: number; plannedDays: number; minutes: number; plannedMinutes: number };
  lastWritings: Array<{ date: string; title: string; score: number | null; text: string }>;
};

const f = (n: number | null) => (n == null ? "no data" : (Math.round(n * 10) / 10).toFixed(1));

export function buildCoachReport(d: CoachReportData): string {
  const trend = (cur: number | null, prev: number | null) =>
    cur == null || prev == null ? "" : ` (${cur - prev >= 0 ? "+" : ""}${(cur - prev).toFixed(1)} vs. before)`;
  const lines = [
    `MY ENGLISH PROGRESS REPORT (from ${APP_NAME}, ${d.date})`,
    "",
    "ABOUT ME",
    `- Name: ${d.name || "learner"}. Day ${d.dayNumber} of my plan.`,
    `- Evidence level: ${d.level ?? "not enough data yet"}${d.levelScore != null ? ` (score ${f(d.levelScore)} on a fixed 0-10 scale where 9-10 = C2, 7-7.9 = C1, 5-5.9 = B2)` : ""}.`,
    `- Goal: C2 and IELTS ${d.module} band ${d.ieltsTarget.toFixed(1)}${d.examDate ? `, exam on ${d.examDate}` : ""}.`,
    `- Stages: Writing ${d.stages.writing}/4, Speaking ${d.stages.speaking}/4.`,
    `- Study time: ${d.journeyHours} of ${d.journeyTarget} hours. Pace: ${f(d.pace)} hours a week (last 14 days).`,
    "",
    "SCORES (rolling average of my last 10 first checks, 0-10)",
    ...d.tracks.map((t) => `- ${t.track}: ${f(t.rolling)}${trend(t.rolling, t.previous)}, ${t.checks} checks in total`),
    "",
    "WRITING AND SPEAKING SUB-SCORES (last 30 days vs. the 30 before)",
    ...d.subScores.map((s) => `- ${s.key}: ${f(s.current)} (before: ${f(s.previous)})`),
    "",
    "MY TOP MISTAKES (last 30 days)",
    ...(d.topMistakes.length
      ? d.topMistakes.flatMap((m) => [
          `- ${m.category.replaceAll("_", " ")}: ${m.count} times`,
          ...m.examples.map((e) => `    wrote "${e.wrong}" → should be "${e.right}"`),
        ])
      : ["- none recorded yet"]),
    "",
    "THIS WEEK",
    `- Active days: ${d.week.activeDays} of ${d.week.plannedDays}. Minutes: ${d.week.minutes} of ${d.week.plannedMinutes} planned.`,
    "",
    "MY LAST TWO WRITING TEXTS",
    ...(d.lastWritings.length
      ? d.lastWritings.flatMap((w) => [`--- ${w.date}: ${w.title} (score ${f(w.score)}) ---`, w.text.trim(), ""])
      : ["- none yet", ""]),
    "Act as my English coach. Tell me the 3 things to change next week, and give me 5 practice sentences that target my top mistake.",
  ];
  return lines.join("\n");
}
