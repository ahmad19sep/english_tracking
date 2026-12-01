import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { StageNum } from "@/lib/domain/stages";

type DB = SupabaseClient<Database>;
export type StageRow = { track: "writing" | "speaking"; stage: StageNum; since_date: string; reason: string; created_at: string };

/** Full stage history, oldest first. */
export async function getStageHistory(supabase: DB, userId: string): Promise<StageRow[]> {
  const { data } = await supabase
    .from("track_stages")
    .select("track, stage, since_date, reason, created_at")
    .eq("user_id", userId)
    .order("since_date")
    .order("created_at");
  return (data ?? []) as StageRow[];
}

/** Current stage per output track: the latest row wins. Defaults to stage 1. */
export async function getCurrentStages(supabase: DB, userId: string) {
  const rows = await getStageHistory(supabase, userId);
  const cur = { writing: { stage: 1 as StageNum, since: "" }, speaking: { stage: 1 as StageNum, since: "" } };
  for (const r of rows) cur[r.track] = { stage: r.stage, since: r.since_date };
  return cur;
}
