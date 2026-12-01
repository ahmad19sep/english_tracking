"use server";

import { revalidatePath } from "next/cache";
import { getAuth, getProfile } from "@/lib/server/auth";
import { localDateIn } from "@/lib/domain/dates";
import { loadProgress } from "@/lib/server/progress";

/** "Move up?" — only on evidence. The rule is checked again on the server before saving. */
export async function confirmMoveUp(track: "writing" | "speaking"): Promise<{ error?: string; stage?: number }> {
  const { supabase, userId } = await getAuth();
  const profile = await getProfile();
  const today = localDateIn(profile.timezone);
  const p = await loadProgress(supabase, userId, profile, today);
  const check = p.moveUp[track];
  if (!check.eligible) return { error: check.missing.join(" ") || "Not yet." };
  const stage = p.currentStage[track].stage + 1;
  const { error } = await supabase.from("track_stages").insert({ user_id: userId, track, stage, since_date: today, reason: "move_up" });
  if (error) return { error: "Could not move up. Try again." };
  revalidatePath("/", "layout");
  return { stage };
}
