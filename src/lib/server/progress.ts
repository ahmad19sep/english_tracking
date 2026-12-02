import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, diffDays, monthStart, weekStart, type LocalDate } from "@/lib/domain/dates";
import { pace, journeyHours, projectedFinish, type CheckPoint } from "@/lib/domain/progress";
import { evidenceLevel, mean } from "@/lib/domain/scale";
import { moveUpCheck, type StageNum } from "@/lib/domain/stages";
import { activeDaysBetween, currentStreak, longestStreak, type DaySummary } from "@/lib/domain/streak";
import type { InsightContext } from "@/lib/domain/insights";
import type { Database } from "@/lib/supabase/database.types";
import type { Profile } from "./auth";
import { getStageHistory } from "./stages";

type DB = SupabaseClient<Database>;

export type FirstCheck = CheckPoint & { track: string; stage: number | null; created_at: string; task_id: string; ielts_band: number | null };

/** Supabase returns at most 1000 rows per request: page through. */
async function all<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await q(from, from + 999);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export const getDaySummaries = cache(async (supabase: DB, userId: string): Promise<DaySummary[]> => {
  const days = await all((a, b) => supabase.from("v_day_summary").select("*").eq("user_id", userId).order("local_date").range(a, b));
  return days as unknown as DaySummary[];
});

export async function loadLearningHistory(supabase: DB, userId: string, profile: Profile, today: LocalDate) {
  const startDate = profile.start_date ?? today;
  const [checksRaw, summaries, minutesRows, stageHistory, introduced, reviews, mistakeEvents, mistakes, speechRows, mocks] = await Promise.all([
    all((a, b) =>
      supabase
        .from("checks")
        .select("track, local_date, overall, criteria, stage, created_at, task_id, ielts_band")
        .eq("user_id", userId)
        .eq("is_first", true)
        .order("created_at")
        .range(a, b),
    ),
    getDaySummaries(supabase, userId),
    all((a, b) => supabase.from("v_minutes_by_day_track").select("local_date, track, minutes").eq("user_id", userId).range(a, b)),
    getStageHistory(supabase, userId),
    all((a, b) => supabase.from("vocab_cards").select("introduced_date, used_count, last_used_date").eq("user_id", userId).not("introduced_date", "is", null).range(a, b)),
    all((a, b) =>
      supabase.from("review_log").select("kind, correct, local_date").eq("user_id", userId).gte("local_date", addDays(today, -90)).range(a, b),
    ),
    all((a, b) =>
      supabase
        .from("mistake_events")
        .select("category, local_date, mistakes(wrong, right)")
        .eq("user_id", userId)
        .gte("local_date", addDays(monthStart(today), -62))
        .range(a, b),
    ),
    all((a, b) => supabase.from("mistakes").select("state, last_reviewed, category").eq("user_id", userId).range(a, b)),
    all((a, b) =>
      supabase.from("submissions").select("local_date, wpm, created_at").eq("user_id", userId).eq("kind", "speaking").not("wpm", "is", null).order("created_at").range(a, b),
    ),
    supabase.from("ielts_tests").select("*").eq("user_id", userId).order("local_date").then((r) => r.data ?? []),
  ]);

  const checks: FirstCheck[] = checksRaw.map((c) => ({
    track: c.track,
    date: c.local_date,
    overall: Number(c.overall),
    criteria: (c.criteria ?? {}) as Record<string, number>,
    stage: c.stage,
    created_at: c.created_at,
    task_id: c.task_id,
    ielts_band: c.ielts_band == null ? null : Number(c.ielts_band),
  }));
  const streakOpts = { today, startDate, restWeekday: profile.rest_weekday };

  const minutesByDate = new Map<LocalDate, number>();
  for (const r of minutesRows) minutesByDate.set(r.local_date!, (minutesByDate.get(r.local_date!) ?? 0) + (r.minutes ?? 0));
  const totalMinutes = [...minutesByDate.values()].reduce((a, b) => a + b, 0);
  const hours = journeyHours(totalMinutes);
  const hoursPerWeek = pace(minutesByDate, today);

  const byTrack = (t: string) => checks.filter((c) => c.track === t);
  const rolling = (t: string) => mean(byTrack(t).slice(-10).map((c) => c.overall));
  const rollingPrev = (t: string) => {
    const x = byTrack(t);
    return x.length > 10 ? mean(x.slice(-20, -10).map((c) => c.overall)) : null;
  };
  const evidence = evidenceLevel(rolling("writing"), rolling("speaking"));

  const currentStage = { writing: { stage: 1 as StageNum, since: startDate }, speaking: { stage: 1 as StageNum, since: startDate } };
  for (const s of stageHistory) currentStage[s.track] = { stage: s.stage, since: s.since_date };
  const moveUp = (t: "writing" | "speaking") =>
    moveUpCheck({
      stage: currentStage[t].stage,
      sinceDate: currentStage[t].since,
      today,
      lastFirstCheckScores: byTrack(t).map((c) => c.overall),
      checksInStage: byTrack(t).filter((c) => c.date >= currentStage[t].since && (c.stage == null || c.stage === currentStage[t].stage)).length,
    });

  return {
    today,
    startDate,
    checks,
    summaries,
    minutesRows: minutesRows.map((r) => ({ local_date: r.local_date!, track: r.track!, minutes: r.minutes ?? 0 })),
    minutesByDate,
    streak: { current: currentStreak(summaries, streakOpts), longest: longestStreak(summaries, streakOpts) },
    activeThisMonth: activeDaysBetween(summaries, monthStart(today), today),
    hours,
    hoursPerWeek,
    finish: projectedFinish(hours, profile.journey_hours_target, hoursPerWeek, today),
    rolling: { writing: rolling("writing"), speaking: rolling("speaking"), client: rolling("client") },
    rollingPrev: { writing: rollingPrev("writing"), speaking: rollingPrev("speaking"), client: rollingPrev("client") },
    evidence,
    stageHistory,
    currentStage,
    moveUp: { writing: moveUp("writing"), speaking: moveUp("speaking") },
    introduced: introduced as Array<{ introduced_date: string; used_count: number; last_used_date: string | null }>,
    reviews,
    mistakeEvents: mistakeEvents.map((e) => ({
      category: e.category,
      local_date: e.local_date,
      example: e.mistakes as unknown as { wrong: string; right: string } | null,
    })),
    mistakes,
    speech: speechRows.map((s) => ({ date: s.local_date, wpm: Number(s.wpm) })),
    mocks,
  };
}

