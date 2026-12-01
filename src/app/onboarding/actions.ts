"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuth } from "@/lib/server/auth";
import { isValidTimeZone, localDateIn } from "@/lib/domain/dates";
import { stageForLevel } from "@/lib/domain/stages";

const Onboarding = z.object({
  display_name: z.string().trim().min(1).max(60),
  current_level: z.enum(["B1", "B2", "B2+", "C1", "C1+"]),
  ielts_module: z.enum(["academic", "general"]),
  ielts_target: z.number().min(5).max(9).multipleOf(0.5),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  daily_minutes: z.number().int().min(30).max(150),
  rest_weekday: z.number().int().min(0).max(6),
  accent_enabled: z.boolean(),
  ai_provider: z.enum(["chatgpt", "claude"]),
  timezone: z.string().refine(isValidTimeZone, "Unknown time zone"),
});
export type OnboardingInput = z.infer<typeof Onboarding>;

export async function completeOnboarding(input: OnboardingInput): Promise<{ error: string } | void> {
  const parsed = Onboarding.safeParse(input);
  if (!parsed.success) return { error: "Some answers are missing. Go back and check them." };
  const { supabase, userId } = await getAuth();
  const data = parsed.data;
  const today = localDateIn(data.timezone);

  const { data: existing } = await supabase.from("profiles").select("start_date").eq("user_id", userId).single();
  const startDate = existing?.start_date ?? today;

  const { error } = await supabase
    .from("profiles")
    .update({ ...data, start_date: startDate, onboarding_done: true })
    .eq("user_id", userId);
  if (error) return { error: "We could not save your answers. Try again." };

  const { count } = await supabase.from("track_stages").select("id", { count: "exact", head: true }).eq("user_id", userId);
  if (!count) {
    const stage = stageForLevel(data.current_level);
    await supabase.from("track_stages").insert([
      { user_id: userId, track: "writing", stage, since_date: startDate, reason: "start" },
      { user_id: userId, track: "speaking", stage, since_date: startDate, reason: "start" },
    ]);
  }
  redirect("/today");
}
