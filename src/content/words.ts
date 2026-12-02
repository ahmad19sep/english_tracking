import type { ClientPhrase, VocabItem } from "./schemas";
import phrases from "../../content/packs/core/client/phrases.json";
import general1 from "../../content/packs/core/vocab/general-1.json";
import general2 from "../../content/packs/core/vocab/general-2.json";
import academic from "../../content/packs/core/vocab/academic.json";
import client from "../../content/packs/core/vocab/client.json";
import idioms from "../../content/packs/core/vocab/idioms.json";
import phrasal1 from "../../content/packs/core/vocab/phrasal-1.json";
import phrasal2 from "../../content/packs/core/vocab/phrasal-2.json";
import topics1 from "../../content/packs/core/vocab/topics-1.json";
import topics2 from "../../content/packs/core/vocab/topics-2.json";
import topics3 from "../../content/packs/core/vocab/topics-3.json";
import words01 from "../../content/packs/core/vocab/words-01.json";
import words02 from "../../content/packs/core/vocab/words-02.json";
import words03 from "../../content/packs/core/vocab/words-03.json";
import words04 from "../../content/packs/core/vocab/words-04.json";
import words05 from "../../content/packs/core/vocab/words-05.json";
import words06 from "../../content/packs/core/vocab/words-06.json";
import words07 from "../../content/packs/core/vocab/words-07.json";
import words08 from "../../content/packs/core/vocab/words-08.json";
import words09 from "../../content/packs/core/vocab/words-09.json";
import words10 from "../../content/packs/core/vocab/words-10.json";
import words11 from "../../content/packs/core/vocab/words-11.json";
import words12 from "../../content/packs/core/vocab/words-12.json";

/** Dictionary routes can load this subset of the content pack registry directly. */
export const WORD_PACKS = {
  vocab: [
    general1, general2, academic, client, idioms, phrasal1, phrasal2, topics1, topics2, topics3,
    words01, words02, words03, words04, words05, words06, words07, words08, words09, words10, words11, words12,
  ],
  phrases: [phrases],
} as const;

export const VOCAB = WORD_PACKS.vocab.flat() as VocabItem[];
export const PHRASES = WORD_PACKS.phrases.flat() as ClientPhrase[];

const vocabById = new Map(VOCAB.map((item) => [item.id, item]));
const phraseById = new Map(PHRASES.map((item) => [item.id, item]));

export const getVocab = (id: string) => vocabById.get(id) ?? null;
export const getClientPhrase = (id: string) => phraseById.get(id) ?? null;
