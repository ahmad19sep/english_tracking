import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/** Latest in-app session per content id (articles and listening pieces). */
export async function librarySessions(supabase: SupabaseClient<Database>, userId: string, kind: "reading" | "listening") {
  const { data } = await supabase
    .from("input_logs")
    .select("source_id, minutes, quiz_correct, quiz_total, local_date, task_id")
    .eq("user_id", userId)
    .eq("kind", kind)
    .not("source_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(1000);
  const out = new Map<string, { minutes: number; quiz_correct: number | null; quiz_total: number | null; local_date: string; task_id: string | null }>();
  for (const r of data ?? []) if (r.source_id && !out.has(r.source_id)) out.set(r.source_id, r);
  return out;
}
