import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCENT, GRAMMAR, PLAN_CONTENT, getGrammarUnit } from "@/content";
import type { MistakeCategory } from "@/content/schemas";
import { addDays, dayNumber, weekIndex, weekStart, type LocalDate } from "@/lib/domain/dates";
import { generatePlan, type PlanOutput } from "@/lib/domain/plan";
import { accentUnitForWeek, chooseGrammarUnit } from "@/lib/domain/weekly-units";
import type { Database, Tables } from "@/lib/supabase/database.types";
import type { Profile } from "./auth";
import { lessonPlanInput } from "./lessons";
import { getCurrentStages } from "./stages";

type DB = SupabaseClient<Database>;
export type TaskRow = Tables<"tasks">;
export type PlanRow = Tables<"daily_plans">;

/** The grammar unit of the week that contains `date`. Saved on that week's plans, else chosen by rule. */
export async function grammarUnitForWeek(supabase: DB, userId: string, startDate: LocalDate, date: LocalDate) {
  const ws = weekStart(date);
  const { data: existing } = await supabase
    .from("daily_plans")
    .select("meta")
    .eq("user_id", userId)
    .gte("local_date", ws)
    .lte("local_date", addDays(ws, 6))
    .not("meta->>grammarUnitId", "is", null)
    .limit(1);
  const saved = (existing?.[0]?.meta as { grammarUnitId?: string } | undefined)?.grammarUnitId;
  if (saved && getGrammarUnit(saved)) return getGrammarUnit(saved)!;

  const { data: events } = await supabase
    .from("mistake_events")
    .select("category")
    .eq("user_id", userId)
    .gte("local_date", addDays(ws, -7))
    .lt("local_date", ws);
  const counts: Partial<Record<MistakeCategory, number>> = {};
  for (const e of events ?? []) counts[e.category as MistakeCategory] = (counts[e.category as MistakeCategory] ?? 0) + 1;

  const { data: recent } = await supabase
    .from("daily_plans")
    .select("meta, local_date")
    .eq("user_id", userId)
    .lt("local_date", ws)
    .not("meta->>grammarUnitId", "is", null)
    .order("local_date", { ascending: false })
    .limit(60);
  const recentIds = [
    ...new Set((recent ?? []).map((r) => (r.meta as { grammarUnitId?: string }).grammarUnitId!).filter(Boolean)),
  ];
  return chooseGrammarUnit(GRAMMAR, counts, recentIds, weekIndex(startDate, date));
}

async function loadPlan(supabase: DB, userId: string, date: LocalDate) {
  const { data } = await supabase.from("daily_plans").select("*, tasks(*)")
    .eq("user_id", userId).eq("local_date", date)
    .order("sort_order", { referencedTable: "tasks" }).maybeSingle();
  if (!data) return null;
  const { tasks, ...plan } = data;
  return { plan, tasks };
}

