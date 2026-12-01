import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { pickInsight } from "@/lib/domain/insights";
import type { Database } from "@/lib/supabase/database.types";
import type { Profile } from "./auth";
import { grammarUnitForWeek } from "./plan";
import { insightContext, loadProgress } from "./progress";

/** At most one insight a day, chosen by rule from stored rows. */
export async function getInsight(supabase: SupabaseClient<Database>, userId: string, profile: Profile, today: string): Promise<string | null> {
  const p = await loadProgress(supabase, userId, profile, today);
  if (p.summaries.length < 2) return null; // nothing honest to say on day 1
  const unit = await grammarUnitForWeek(supabase, userId, p.startDate, today);
  const ctx = await insightContext(supabase, userId, profile, today, p, unit.id);
  return pickInsight(ctx)?.message ?? null;
}
