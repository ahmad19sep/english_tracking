import type { GrammarUnit, Tip } from "@/content/schemas";
import { mean } from "./scale";

/** Criterion → grammar unit that trains it (grammar uses the week's top mistake category instead). */
const UNIT_FOR_CRITERION: Record<string, string> = {
  task: "gu-sentence-variety",
  coherence: "gu-linking",
  vocabulary: "gu-collocations",
  fluency: "gu-linking",
  clarity: "gu-sentence-variety",
  tone: "gu-register",
  grammar: "gu-agreement",
};

export type WeekCheck = { track: string; overall: number; criteria: Record<string, number>; task_id: string; title: string };

export function weeklyScores(week: WeekCheck[], prevWeek: WeekCheck[]) {
  return ["writing", "speaking", "client"].map((t) => {
    const cur = mean(week.filter((c) => c.track === t).map((c) => c.overall));
    const prev = mean(prevWeek.filter((c) => c.track === t).map((c) => c.overall));
    return { track: t, average: cur, previous: prev, change: cur != null && prev != null ? Math.round((cur - prev) * 100) / 100 : null, count: week.filter((c) => c.track === t).length };
  });
}

export function bestPiece(week: WeekCheck[]) {
  return week.filter((c) => c.track === "writing" || c.track === "speaking" || c.track === "client").sort((a, b) => b.overall - a.overall)[0] ?? null;
}

export function weakestSubScore(week: WeekCheck[]) {
  const sums = new Map<string, number[]>();
  for (const c of week.filter((x) => x.track === "writing" || x.track === "speaking"))
    for (const [k, v] of Object.entries(c.criteria)) if (typeof v === "number") sums.set(k, [...(sums.get(k) ?? []), v]);
  const rows = [...sums.entries()].map(([k, v]) => ({ key: k, mean: mean(v)! }));
  return rows.sort((a, b) => a.mean - b.mean)[0] ?? null;
}

/** Next week's focus, by rule: weakest sub-score → a tip and a grammar unit; most-skipped track → a nudge. */
export function nextWeekFocus(opts: {
  weakest: { key: string; mean: number } | null;
  topCategory: string | null;
  skipped: Record<string, number>;
  tips: Tip[];
  units: GrammarUnit[];
  weekIndex: number;
}) {
  const { weakest, topCategory, skipped, tips, units, weekIndex } = opts;
  let tip: Tip | null = null;
  if (weakest) {
    const pool = tips.filter((t) => t.trigger.kind === "criterion" && t.trigger.key === weakest.key);
    tip = pool.length ? pool[weekIndex % pool.length] : null;
  }
  if (!tip && topCategory) {
    const pool = tips.filter((t) => t.trigger.kind === "category" && t.trigger.key === topCategory);
    tip = pool.length ? pool[weekIndex % pool.length] : null;
  }
  if (!tip) {
    const pool = tips.filter((t) => t.trigger.kind === "general");
    tip = pool.length ? pool[weekIndex % pool.length] : null;
  }
  let unit: GrammarUnit | null = null;
  if (weakest?.key === "grammar" && topCategory) unit = units.find((u) => u.categories.includes(topCategory as never)) ?? null;
  if (!unit && weakest) unit = units.find((u) => u.id === UNIT_FOR_CRITERION[weakest.key]) ?? null;
  if (!unit && topCategory) unit = units.find((u) => u.categories.includes(topCategory as never)) ?? null;
  const most = Object.entries(skipped).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0];
  const nudge = most ? `You skipped ${most[0]} ${most[1]} ${most[1] === 1 ? "time" : "times"} this week. Do it first next week, before anything else.` : null;
  return { weakest: weakest?.key ?? null, tip: tip?.message ?? null, unitId: unit?.id ?? null, unitTitle: unit?.title ?? null, nudge };
}
