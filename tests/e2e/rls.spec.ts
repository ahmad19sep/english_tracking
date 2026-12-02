import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

/** Row Level Security: a second user cannot read, change or delete the first user's rows. Runs against local Supabase. */
const URL = process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321";
const KEY = process.env.E2E_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";

const TABLES = [
  "profiles",
  "track_stages",
  "daily_plans",
  "tasks",
  "submissions",
  "checks",
  "mistakes",
  "mistake_events",
  "vocab_cards",
  "vocab_state",
  "review_log",
  "input_logs",
  "grammar_attempts",
  "ielts_tests",
  "weekly_reviews",
  "lesson_logs",
] as const;
const VIEWS = ["v_minutes_by_day_track", "v_day_summary", "v_rolling_scores", "v_mistake_counts_monthly"] as const;

async function user(): Promise<{ sb: SupabaseClient; id: string }> {
  const sb = createClient(URL, KEY, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signUp({ email: `rls+${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`, password: "correct-horse-42" });
  if (error) throw error;
  return { sb, id: data.user!.id };
}

test("a second user cannot read or change the first user's rows", async () => {
  const a = await user();
  const b = await user();

  // A creates one row in every table, through a real check.
  const { data: plan } = await a.sb.from("daily_plans").insert({ user_id: a.id, local_date: "2026-12-01", day_number: 1 }).select().single();
  const { data: task } = await a.sb.from("tasks").insert({ user_id: a.id, plan_id: plan!.id, local_date: "2026-12-01", track: "writing", task_type: "writing", title: "t", context: "focus", est_minutes: 20, minutes_spent: 20 }).select().single();
  const { data: sub } = await a.sb.from("submissions").insert({ user_id: a.id, task_id: task!.id, local_date: "2026-12-01", kind: "writing", text: "private text", word_count: 2 }).select().single();
  const rpc = await a.sb.rpc("record_check_v2", { p_submission_id: sub!.id, p_provider: "other", p_overall: 6, p_criteria: {}, p_ielts_bands: {}, p_ielts_band: null, p_cefr: "", p_focus_next: "", p_raw_reply: null, p_notes: "", p_mistakes: [{ category: "tense", wrong: "a b", right: "a c", why: "" }], p_minutes_spent: 20 } as never);
  expect(rpc.error).toBeNull();
  const { data: card } = await a.sb.from("vocab_cards").insert({ user_id: a.id, source: "custom", phrase: "secret phrase" }).select().single();
  await a.sb.from("vocab_state").insert({ card_id: card!.id, user_id: a.id });
  await a.sb.from("review_log").insert({ user_id: a.id, kind: "vocab", card_id: card!.id, rating: "good", correct: true, local_date: "2026-12-01" });
  await a.sb.from("track_stages").insert({ user_id: a.id, track: "writing", stage: 1, since_date: "2026-12-01" });
  await a.sb.from("input_logs").insert({ user_id: a.id, local_date: "2026-12-01", kind: "reading", title: "x", minutes: 5 });
  await a.sb.from("grammar_attempts").insert({ user_id: a.id, unit_id: "gu-articles", local_date: "2026-12-01", correct: 5, total: 10 });
  await a.sb.from("ielts_tests").insert({ user_id: a.id, local_date: "2026-12-01", module: "academic" });
  await a.sb.from("weekly_reviews").insert({ user_id: a.id, week_start: "2026-11-30" });
  await a.sb.from("lesson_logs").insert({ user_id: a.id, local_date: "2026-12-01", lesson_id: "lesson-001", kind: "lesson", correct: 9, total: 11, produced: "private sentences" });

  for (const t of TABLES) {
    const own = await a.sb.from(t).select("*", { count: "exact", head: true }).eq("user_id", a.id);
    expect(own.count, `A sees own ${t}`).toBeGreaterThan(0);
    const theirs = await b.sb.from(t).select("*").eq("user_id", a.id);
    expect(theirs.data ?? [], `B reads A's ${t}`).toHaveLength(0);
  }
  for (const v of VIEWS) {
    const theirs = await b.sb.from(v).select("*").eq("user_id", a.id);
    expect(theirs.data ?? [], `B reads A's ${v}`).toHaveLength(0);
  }

  // B cannot change, delete, or write rows as A.
  const upd = await b.sb.from("submissions").update({ text: "hacked" }).eq("id", sub!.id).select();
  expect(upd.data ?? []).toHaveLength(0);
  const del = await b.sb.from("tasks").delete().eq("id", task!.id).select();
  expect(del.data ?? []).toHaveLength(0);
  const ins = await b.sb.from("vocab_cards").insert({ user_id: a.id, source: "custom", phrase: "planted" });
  expect(ins.error).not.toBeNull();
  const steal = await b.sb.rpc("record_check_v2", { p_submission_id: sub!.id, p_provider: "other", p_overall: 1, p_criteria: {}, p_ielts_bands: {}, p_ielts_band: null, p_cefr: "", p_focus_next: "", p_raw_reply: null, p_notes: "", p_mistakes: [], p_minutes_spent: 1 } as never);
  expect(steal.error).not.toBeNull();

  const still = await a.sb.from("submissions").select("text").eq("id", sub!.id).single();
  expect(still.data?.text).toBe("private text");

  // Signed out (anon) sees nothing at all.
  const anon = createClient(URL, KEY, { auth: { persistSession: false } });
  for (const t of TABLES) expect((await anon.from(t).select("*").limit(1)).data ?? []).toHaveLength(0);
});
