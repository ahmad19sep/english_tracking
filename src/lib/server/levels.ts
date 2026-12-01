import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { evidenceLevel, mean } from "@/lib/domain/scale";
import type { Database } from "@/lib/supabase/database.types";

/** Rolling scores (mean of the last 10 first checks) for the output tracks. */
export async function getRollingScores(supabase: SupabaseClient<Database>, userId: string) {
  const tracks = ["writing", "speaking", "client"] as const;
  const out: Record<(typeof tracks)[number], number | null> = { writing: null, speaking: null, client: null };
  await Promise.all(
    tracks.map(async (t) => {
      const { data } = await supabase
        .from("checks")
        .select("overall")
        .eq("user_id", userId)
        .eq("track", t)
        .eq("is_first", true)
        .order("created_at", { ascending: false })
        .limit(10);
      out[t] = mean((data ?? []).map((r) => Number(r.overall)));
    }),
  );
  return out;
}

/** The level to tell the external AI: evidence when there is any, else the self-reported level. */
export async function levelForPrompts(supabase: SupabaseClient<Database>, userId: string, fallback: string) {
  const r = await getRollingScores(supabase, userId);
  return evidenceLevel(r.writing, r.speaking)?.level ?? fallback;
}
