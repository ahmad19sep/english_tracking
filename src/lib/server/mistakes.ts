import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MistakeCard } from "@/components/task/mistake-review";
import { addDays, type LocalDate } from "@/lib/domain/dates";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Mistake review deck for a day: yesterday's mistakes first, then the active ones that need
 * work most (lowest correct streak, longest since review). About 3 minutes: 8 cards.
 */
export async function getMistakeCards(supabase: SupabaseClient<Database>, userId: string, day: LocalDate, limit = 8): Promise<MistakeCard[]> {
  const yesterday = addDays(day, -1);
  const { data } = await supabase
    .from("mistakes")
    .select("id, category, wrong, right, why, occurrences, last_seen, correct_streak, last_reviewed")
    .eq("user_id", userId)
    .eq("state", "active")
    .lt("first_seen", day) // never review a mistake on the day it was made
    .order("correct_streak")
    .order("occurrences", { ascending: false })
    .limit(80);
  const rows = (data ?? []).filter((m) => m.last_reviewed !== day);
  const fromYesterday = rows.filter((m) => m.last_seen === yesterday);
  const rest = rows.filter((m) => m.last_seen !== yesterday);
  return [...fromYesterday, ...rest].slice(0, limit).map((m) => ({
    id: m.id,
    category: m.category,
    wrong: m.wrong,
    right: m.right,
    why: m.why,
    occurrences: m.occurrences,
    fromYesterday: m.last_seen === yesterday,
  }));
}
