"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { localDateIn } from "@/lib/domain/dates";
import { isMistakeFixed, schedule, type Rating, type SrsState } from "@/lib/domain/srs";
import { getAuth, getProfile } from "@/lib/server/auth";

async function ctx() {
  const { supabase, userId } = await getAuth();
  const profile = await getProfile();
  return { supabase, userId, today: localDateIn(profile.timezone) };
}

export async function reviewCard(cardId: string, rating: Rating): Promise<{ error?: string; next?: SrsState }> {
  if (!["again", "hard", "good", "easy"].includes(rating)) return { error: "Bad rating." };
  const { supabase, userId, today } = await ctx();
  const { data: s } = await supabase.from("vocab_state").select("*").eq("card_id", cardId).eq("user_id", userId).single();
  if (!s) return { error: "Card not found." };
  const next = schedule(
    {
      state: s.state as SrsState["state"],
      ease: Number(s.ease),
      interval_days: s.interval_days,
      due_date: s.due_date,
      reps: s.reps,
      lapses: s.lapses,
      last_reviewed: s.last_reviewed,
    },
    rating,
    today,
  );
  const { error } = await supabase.from("vocab_state").update(next).eq("card_id", cardId);
  if (error) return { error: "Could not save the review." };
  await supabase.from("review_log").insert({
    user_id: userId,
    kind: "vocab",
    card_id: cardId,
    rating,
    correct: rating !== "again",
    local_date: today,
  });
  return { next };
}

const CustomCard = z.object({
  phrase: z.string().trim().min(2).max(200),
  meaning: z.string().trim().max(500).default(""),
  example: z.string().trim().max(500).default(""),
  collocations: z.string().max(500).default(""),
  tags: z.string().max(200).default(""),
});

export async function addCustomCard(input: z.input<typeof CustomCard>): Promise<{ error?: string }> {
  const parsed = CustomCard.safeParse(input);
  if (!parsed.success) return { error: "Add a phrase of at least 2 letters." };
  const { supabase, userId } = await ctx();
  const d = parsed.data;
  const { data: dup } = await supabase.from("vocab_cards").select("id").eq("user_id", userId).ilike("phrase", d.phrase).limit(1);
  if (dup?.length) return { error: "That phrase is already in your deck." };
  const split = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 10);
  const { error } = await supabase.from("vocab_cards").insert({
    user_id: userId,
    source: "custom",
    phrase: d.phrase,
    meaning: d.meaning,
    example: d.example,
    collocations: split(d.collocations),
    tags: split(d.tags).map((t) => t.toLowerCase()),
  });
  if (error) return { error: "Could not add it. Try again." };
  revalidatePath("/deck");
  return {};
}

/** "3 expressions I noticed": added to the deck in one tap; introduced in the next vocabulary session. */
export async function addNoticed(expressions: string[], sourceTitle: string): Promise<{ added: number }> {
  const { supabase, userId } = await ctx();
  const clean = [...new Set(expressions.map((e) => e.trim()).filter((e) => e.length >= 2 && e.length <= 200))].slice(0, 10);
  let added = 0;
  for (const phrase of clean) {
    const { data: dup } = await supabase.from("vocab_cards").select("id").eq("user_id", userId).ilike("phrase", phrase).limit(1);
    if (dup?.length) continue;
    const { error } = await supabase.from("vocab_cards").insert({
      user_id: userId,
      source: "noticed",
      phrase,
      meaning: "",
      example: "",
      tags: ["noticed", sourceTitle.slice(0, 60).toLowerCase()].filter(Boolean),
    });
    if (!error) added++;
  }
  revalidatePath("/deck");
  return { added };
}

export async function deleteCard(cardId: string): Promise<{ error?: string }> {
  const { supabase, userId } = await ctx();
  const { error } = await supabase.from("vocab_cards").delete().eq("id", cardId).eq("user_id", userId);
  if (error) return { error: "Could not delete it." };
  revalidatePath("/deck");
  return {};
}

/** One mistake flashcard. Fixed after 3 correct in a row and 14 days without reappearing. */
export async function reviewMistake(mistakeId: string, correct: boolean): Promise<{ error?: string; fixed?: boolean }> {
  const { supabase, userId, today } = await ctx();
  const { data: m } = await supabase.from("mistakes").select("*").eq("id", mistakeId).eq("user_id", userId).single();
  if (!m) return { error: "Not found." };
  const streak = correct ? m.correct_streak + 1 : 0;
  const fixed = isMistakeFixed({ correct_streak: streak, last_seen: m.last_seen }, today);
  await supabase
    .from("mistakes")
    .update({ correct_streak: streak, last_reviewed: today, state: fixed ? "fixed" : "active" })
    .eq("id", mistakeId);
  await supabase.from("review_log").insert({
    user_id: userId,
    kind: "mistake",
    mistake_id: mistakeId,
    rating: correct ? "correct" : "wrong",
    correct,
    local_date: today,
  });
  return { fixed };
}

export async function saveGrammarAttempt(input: {
  unitId: string;
  taskId: string | null;
  answers: Array<{ itemId: string; given: string; correct: boolean }>;
  minutes: number;
}): Promise<{ error?: string }> {
  const { supabase, userId, today } = await ctx();
  const correct = input.answers.filter((a) => a.correct).length;
  const { error } = await supabase.from("grammar_attempts").insert({
    user_id: userId,
    unit_id: input.unitId,
    task_id: input.taskId,
    local_date: today,
    correct,
    total: input.answers.length,
    answers: input.answers as never,
  });
  if (error) return { error: "Could not save your result." };
  if (input.taskId) {
    const { data: t } = await supabase.from("tasks").select("est_minutes").eq("id", input.taskId).eq("user_id", userId).single();
    await supabase
      .from("tasks")
      .update({
        status: "done",
        completed_at: new Date().toISOString(),
        score: correct,
        minutes_spent: Math.max(1, Math.min(600, input.minutes || t?.est_minutes || 5)),
      })
      .eq("id", input.taskId)
      .eq("user_id", userId);
  }
  revalidatePath("/today");
  return {};
}