export async function loadProgress(supabase: DB, userId: string, profile: Profile, today: LocalDate) {
  const [history, vocabStates] = await Promise.all([
    loadLearningHistory(supabase, userId, profile, today),
    all((a, b) => supabase.from("vocab_state").select("state").eq("user_id", userId).range(a, b)),
  ]);
  const vocabCounts = { new: 0, learning: 0, review: 0, mature: 0 } as Record<string, number>;
  for (const v of vocabStates) vocabCounts[v.state] = (vocabCounts[v.state] ?? 0) + 1;
  return { ...history, vocabCounts };
}

export type Progress = Awaited<ReturnType<typeof loadProgress>>;

/** Everything the insight rules need, computed from stored rows. */
export async function insightContext(supabase: DB, userId: string, profile: Profile, today: LocalDate, p: Awaited<ReturnType<typeof loadLearningHistory>>, grammarUnitTitle: string): Promise<InsightContext> {
  const ws = weekStart(today);
  const [{ data: weekTasks }, { count: due }, { data: rw }] = await Promise.all([
    supabase.from("tasks").select("track, status").eq("user_id", userId).gte("local_date", ws).lt("local_date", today).eq("is_bonus", false),
    supabase.from("vocab_state").select("card_id", { count: "exact", head: true }).eq("user_id", userId).neq("state", "new").lte("due_date", today),
    supabase
      .from("tasks")
      .select("content_id, score")
      .eq("user_id", userId)
      .like("content_id", "rewrite:%")
      .not("score", "is", null)
      .gte("local_date", addDays(today, -7))
      .order("local_date", { ascending: false })
      .limit(1),
  ]);
  const skipped: InsightContext["skippedThisWeek"] = {};
  for (const t of weekTasks ?? []) {
    const k = t.track === "client" ? "speaking" : t.track;
    if ((k === "writing" || k === "speaking" || k === "vocabulary") && t.status !== "done") skipped[k] = (skipped[k] ?? 0) + 1;
  }

  const recentWriting = p.checks.filter((c) => c.track === "writing").slice(-10);
  const crit = (k: string) => mean(recentWriting.map((c) => c.criteria[k]).filter((x): x is number => typeof x === "number"));
  const last7 = addDays(today, -6);
  const cats = new Map<string, number>();
  for (const e of p.mistakeEvents) if (e.local_date >= last7) cats.set(e.category, (cats.get(e.category) ?? 0) + 1);
  const top = [...cats.entries()].sort((a, b) => b[1] - a[1])[0];

  const yesterday = addDays(today, -1);
  const ySum = p.summaries.find((d) => d.local_date === yesterday);
  const yActive = ySum && (ySum.done_tasks >= 3 || (ySum.planned_minutes > 0 && ySum.minutes_done >= ySum.planned_minutes / 2));
  const yRest = ySum ? ySum.is_rest_day : new Date(`${yesterday}T00:00:00Z`).getUTCDay() === profile.rest_weekday;
  const missedYesterday = yesterday >= p.startDate && !yActive && !yRest;

  const reviews7 = p.reviews.filter((r) => r.kind === "vocab" && r.local_date >= last7);

  // Rewrite gain: latest rewrite task's first check vs. its source's first check.
  let rewriteGain: number | null = null;
  if (rw?.[0]) {
    const { data: src } = await supabase.from("tasks").select("score").eq("id", rw[0].content_id!.slice(8)).maybeSingle();
    if (src?.score != null) rewriteGain = Number(rw[0].score) - Number(src.score);
  }

  const drop = (["writing", "speaking"] as const)
    .map((t) => ({ track: t, from: p.rollingPrev[t], to: p.rolling[t] }))
    .find((x) => x.from != null && x.to != null && x.from - x.to >= 0.5);
  const lastMock = p.mocks[p.mocks.length - 1];

  return {
    dueCards: due ?? 0,
    writingCriteria: { task: crit("task") ?? undefined, coherence: crit("coherence") ?? undefined, vocabulary: crit("vocabulary") ?? undefined, grammar: crit("grammar") ?? undefined },
    grammarUnitTitle,
    skippedThisWeek: skipped,
    moveUpReady: (["writing", "speaking"] as const).filter((t) => p.moveUp[t].eligible),
    topCategoryLast7: top ? { category: top[0], count: top[1] } : null,
    recentWpm: [...p.speech].reverse().map((s) => s.wpm),
    missedYesterday,
    streak: p.streak.current,
    examInDays: profile.exam_date ? diffDays(today, profile.exam_date) : null,
    hoursPerWeek: p.hoursPerWeek,
    plannedHoursPerWeek: Math.round(((profile.daily_minutes * 6 + 10) / 60) * 10) / 10,
    deckSize: p.introduced.length,
    usedInWildLast14: p.introduced.filter((c) => c.last_used_date && c.last_used_date >= addDays(today, -13)).length,
    rewriteGain,
    rollingChange: drop ? { track: drop.track, from: drop.from!, to: drop.to! } : null,
    reviewAccuracy7: reviews7.length ? reviews7.filter((r) => r.correct).length / reviews7.length : null,
    reviewsLast7: reviews7.length,
    daysSinceMock: lastMock ? diffDays(lastMock.local_date, today) : null,
    writingStage: p.currentStage.writing.stage,
    fixedThisMonth: p.mistakes.filter((m) => m.state === "fixed" && m.last_reviewed && m.last_reviewed >= monthStart(today)).length,
  };
}
