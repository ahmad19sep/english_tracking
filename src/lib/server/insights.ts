import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getGrammarUnit } from "@/content";
import { pickInsight } from "@/lib/domain/insights";
import type { Database } from "@/lib/supabase/database.types";
import type { Profile } from "./auth";
import { grammarUnitForWeek, type PlanRow } from "./plan";
import { getDaySummaries, insightContext, loadLearningHistory } from "./progress";

/** At most one insight a day, chosen by rule from stored rows. */
export async function getInsight(supabase: SupabaseClient<Database>, userId: string, profile: Profile, today: string, plan: PlanRow): Promise<string | null> {
  const summaries = await getDaySummaries(supabase, userId);
  if (summaries.length < 2) return null;

  const unitId = (plan.meta as { grammarUnitId?: string } | null)?.grammarUnitId;
  const savedUnit = unitId ? getGrammarUnit(unitId) : null;
  const [history, unit] = await Promise.all([
    loadLearningHistory(supabase, userId, profile, today),
    savedUnit ?? grammarUnitForWeek(supabase, userId, profile.start_date ?? today, today),
  ]);
  const ctx = await insightContext(supabase, userId, profile, today, history, unit.title);
  return pickInsight(ctx)?.message ?? null;
}
