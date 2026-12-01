import { addDays, diffDays, weekStart, type LocalDate } from "./dates";
import { mean } from "./scale";

/** Journey hours: total logged minutes / 60. */
export function journeyHours(totalMinutes: number): number {
  return Math.round((totalMinutes / 60) * 10) / 10;
}

/** Pace: hours per week over the last 14 days (today included). */
export function pace(minutesByDate: Map<LocalDate, number>, today: LocalDate): number {
  let total = 0;
  for (let i = 0; i < 14; i++) total += minutesByDate.get(addDays(today, -i)) ?? 0;
  return Math.round((total / 60 / 2) * 10) / 10;
}

/** Projected finish "at this pace": remaining hours / weekly pace. Null when pace is 0. */
export function projectedFinish(hoursDone: number, targetHours: number, hoursPerWeek: number, today: LocalDate) {
  const remaining = Math.max(0, targetHours - hoursDone);
  if (remaining === 0) return { weeks: 0, date: today, remaining };
  if (hoursPerWeek <= 0) return null;
  const weeks = remaining / hoursPerWeek;
  return { weeks: Math.round(weeks * 10) / 10, date: addDays(today, Math.ceil(weeks * 7)), remaining: Math.round(remaining * 10) / 10 };
}

export type CheckPoint = { date: LocalDate; overall: number; criteria: Record<string, number> };

/** Rolling mean of the last `window` points, for each point in time order. */
export function rollingSeries(points: CheckPoint[], window = 10): Array<CheckPoint & { rolling: number }> {
  return points.map((p, i) => ({ ...p, rolling: Math.round(mean(points.slice(Math.max(0, i - window + 1), i + 1).map((x) => x.overall))! * 100) / 100 }));
}

/** Sub-scores: last 30 days against the 30 before. The weakest current criterion is flagged. */
export function compareSubScores(points: CheckPoint[], keys: string[], today: LocalDate) {
  const from = addDays(today, -29);
  const prevFrom = addDays(today, -59);
  const avg = (rows: CheckPoint[], k: string) => {
    const v = rows.map((r) => r.criteria[k]).filter((x): x is number => typeof x === "number");
    return v.length ? Math.round(mean(v)! * 100) / 100 : null;
  };
  const cur = points.filter((p) => p.date >= from && p.date <= today);
  const prev = points.filter((p) => p.date >= prevFrom && p.date < from);
  const rows = keys.map((k) => ({ key: k, current: avg(cur, k), previous: avg(prev, k) }));
  const withCur = rows.filter((r) => r.current != null);
  const weakest = withCur.length ? withCur.reduce((a, b) => (b.current! < a.current! ? b : a)).key : null;
  return { rows, weakest };
}

/** Minutes per week (Monday start) per track, for the last `weeks` weeks. */
export function weeklyMinutesByTrack(rows: Array<{ local_date: LocalDate; track: string; minutes: number }>, today: LocalDate, weeks = 12) {
  const start = addDays(weekStart(today), -(weeks - 1) * 7);
  const buckets = new Map<LocalDate, Record<string, number>>();
  for (let i = 0; i < weeks; i++) buckets.set(addDays(start, i * 7), {});
  for (const r of rows) {
    if (r.local_date < start) continue;
    const b = buckets.get(weekStart(r.local_date));
    if (b) b[r.track] = (b[r.track] ?? 0) + r.minutes;
  }
  return [...buckets.entries()].map(([week, byTrack]) => ({ week, ...byTrack }));
}

/** Heatmap cells: one per day from `from` to `to`, with an intensity level 0–4 against the daily budget. */
export function heatmap(minutesByDate: Map<LocalDate, number>, from: LocalDate, to: LocalDate, budget: number) {
  const out: Array<{ date: LocalDate; minutes: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const m = minutesByDate.get(d) ?? 0;
    const r = budget > 0 ? m / budget : 0;
    const level = m === 0 ? 0 : r < 0.25 ? 1 : r < 0.5 ? 2 : r < 1 ? 3 : 4;
    out.push({ date: d, minutes: m, level });
  }
  return out;
}

export function weeksBetween(a: LocalDate, b: LocalDate) {
  return Math.floor(diffDays(a, b) / 7);
}
