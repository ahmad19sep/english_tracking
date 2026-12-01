import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildCoachReport } from "@/lib/domain/coach-report";
import { addDays, dayNumber, weekStart, type LocalDate } from "@/lib/domain/dates";
import { compareSubScores } from "@/lib/domain/progress";
import { isActive } from "@/lib/domain/streak";
import type { Database } from "@/lib/supabase/database.types";
import type { Profile } from "./auth";
import type { Progress } from "./progress";

/** The coach report, built from stored numbers only. */
export async function coachReportText(supabase: SupabaseClient<Database>, userId: string, profile: Profile, today: LocalDate, p: Progress) {
  const ws = weekStart(today);
  const week = p.summaries.filter((d) => d.local_date >= ws && d.local_date <= today);
  const counts = new Map<string, { count: number; examples: Array<{ wrong: string; right: string }> }>();
  for (const e of p.mistakeEvents.filter((x) => x.local_date >= addDays(today, -29))) {
    const c = counts.get(e.category) ?? { count: 0, examples: [] };
    c.count++;
    if (e.example && c.examples.length < 2 && !c.examples.some((x) => x.wrong === e.example!.wrong)) c.examples.push(e.example);
    counts.set(e.category, c);
  }
  const { data: writings } = await supabase
    .from("submissions")
    .select("local_date, text, task_id, tasks(title, score)")
    .eq("user_id", userId)
    .in("kind", ["writing"])
    .order("created_at", { ascending: false })
    .limit(2);
  const sub = (track: string, keys: string[]) => compareSubScores(p.checks.filter((c) => c.track === track), keys, today).rows;

  return buildCoachReport({
    name: profile.display_name,
    date: today,
    dayNumber: dayNumber(p.startDate, today),
    level: p.evidence?.level ?? null,
    levelScore: p.evidence?.score ?? null,
    ieltsTarget: Number(profile.ielts_target),
    module: profile.ielts_module === "academic" ? "Academic" : "General Training",
    examDate: profile.exam_date,
    journeyHours: p.hours,
    journeyTarget: profile.journey_hours_target,
    pace: p.hoursPerWeek,
    stages: { writing: p.currentStage.writing.stage, speaking: p.currentStage.speaking.stage },
    tracks: (["writing", "speaking", "client"] as const).map((t) => ({
      track: t === "client" ? "Client English" : t[0].toUpperCase() + t.slice(1),
      rolling: p.rolling[t],
      previous: p.rollingPrev[t],
      checks: p.checks.filter((c) => c.track === t).length,
    })),
    subScores: [
      ...sub("writing", ["task", "coherence", "vocabulary", "grammar"]).map((r) => ({ ...r, key: `Writing ${r.key}` })),
      ...sub("speaking", ["fluency", "vocabulary", "grammar"]).map((r) => ({ ...r, key: `Speaking ${r.key}` })),
    ],
    topMistakes: [...counts.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 3)
      .map(([category, v]) => ({ category, count: v.count, examples: v.examples })),
    week: {
      activeDays: week.filter((d) => isActive(d)).length,
      plannedDays: week.filter((d) => !d.is_rest_day).length,
      minutes: week.reduce((s, d) => s + d.minutes_done, 0),
      plannedMinutes: week.reduce((s, d) => s + d.planned_minutes, 0),
    },
    lastWritings: (writings ?? []).map((w) => {
      const t = w.tasks as unknown as { title: string; score: number | null } | null;
      return { date: w.local_date, title: t?.title ?? "Writing", score: t?.score == null ? null : Number(t.score), text: w.text };
    }),
  });
}
