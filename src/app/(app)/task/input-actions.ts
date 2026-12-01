"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuth } from "@/lib/server/auth";
import { addNoticed } from "@/app/(app)/deck/actions";

const InputLog = z.object({
  taskId: z.uuid(),
  kind: z.enum(["listening", "reading"]),
  title: z.string().trim().min(1, "Add a title.").max(300),
  url: z.union([z.url(), z.literal("")]).optional(),
  sourceId: z.string().max(40).nullable().optional(),
  minutes: z.number().int().min(1, "Add the minutes.").max(600),
  summary: z.string().max(2000).optional(),
  noticed: z.array(z.string().max(200)).max(5),
  addToDeck: z.boolean(),
});

/** Log a listening or reading session and mark the task done with the real minutes. */
export async function saveInputLog(input: z.input<typeof InputLog>): Promise<{ error?: string; added?: number }> {
  const parsed = InputLog.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const { supabase, userId } = await getAuth();
  const { data: task } = await supabase.from("tasks").select("local_date").eq("id", d.taskId).eq("user_id", userId).single();
  if (!task) return { error: "Task not found." };
  const noticed = d.noticed.map((n) => n.trim()).filter(Boolean);
  const { error } = await supabase.from("input_logs").insert({
    user_id: userId,
    task_id: d.taskId,
    local_date: task.local_date,
    kind: d.kind,
    title: d.title,
    url: d.url || null,
    source_id: d.sourceId ?? null,
    minutes: d.minutes,
    summary: d.summary?.trim() || null,
    noticed,
  });
  if (error) return { error: "Could not save the log. Try again." };
  await supabase
    .from("tasks")
    .update({ status: "done", completed_at: new Date().toISOString(), minutes_spent: d.minutes })
    .eq("id", d.taskId);
  let added = 0;
  if (d.addToDeck && noticed.length) added = (await addNoticed(noticed, d.title)).added;
  revalidatePath("/today");
  return { added };
}
