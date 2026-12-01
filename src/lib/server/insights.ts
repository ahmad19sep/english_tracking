import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { Profile } from "./auth";

/** Replaced in Phase 6 with the rule engine. */
export async function getInsight(
  _supabase: SupabaseClient<Database>,
  _userId: string,
  _profile: Profile,
  _today: string,
): Promise<string | null> {
  return null;
}
