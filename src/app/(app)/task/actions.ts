"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MISTAKE_CATEGORIES } from "@/content/schemas";
import { localDateIn } from "@/lib/domain/dates";
import { mean } from "@/lib/domain/scale";
import { findUsedPhrases } from "@/lib/domain/text";
import { getAuth, getProfile } from "@/lib/server/auth";

const Score = z.number().min(0).max(10);

const SaveCheckInput = z.object({
  taskId: z.uuid(),
  submission: z.object({
    kind: z.enum(["writing", "speaking", "roleplay", "summary", "sentences", "real_work", "reflection", "accent"]),
    text: z.string().max(60_000),
    word_count: z.number().int().min(0),
    duration_seconds: z.number().int().min(0).nullable().optional(),
    wpm: z.number().min(0).max(400).nullable().optional(),
    self_checks: z.record(z.string(), z.unknown()).optional(),
  }),
  check: z.object({
    provider: z.enum(["chatgpt", "claude", "other", "self"]),
    overall: Score,
    criteria: z.record(z.string(), Score),
    bands: z.record(z.string(), z.number().min(0).max(9)).default({}),
    ielts_band: z.number().min(0).max(9).nullable(),
    cefr: z.string().max(4).nullable(),
    focus_next: z.string().max(1000).nullable(),
    raw_reply: z.string().max(100_000).nullable(),
    notes: z.string().max(2000).nullable(),
    mistakes: z
      .array(
        z.object({
          category: z.enum(MISTAKE_CATEGORIES),
          wrong: z.string().trim().min(1).max(500),
          right: z.string().trim().min(1).max(500),
          why: z.string().max(500),
        }),
      )
      .max(30),
  }),
  minutesSpent: z.number().int().min(0).max(600).optional(),
});
export type SaveCheckInput = z.input<typeof SaveCheckInput>;

export type SaveCheckResult =
  | { error: string }
  | {
      isFirst: boolean;
      overall: number;
      rolling: number | null;
      previousRolling: number | null;
      mistakesAdded: number;
      usedPhrases: string[];
      track: string;
    };

const TRACK_FOR_CHECK: Record<string, string> = { writing: "writing", speaking: "speaking", client: "client" };

export async function saveCheck(raw: SaveCheckInput): Promise<SaveCheckResult> {
  const parsed = SaveCheckInput.safeParse(raw);
  if (!parsed.success) return { error: "Some values are not valid. Check the score fields." };
  const { taskId, submission, check, minutesSpent } = parsed.data;
  const { supabase, userId } = await getAuth();

  const { data: task } = await supabase.from("tasks").select("id, track, local_date").eq("id", taskId).eq("user_id", userId).single();
  if (!task) return { error: "Task not found." };

  // Stored against the task's own date (a task opened yesterday stays yesterday's).
  const { data: sub, error: subErr } = await supabase
    .from("submissions")
    .insert({
      user_id: userId,
      task_id: taskId,
      local_date: task.local_date,
      kind: submission.kind,
      text: submission.text,
      word_count: submission.word_count,
      duration_seconds: submission.duration_seconds ?? null,
      wpm: submission.wpm ?? null,
      self_checks: (submission.self_checks ?? {}) as never,
    })
    .select("id")
    .single();
  if (subErr || !sub) return { error: "Could not save your text. Try again." };

  const track = TRACK_FOR_CHECK[task.track] ?? "other";
  const { data: before } = await supabase
    .from("checks")
    .select("overall")
    .eq("user_id", userId)
    .eq("track", track)
    .eq("is_first", true)
    .order("created_at", { ascending: false })
    .limit(10);

  const { data: rpc, error } = await supabase.rpc("record_check_v2", {
    p_submission_id: sub.id,
    p_provider: check.provider,
    p_overall: check.overall,
    p_criteria: check.criteria,
    p_ielts_bands: check.bands,
    // Pass null, never undefined: an omitted argument makes PostgREST miss the function signature.
    p_ielts_band: check.ielts_band ?? null,
    p_cefr: check.cefr ?? "",
    p_focus_next: check.focus_next ?? "",
    p_raw_reply: check.raw_reply ?? null,
    p_notes: check.notes ?? "",
    p_mistakes: check.mistakes,
    p_minutes_spent: minutesSpent,
  } as never);
  if (error || !rpc) {
    await supabase.from("submissions").delete().eq("id", sub.id);
    return { error: `Could not save the score: ${error?.message ?? "unknown error"}` };
  }
  const row = (Array.isArray(rpc) ? rpc[0] : rpc) as { check_id: string; is_first: boolean };

  const { data: after } = await supabase
    .from("checks")
    .select("overall")
    .eq("user_id", userId)
    .eq("track", track)
    .eq("is_first", true)
    .order("created_at", { ascending: false })
    .limit(10);

  // "Used in the wild": deck phrases that appear in the saved text.
  let usedPhrases: string[] = [];
  if (submission.kind !== "sentences" && submission.text.trim()) {
    const { data: cards } = await supabase.from("vocab_cards").select("id, phrase, used_count").eq("user_id", userId);
    const used = findUsedPhrases(submission.text, cards ?? []);
    usedPhrases = used.map((c) => c.phrase);
    await Promise.all(
      used.map((c) =>
        supabase.from("vocab_cards").update({ used_count: c.used_count + 1, last_used_date: task.local_date }).eq("id", c.id),
      ),
    );
  }

  revalidatePath("/today");
  revalidatePath(`/task/${taskId}`);
  return {
    isFirst: row.is_first,
    overall: check.overall,
    rolling: mean((after ?? []).map((r) => Number(r.overall))),
    previousRolling: mean((before ?? []).map((r) => Number(r.overall))),
    mistakesAdded: check.mistakes.length,
    usedPhrases,
    track,
  };
}

