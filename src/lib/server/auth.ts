import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { localDateIn } from "@/lib/domain/dates";
import type { Tables } from "@/lib/supabase/database.types";

export type Profile = Tables<"profiles">;

/**
 * Data access layer. Every server read and every Server Action starts here.
 * Uses getClaims(), which verifies the JWT signature. Never getSession() on the server.
 */
export const getAuth = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) redirect("/login");
  return { supabase, userId, email: (data.claims.email as string | undefined) ?? null };
});

export const getProfile = cache(async (): Promise<Profile> => {
  const { supabase, userId } = await getAuth();
  const { data, error: readError } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
  if (data) return data;
  // The sign-up trigger normally creates this row. Create it if it is missing.
  const { data: created, error } = await supabase.from("profiles").insert({ user_id: userId }).select("*").single();
  if (error || !created) {
    console.error("getProfile failed", { read: readError?.message, insert: error?.message, code: error?.code });
    throw new Error("Could not load your profile.");
  }
  return created;
});

/** For pages inside the app: the learner must have finished onboarding. */
export async function requireLearner() {
  const profile = await getProfile();
  if (!profile.onboarding_done || !profile.start_date) redirect("/onboarding");
  const { supabase, userId } = await getAuth();
  const today = localDateIn(profile.timezone);
  return { supabase, userId, profile, today, startDate: profile.start_date };
}

/** Origin of the current request, for auth email redirect links. */
export async function getOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
