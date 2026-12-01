import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getVocab, vocabTeachingOrder } from "@/content";
import { addDays, weekStart, type LocalDate } from "@/lib/domain/dates";
import type { Database } from "@/lib/supabase/database.types";

type DB = SupabaseClient<Database>;

export type StudyCard = {
  cardId: string;
  phrase: string;
  meaning: string;
  ipa: string | null;
  pos: string | null;
  collocations: string[];
  examples: string[];
  cloze: string | null;
  clozeAnswer: string | null;
  register: string | null;
  commonMistake: string | null;
  tags: string[];
  source: string;
  state: string;
  isNew: boolean;
};

type CardRow = Database["public"]["Tables"]["vocab_cards"]["Row"] & {
  vocab_state: Pick<Database["public"]["Tables"]["vocab_state"]["Row"], "state" | "due_date"> | null;
};

export function toStudyCard(row: CardRow): StudyCard {
  const seed = row.content_id ? getVocab(row.content_id) : null;
  const state = row.vocab_state?.state ?? "new";
  return {
    cardId: row.id,
    phrase: seed?.phrase ?? row.phrase,
    meaning: seed?.meaning ?? row.meaning,
    ipa: seed?.ipa ?? null,
    pos: seed?.pos ?? null,
    collocations: seed?.collocations ?? row.collocations ?? [],
    examples: seed?.examples ?? (row.example ? [row.example] : []),
    cloze: seed?.cloze ?? null,
    clozeAnswer: seed?.clozeAnswer ?? null,
    register: seed?.register ?? null,
    commonMistake: seed?.commonMistake ?? null,
    tags: seed?.tags ?? row.tags ?? [],
    source: row.source,
    state,
    isNew: state === "new",
  };
}

const CARD_SELECT = "*, vocab_state(state, due_date)";

/**
 * Introduces today's new items (once per day): the learner's own new cards first, then seed
 * items in teaching order. Returns the session: due reviews first, then the new items.
 */
export async function getVocabSession(
  supabase: DB,
  userId: string,
  opts: { today: LocalDate; newPerDay: number; stage: number; quiz: boolean },
): Promise<{ review: StudyCard[]; fresh: StudyCard[]; quiz: StudyCard[] }> {
  const { today } = opts;

  // How many new items were already introduced today?
  const { count: introducedToday } = await supabase
    .from("vocab_cards")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("introduced_date", today);
  let need = Math.max(0, opts.newPerDay - (introducedToday ?? 0));

  if (need > 0) {
    // 1) The learner's own cards that were never introduced.
    const { data: own } = await supabase
      .from("vocab_cards")
      .select("id")
      .eq("user_id", userId)
      .is("introduced_date", null)
      .order("created_at")
      .limit(need);
    if (own?.length) {
      await supabase.from("vocab_cards").update({ introduced_date: today }).in("id", own.map((o) => o.id));
      need -= own.length;
    }
  }
  if (need > 0) {
    // 2) Seed items not yet in the deck, in teaching order.
    const { data: existing } = await supabase.from("vocab_cards").select("content_id").eq("user_id", userId).not("content_id", "is", null);
    const have = new Set((existing ?? []).map((e) => e.content_id));
    const next = vocabTeachingOrder(opts.stage).filter((v) => !have.has(v.id)).slice(0, need);
    if (next.length) {
      const { data: inserted } = await supabase
        .from("vocab_cards")
        .insert(
          next.map((v) => ({
            user_id: userId,
            source: "seed",
            content_id: v.id,
            phrase: v.phrase,
            meaning: v.meaning,
            example: v.examples[0],
            collocations: v.collocations,
            tags: [v.category, ...v.tags],
            introduced_date: today,
          })),
        )
        .select("id");
      if (inserted?.length) {
        await supabase.from("vocab_state").insert(inserted.map((c) => ({ card_id: c.id, user_id: userId, state: "new" })));
      }
    }
  }

  // Make sure every card has a state row (own cards added from the Deck).
  const { data: stateless } = await supabase.from("vocab_cards").select("id, vocab_state(card_id)").eq("user_id", userId).not("introduced_date", "is", null);
  const missing = (stateless ?? []).filter((c) => !c.vocab_state).map((c) => c.id);
  if (missing.length) await supabase.from("vocab_state").insert(missing.map((id) => ({ card_id: id, user_id: userId, state: "new" })));

  const [{ data: due }, { data: fresh }] = await Promise.all([
    supabase
      .from("vocab_cards")
      .select(CARD_SELECT)
      .eq("user_id", userId)
      .neq("vocab_state.state", "new")
      .lte("vocab_state.due_date", today)
      .not("vocab_state", "is", null)
      .order("created_at")
      .limit(200),
    supabase
      .from("vocab_cards")
      .select(CARD_SELECT)
      .eq("user_id", userId)
      .eq("vocab_state.state", "new")
      .not("vocab_state", "is", null)
      .not("introduced_date", "is", null)
      .lte("introduced_date", today)
      .order("introduced_date")
      .order("created_at")
      .limit(40),
  ]);

  let quiz: StudyCard[] = [];
  if (opts.quiz) {
    const ws = weekStart(today);
    const { data: week } = await supabase
      .from("vocab_cards")
      .select(CARD_SELECT)
      .eq("user_id", userId)
      .gte("introduced_date", ws)
      .lte("introduced_date", addDays(ws, 6))
      .neq("vocab_state.state", "new")
      .not("vocab_state", "is", null)
      .limit(80);
    quiz = ((week ?? []) as CardRow[]).map(toStudyCard);
  }

  return {
    review: ((due ?? []) as CardRow[]).map(toStudyCard),
    fresh: ((fresh ?? []) as CardRow[]).map(toStudyCard),
    quiz,
  };
}

export async function countDue(supabase: DB, userId: string, today: LocalDate) {
  const { count } = await supabase
    .from("vocab_state")
    .select("card_id", { count: "exact", head: true })
    .eq("user_id", userId)
    .neq("state", "new")
    .lte("due_date", today);
  return count ?? 0;
}
