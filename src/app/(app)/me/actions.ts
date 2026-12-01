"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuth } from "@/lib/server/auth";
import { isValidTimeZone, localDateIn } from "@/lib/domain/dates";

const Settings = z.object({
  display_name: z.string().trim().min(1).max(60),
  ielts_module: z.enum(["academic", "general"]),
  ielts_target: z.number().min(5).max(9).multipleOf(0.5),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  daily_minutes: z.number().int().min(30).max(150),
  rest_weekday: z.number().int().min(0).max(6),
  accent_enabled: z.boolean(),
  ai_provider: z.enum(["chatgpt", "claude"]),
  new_items_per_day: z.number().int().min(5).max(20),
  journey_hours_target: z.number().int().min(50).max(3000),
  theme: z.enum(["light", "dark", "system"]),
  timezone: z.string().refine(isValidTimeZone),
});
export type SettingsInput = z.infer<typeof Settings>;

export async function saveSettings(input: Partial<SettingsInput>): Promise<{ error?: string }> {
  const parsed = Settings.partial().safeParse(input);
  if (!parsed.success) return { error: "That value is not allowed." };
  const { supabase, userId } = await getAuth();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("user_id", userId);
  if (error) return { error: "Could not save. Try again." };
  revalidatePath("/", "layout");
  return {};
}

export async function setOnTheGo(on: boolean) {
  const { supabase, userId } = await getAuth();
  await supabase.from("profiles").update({ on_the_go: on }).eq("user_id", userId);
  revalidatePath("/today");
}

export async function overrideStage(track: "writing" | "speaking", stage: number): Promise<{ error?: string }> {
  if (![1, 2, 3, 4].includes(stage)) return { error: "Choose a stage from 1 to 4." };
  const { supabase, userId } = await getAuth();
  const { data: p } = await supabase.from("profiles").select("timezone").eq("user_id", userId).single();
  const today = localDateIn(p?.timezone ?? "UTC");
  const { error } = await supabase
    .from("track_stages")
    .insert({ user_id: userId, track, stage, since_date: today, reason: "manual" });
  if (error) return { error: "Could not change the stage." };
  revalidatePath("/", "layout");
  return {};
}

export async function deleteAccount(confirm: string): Promise<{ error?: string }> {
  if (confirm.trim().toUpperCase() !== "DELETE") return { error: 'Type DELETE to confirm.' };
  const { supabase } = await getAuth();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "Could not delete your account. Try again." };
  await supabase.auth.signOut();
  redirect("/?deleted=1");
}
