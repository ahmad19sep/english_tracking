"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addDays } from "@/lib/domain/dates";
import { countWords } from "@/lib/domain/text";
import { getAuth } from "@/lib/server/auth";

const Input = z.object({
  weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reflection: z.string().trim().max(3000),
  stats: z.record(z.string(), z.unknown()),
  focus: z.record(z.string(), z.unknown()),
});

/** Save the weekly review and its 3-sentence reflection. Marks the week's review task done. */
export async function saveWeeklyReview(input: z.input<typeof Input>): Promise<{ error?: string }> {
  const p = Input.safeParse(input);
  if (!p.success) return { error: "Could not read the review." };
  if (countWords(p.data.reflection) < 5) return { error: "Write your reflection first: three short sentences." };
  const { supabase, userId } = await getAuth();
  const { error } = await supabase.from("weekly_reviews").upsert(
    { user_id: userId, week_start: p.data.weekStart, reflection: p.data.reflection, stats: p.data.stats as never, focus_next: p.data.focus as never },
    { onConflict: "user_id,week_start" },
  );
  if (error) return { error: "Could not save. Try again." };
  // The review task lives on the rest day of this week, or on the Sunday that closes it.
  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, status")
    .eq("user_id", userId)
    .eq("task_type", "weekly_review")
    .gte("local_date", p.data.weekStart)
    .lte("local_date", addDays(p.data.weekStart, 7));
  for (const t of tasks ?? [])
    if (t.status !== "done")
      await supabase.from("tasks").update({ status: "done", completed_at: new Date().toISOString(), minutes_spent: 10 }).eq("id", t.id);
  revalidatePath("/weekly");
  revalidatePath("/today");
  return {};
}