/** One tap: turn an AI upgrade into a vocabulary card, due today. */
export async function addUpgradeToDeck(from: string, to: string): Promise<{ error?: string }> {
  const parsed = z.object({ from: z.string().trim().min(1).max(300), to: z.string().trim().min(1).max(300) }).safeParse({ from, to });
  if (!parsed.success) return { error: "Nothing to add." };
  const { supabase, userId } = await getAuth();
  const profile = await getProfile();
  const today = localDateIn(profile.timezone);
  const { data: exists } = await supabase.from("vocab_cards").select("id").eq("user_id", userId).ilike("phrase", parsed.data.to).limit(1);
  if (exists?.length) return { error: "Already in your deck." };
  const { data: card, error } = await supabase
    .from("vocab_cards")
    .insert({
      user_id: userId,
      source: "upgrade",
      phrase: parsed.data.to,
      meaning: `A more precise way to say "${parsed.data.from}".`,
      example: "",
      tags: ["upgrade"],
      introduced_date: today,
    })
    .select("id")
    .single();
  if (error || !card) return { error: "Could not add it. Try again." };
  await supabase.from("vocab_state").insert({ card_id: card.id, user_id: userId, state: "learning", due_date: today });
  revalidatePath("/deck");
  return {};
}

/** Self-rated tasks with no AI check (the accent drill): store the recording notes and the 1–5 rating. */
export async function saveSelfRated(taskId: string, rating: number, notes: string, minutes: number): Promise<{ error?: string }> {
  if (!(rating >= 1 && rating <= 5)) return { error: "Choose a rating from 1 to 5." };
  const { supabase, userId } = await getAuth();
  const { data: task } = await supabase.from("tasks").select("local_date, est_minutes").eq("id", taskId).eq("user_id", userId).single();
  if (!task) return { error: "Task not found." };
  const { error } = await supabase.from("submissions").insert({
    user_id: userId,
    task_id: taskId,
    local_date: task.local_date,
    kind: "accent",
    text: notes.slice(0, 5000),
    word_count: 0,
    self_checks: { rating } as never,
  });
  if (error) return { error: "Could not save. Try again." };
  await supabase
    .from("tasks")
    .update({ status: "done", completed_at: new Date().toISOString(), minutes_spent: Math.max(1, Math.min(600, minutes || task.est_minutes)) })
    .eq("id", taskId);
  revalidatePath("/today");
  return {};
}
