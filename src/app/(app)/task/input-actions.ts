"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuth, getProfile } from "@/lib/server/auth";
import { localDateIn } from "@/lib/domain/dates";
import { ensurePlan } from "@/lib/server/plan";
import { addNoticed } from "@/app/(app)/deck/actions";

const InputLog = z.object({
  taskId: z.uuid().nullable(),
  kind: z.enum(["listening", "reading"]),
  title: z.string().trim().min(1, "Add a title.").max(300),
  url: z.union([z.url(), z.literal("")]).optional(),
  sourceId: z.string().max(40).nullable().optional(),
  minutes: z.number().int().min(1, "Add the minutes.").max(600),
  summary: z.string().max(2000).optional(),
  noticed: z.array(z.string().max(200)).max(5),
  addToDeck: z.boolean(),
  quizCorrect: z.number().int().min(0).max(20).optional(),
  quizTotal: z.number().int().min(0).max(20).optional(),
  dictationCorrect: z.number().int().min(0).max(10).optional(),
});

/** Log a listening or reading session and mark the task done with the real minutes. */
export async function saveInputLog(input: z.input<typeof InputLog>): Promise<{ error?: string; added?: number; taskId?: string }> {
  const parsed = InputLog.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const { supabase, userId } = await getAuth();
  // Practice outside the plan (from the Library) becomes a done bonus task on today's plan,
  // so its minutes count in Progress like any other study time.
  let localDate: string;
  if (d.taskId) {
    const { data: task } = await supabase.from("tasks").select("local_date").eq("id", d.taskId).eq("user_id", userId).single();
    if (!task) return { error: "Task not found." };
    localDate = task.local_date;
  } else {
    const profile = await getProfile();
    localDate = localDateIn(profile.timezone);
    const { plan, tasks } = await ensurePlan(supabase, userId, profile, localDate);
    const { data: bonus, error: bonusError } = await supabase
      .from("tasks")
      .insert({
        user_id: userId,
        plan_id: plan.id,
        local_date: localDate,
        track: d.kind,
        task_type: d.kind,
        content_id: d.sourceId ?? null,
        title: d.title,
        context: "anywhere",
        est_minutes: d.minutes,
        sort_order: tasks.length + 100,
        is_bonus: true,
        status: "done",
        completed_at: new Date().toISOString(),
        minutes_spent: d.minutes,
        meta: { label: d.kind === "reading" ? "Bonus: in-app article" : "Bonus: in-app listening", inApp: true },
      })
      .select("id")
      .single();
    if (bonusError || !bonus) return { error: "Could not save the session. Try again." };
    d.taskId = bonus.id;
  }
  const noticed = d.noticed.map((n) => n.trim()).filter(Boolean);
  const { error } = await supabase.from("input_logs").insert({
    user_id: userId,
    task_id: d.taskId,
    local_date: localDate,
    kind: d.kind,
    title: d.title,
    url: d.url || null,
    source_id: d.sourceId ?? null,
    minutes: d.minutes,
    summary: d.summary?.trim() || null,
    noticed,
    quiz_correct: d.quizCorrect ?? null,
    quiz_total: d.quizTotal ?? null,
    dictation_correct: d.dictationCorrect ?? null,
  });
  if (error) return { error: "Could not save the log. Try again." };
  if (d.taskId)
    await supabase
      .from("tasks")
      .update({ status: "done", completed_at: new Date().toISOString(), minutes_spent: d.minutes })
      .eq("id", d.taskId);
  let added = 0;
  if (d.addToDeck && noticed.length) added = (await addNoticed(noticed, d.title)).added;
  revalidatePath("/today");
  return { added, taskId: d.taskId ?? undefined };
}