/** Builds the generator input from stored rows. Used for saving today and previewing tomorrow. */
export async function buildPlan(supabase: DB, userId: string, profile: Profile, date: LocalDate): Promise<{ output: PlanOutput; dayNum: number; meta: Record<string, unknown> }> {
  const startDate = profile.start_date ?? date;
  const dayNum = Math.max(1, dayNumber(startDate, date));
  const wIdx = Math.max(0, weekIndex(startDate, date));
  const [
    stages,
    { data: doneRows },
    { count: activeMistakes },
    grammar,
    { data: writings },
    { data: olderRewrites },
    lesson,
  ] = await Promise.all([
    getCurrentStages(supabase, userId),
    supabase
      .from("tasks")
      .select("content_id, local_date")
      .eq("user_id", userId)
      .eq("status", "done")
      .in("track", ["writing", "speaking", "client", "reading", "listening"])
      .not("content_id", "is", null)
      .order("local_date"),
    supabase
      .from("mistakes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("state", "active"),
    grammarUnitForWeek(supabase, userId, startDate, date),
    supabase
      .from("tasks")
      .select("id, title, content_id")
      .eq("user_id", userId)
      .eq("track", "writing")
      .eq("status", "done")
      .lt("local_date", date)
      .order("local_date", { ascending: false })
      .limit(15),
    supabase
      .from("tasks")
      .select("content_id")
      .eq("user_id", userId)
      .like("content_id", "rewrite:%"),
    lessonPlanInput(supabase, userId, date),
  ]);

  // Prompts already completed are "used". Unfinished prompts return to the pool.
  const used = new Set<string>();
  const lastUsed = new Map<string, LocalDate>();
  for (const r of doneRows ?? []) {
    used.add(r.content_id!);
    lastUsed.set(r.content_id!, r.local_date);
  }


  const accent = accentUnitForWeek(ACCENT, wIdx);

  // Thursday rewrite: the latest checked writing that has not been rewritten yet.
  let rewriteSource: { taskId: string; title: string } | null = null;
  const rewrittenIds = new Set(
    (writings ?? []).filter((w) => w.content_id?.startsWith("rewrite:")).map((w) => w.content_id!.slice(8)),
  );
  for (const r of olderRewrites ?? []) rewrittenIds.add(r.content_id!.slice(8));
  const candidate = (writings ?? []).find((w) => !w.content_id?.startsWith("rewrite:") && !rewrittenIds.has(w.id));
  if (candidate) rewriteSource = { taskId: candidate.id, title: candidate.title };

  const output = generatePlan({
    date,
    dayNumber: dayNum,
    weekIndex: wIdx,
    profile: {
      daily_minutes: profile.daily_minutes,
      rest_weekday: profile.rest_weekday,
      accent_enabled: profile.accent_enabled,
      ielts_module: profile.ielts_module as "academic" | "general",
    },
    stages: { writing: stages.writing.stage, speaking: stages.speaking.stage },
    used,
    lastUsed,
    hasMistakesToReview: (activeMistakes ?? 0) > 0,
    grammarUnitId: grammar.id,
    grammarUnitTitle: grammar.title,
    accentUnitId: accent.id,
    accentUnitTitle: accent.title,
    rewriteSource,
    content: PLAN_CONTENT,
    lesson,
  });
  const meta = {
    grammarUnitId: grammar.id,
    accentUnitId: accent.id,
    templateDay: output.templateDay,
    stages: { writing: stages.writing.stage, speaking: stages.speaking.stage },
  };
  return { output, dayNum, meta };
}

/**
 * Returns the plan for `date`, creating and saving it the first time the day is opened.
 * A saved plan never changes.
 */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Waits briefly for a plan that another request is still saving (plan row first, then its tasks). */
async function loadSettled(supabase: DB, userId: string, date: LocalDate) {
  let last: Awaited<ReturnType<typeof loadPlan>> = null;
  for (let i = 0; i < 8; i++) {
    last = await loadPlan(supabase, userId, date);
    if (last && last.tasks.length > 0) return last;
    await sleep(200);
  }
  return last;
}

export async function ensurePlan(supabase: DB, userId: string, profile: Profile, date: LocalDate, attempt = 0): Promise<{ plan: PlanRow; tasks: TaskRow[] }> {
  const existing = await loadPlan(supabase, userId, date);
  if (existing && existing.tasks.length > 0) return existing;
  if (existing) {
    // A plan row without tasks: another tab is saving it right now, or an earlier save failed halfway.
    const settled = await loadSettled(supabase, userId, date);
    if (settled && settled.tasks.length > 0) return settled;
    await supabase.from("daily_plans").delete().eq("id", existing.plan.id);
  }

  const { output, dayNum, meta } = await buildPlan(supabase, userId, profile, date);
  const { data: plan, error } = await supabase
    .from("daily_plans")
    .insert({
      user_id: userId,
      local_date: date,
      day_number: dayNum,
      planned_minutes: output.plannedMinutes,
      is_rest_day: output.isRestDay,
      meta: meta as never,
    })
    .select("*")
    .single();
  if (error || !plan) {
    // Another request created it first (two tabs). Use that one once its tasks are saved.
    const again = await loadSettled(supabase, userId, date);
    if (again && again.tasks.length > 0) return again;
    if (attempt < 2) return ensurePlan(supabase, userId, profile, date, attempt + 1);
    throw new Error(`Could not create today's plan: ${error?.message}`);
  }
  const rows = output.tasks.map((t) => ({
    user_id: userId,
    plan_id: plan.id,
    local_date: date,
    track: t.track,
    task_type: t.task_type,
    content_id: t.content_id,
    title: t.title,
    context: t.context,
    est_minutes: t.est_minutes,
    sort_order: t.sort_order,
    meta: t.meta as never,
  }));
  const { data: tasks, error: taskError } = await supabase.from("tasks").insert(rows).select("*");
  if (taskError) {
    await supabase.from("daily_plans").delete().eq("id", plan.id);
    throw new Error(`Could not save today's tasks: ${taskError.message}`);
  }
  return { plan, tasks: (tasks ?? []).sort((a, b) => a.sort_order - b.sort_order) };
}
