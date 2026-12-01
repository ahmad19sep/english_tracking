"use server";

import { revalidatePath } from "next/cache";
import { getAuth, getProfile } from "@/lib/server/auth";
import { localDateIn } from "@/lib/domain/dates";
import { clearSample, loadSample } from "@/lib/server/sample-data";

function allowed() {
  return process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ENABLE_SAMPLE_DATA === "true";
}

/** Development only: 30 days of made-up rows, all marked is_sample. */
export async function loadSampleData(): Promise<{ error?: string }> {
  if (!allowed()) return { error: "Sample data is only available in development." };
  const { supabase, userId } = await getAuth();
  const profile = await getProfile();
  const { count } = await supabase.from("daily_plans").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_sample", true);
  if (count) return { error: "Sample data is already loaded. Clear it first." };
  try {
    await loadSample(supabase, userId, profile, localDateIn(profile.timezone));
  } catch (e) {
    return { error: `Could not load sample data: ${(e as Error).message}` };
  }
  revalidatePath("/", "layout");
  return {};
}

export async function clearSampleData(): Promise<{ error?: string }> {
  if (!allowed()) return { error: "Sample data is only available in development." };
  const { supabase, userId } = await getAuth();
  await clearSample(supabase, userId);
  revalidatePath("/", "layout");
  return {};
}
