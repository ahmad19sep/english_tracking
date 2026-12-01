import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { HistoryItem } from "@/components/task/check-history";

type DB = SupabaseClient<Database>;

/** All checks of a task, newest first, with their submission text and the mistakes they found. */
export async function getTaskHistory(supabase: DB, taskId: string): Promise<HistoryItem[]> {
  const { data: checks } = await supabase
    .from("checks")
    .select("id, created_at, is_first, overall, criteria, ielts_band, focus_next, notes, raw_reply, provider, submission_id")
    .eq("task_id", taskId)
    .order("created_at", { ascending: false });
  if (!checks?.length) return [];
  const subIds = checks.map((c) => c.submission_id);
  const checkIds = checks.map((c) => c.id);
  const [{ data: subs }, { data: events }] = await Promise.all([
    supabase.from("submissions").select("id, text, word_count, wpm, duration_seconds").in("id", subIds),
    supabase.from("mistake_events").select("check_id, mistakes(category, wrong, right, why)").in("check_id", checkIds),
  ]);
  const subById = new Map((subs ?? []).map((s) => [s.id, s]));
  return checks.map((c) => ({
    id: c.id,
    created_at: c.created_at,
    is_first: c.is_first,
    overall: Number(c.overall),
    criteria: (c.criteria ?? {}) as Record<string, number>,
    ielts_band: c.ielts_band == null ? null : Number(c.ielts_band),
    focus_next: c.focus_next,
    notes: c.notes,
    raw_reply: c.raw_reply,
    provider: c.provider,
    submission: (() => {
      const s = subById.get(c.submission_id);
      return s ? { text: s.text, word_count: s.word_count, wpm: s.wpm == null ? null : Number(s.wpm), duration_seconds: s.duration_seconds } : null;
    })(),
    mistakes: (events ?? [])
      .filter((e) => e.check_id === c.id && e.mistakes)
      .map((e) => e.mistakes as unknown as { category: string; wrong: string; right: string; why: string }),
  }));
}
