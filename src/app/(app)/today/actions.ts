"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAuth, getProfile } from "@/lib/server/auth";
import { ensurePlan } from "@/lib/server/plan";
import { localDateIn } from "@/lib/domain/dates";

/** Tick a task without a check: vocab, input, review, grammar, accent and mistake tasks. */
export async function setTaskDone(taskId: string, done: boolean, minutes?: number): Promise<{ error?: string }> {
  const { supabase, userId } = await getAuth();
  const { data: task } = await supabase.from("tasks").select("*").eq("id", taskId).eq("user_id", userId).single();
  if (!task) return { error: "Task not found." };
  if (["writing", "speaking", "client"].includes(task.track) && done && task.score == null) {
    return { error: "Finish this task with a check, so it gets a score." };
  }
  const { error } = await supabase
    .from("tasks")
    .update(
      done
        ? {
            status: "done",
            completed_at: new Date().toISOString(),
            minutes_spent: Math.max(task.minutes_spent, minutes ?? task.est_minutes),
          }
        : { status: "todo", completed_at: null, minutes_spent: 0 },
    )
    .eq("id", taskId);
  if (error) return { error: "Could not save. Try again." };
  revalidatePath("/today");
  return {};
}

export async function markInProgress(taskId: string) {
  const { supabase, userId } = await getAuth();
  await supabase.from("tasks").update({ status: "in_progress" }).eq("id", taskId).eq("user_id", userId).eq("status", "todo");
}

/** "Check a real message": a bonus client task on today's plan. */
export async function startRealWorkCheck() {
  const { supabase, userId } = await getAuth();
  const profile = await getProfile();
  const today = localDateIn(profile.timezone);
  const { plan, tasks } = await ensurePlan(supabase, userId, profile, today);
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: userId,
      plan_id: plan.id,
      local_date: today,
      track: "client",
      task_type: "real_work_check",
      title: "Check a real message",
      context: "anywhere",
      est_minutes: 5,
      sort_order: tasks.length + 100,
      is_bonus: true,
      meta: { label: "Bonus: real client message" },
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not start the check.");
  redirect(`/task/${data.id}`);
}
