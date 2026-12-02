"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getClientPhrase, getVocab } from "@/content/words";
import { requireLearner } from "@/lib/server/auth";

const ContentId = z.string().regex(/^[a-z0-9][a-z0-9-]*$/).max(100);

export type LearnWordResult = {
  error?: string;
  learned?: true;
  alreadyInDeck?: boolean;
};

/** Add one trusted seed item to the learner's SRS deck immediately. */
export async function learnWord(contentId: string): Promise<LearnWordResult> {
  const parsed = ContentId.safeParse(contentId);
  if (!parsed.success) return { error: "That item is not available." };

  const vocab = getVocab(parsed.data);
  const clientPhrase = getClientPhrase(parsed.data);
  if (!vocab && !clientPhrase) return { error: "That item is not available." };

  const { supabase, userId, today } = await requireLearner();
  const { data: existing, error: readError } = await supabase
    .from("vocab_cards")
    .select("id, introduced_date, vocab_state(card_id)")
    .eq("user_id", userId)
    .eq("content_id", parsed.data)
    .maybeSingle();

  if (readError) return { error: "Could not check your deck. Try again." };

  if (existing) {
    if (!existing.introduced_date) {
      const { error } = await supabase
        .from("vocab_cards")
        .update({ introduced_date: today })
        .eq("id", existing.id)
        .eq("user_id", userId);
      if (error) return { error: "Could not add it to today's study list." };
    }
    if (!existing.vocab_state) {
      const { error } = await supabase.from("vocab_state").insert({ card_id: existing.id, user_id: userId, state: "new" });
      if (error && error.code !== "23505") return { error: "Could not start this card. Try again." };
    }
    revalidatePath("/deck");
    revalidatePath("/words");
    revalidatePath(`/words/${parsed.data}`);
    return { learned: true, alreadyInDeck: true };
  }

  const card = vocab
    ? {
        user_id: userId,
        source: "seed",
        content_id: vocab.id,
        phrase: vocab.phrase,
        meaning: vocab.meaning,
        example: vocab.examples[0],
        collocations: vocab.collocations,
        tags: [vocab.category, ...vocab.tags],
        introduced_date: today,
      }
    : {
        user_id: userId,
        source: "seed",
        content_id: clientPhrase!.id,
        phrase: clientPhrase!.phrase,
        meaning: "",
        example: clientPhrase!.example,
        collocations: [] as string[],
        tags: ["client", clientPhrase!.situation, clientPhrase!.tone],
        introduced_date: today,
      };

  let createdByThisRequest = true;
  let { data: inserted, error: insertError } = await supabase.from("vocab_cards").insert(card).select("id").single();

  // A double tap or a second tab can win the unique (user_id, content_id) race.
  if (insertError?.code === "23505") {
    createdByThisRequest = false;
    const result = await supabase
      .from("vocab_cards")
      .select("id")
      .eq("user_id", userId)
      .eq("content_id", parsed.data)
      .single();
    inserted = result.data;
    insertError = result.error;
  }
  if (insertError || !inserted) return { error: "Could not add this item. Try again." };

  const { error: stateError } = await supabase.from("vocab_state").insert({
    card_id: inserted.id,
    user_id: userId,
    state: "new",
  });
  if (stateError && stateError.code !== "23505") {
    // Avoid leaving a half-created card when this request inserted it.
    if (createdByThisRequest) {
      await supabase.from("vocab_cards").delete().eq("id", inserted.id).eq("user_id", userId);
    }
    return { error: "Could not start this card. Try again." };
  }

  revalidatePath("/deck");
  revalidatePath("/words");
  revalidatePath(`/words/${parsed.data}`);
  return { learned: true };
}
