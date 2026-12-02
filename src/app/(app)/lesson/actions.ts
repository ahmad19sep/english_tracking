"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getLesson } from "@/content";
import { localDateIn } from "@/lib/domain/dates";
import { lessonScore } from "@/lib/domain/lessons";
import { getAuth, getProfile } from "@/lib/server/auth";
import { ensurePlan } from "@/lib/server/plan";

const Answer = z.object({ itemId: z.string().max(40), given: z.string().max(500), correct: z.boolean() });

const LessonLogInput = z.object({
  kind: z.enum(["lesson", "revision", "review"]),
  /** The lesson taught or revised. For a weekly review: the first lesson it covered. */
  lessonId: z.string().regex(/^lesson-\d{3}$/),
  taskId: z.uuid().nullable(),
  answers: z.array(Answer).max(40),
  recallKnown: z.number().int().min(0).max(40).optional(),
  recallTotal: z.number().int().min(0).max(40).optional(),
  produced: z.string().max(4000).optional(),
  minutes: z.number().int().min(1).max(600),
  /** Lesson phrases to add to the deck (lesson kind only). */
  addToDeck: z.boolean().default(false),
});

const TITLE: Record<"lesson" | "revision" | "review", (n: number, title: string) => string> = {
  lesson: (_n, t) => t,
  revision: (_n, t) => `Revise: ${t}`,
  review: () => "Weekly review lesson",
};

/** Saves a finished lesson, revision or weekly review, and marks its task done. */
export async function saveLessonLog(input: z.input<typeof LessonLogInput>): Promise<{ error?: string; added?: number }> {
  const parsed = LessonLogInput.safeParse(input);
  if (!parsed.success) return { error: "Could not save: the result was not valid." };
  const d = parsed.data;
  const lesson = getLesson(d.lessonId);
  if (!lesson) return { error: "Lesson not found." };
  const { supabase, userId } = await getAuth();
  const correct = d.answers.filter((a) => a.correct).length;
  const total = d.answers.length;
  const score = lessonScore(correct, total);

  let localDate: string;
  let taskId = d.taskId;
  if (taskId) {
    const { data: task } = await supabase.from("tasks").select("local_date").eq("id", taskId).eq("user_id", userId).single();
    if (!task) return { error: "Task not found." };
    localDate = task.local_date;
  } else {
    // Studied from the course page: a done bonus task on today's plan, so the minutes count.
    const profile = await getProfile();
    localDate = localDateIn(profile.timezone);
    const { plan, tasks } = await ensurePlan(supabase, userId, profile, localDate);
    const { data: bonus, error } = await supabase
      .from("tasks")
      .insert({
        user_id: userId,
        plan_id: plan.id,
        local_date: localDate,
        track: "lesson",
        task_type: d.kind === "review" ? "lesson_review" : d.kind,
        content_id: d.kind === "review" ? null : lesson.id,
        title: TITLE[d.kind](lesson.number, lesson.title),
        context: "anywhere",
        est_minutes: d.minutes,
        sort_order: tasks.length + 100,
        is_bonus: true,
        status: "done",
        completed_at: new Date().toISOString(),
        minutes_spent: d.minutes,
        score,
        meta: { label: d.kind === "lesson" ? `Bonus: Lesson ${lesson.number}` : "Bonus: revision", lessonNumber: lesson.number },
      })
      .select("id")
      .single();
    if (error || !bonus) return { error: "Could not save the lesson. Try again." };
    taskId = bonus.id;
  }

  const { error } = await supabase.from("lesson_logs").insert({
    user_id: userId,
    task_id: taskId,
    local_date: localDate,
    lesson_id: lesson.id,
    kind: d.kind,
    correct,
    total,
    recall_known: d.recallKnown ?? null,
    recall_total: d.recallTotal ?? null,
    produced: d.produced?.trim() || null,
    minutes: d.minutes,
    answers: d.answers as never,
  });
  if (error) return { error: "Could not save the lesson. Try again." };

  if (d.taskId)
    await supabase
      .from("tasks")
      .update({ status: "done", completed_at: new Date().toISOString(), minutes_spent: d.minutes, score })
      .eq("id", d.taskId)
      .eq("user_id", userId);

  // The lesson's key language becomes flashcards, introduced by the normal vocabulary sessions.
  let added = 0;
  if (d.kind === "lesson" && d.addToDeck) {
    for (const l of lesson.language) {
      const { data: dup } = await supabase.from("vocab_cards").select("id").eq("user_id", userId).ilike("phrase", l.phrase).limit(1);
      if (dup?.length) continue;
      const { error: e } = await supabase.from("vocab_cards").insert({
        user_id: userId,
        source: "custom",
        phrase: l.phrase,
        meaning: l.meaning,
        example: l.example,
        tags: ["lesson", lesson.id],
      });
      if (!e) added++;
    }
    revalidatePath("/deck");
  }
  revalidatePath("/today");
  revalidatePath("/course");
  return { added };
}
