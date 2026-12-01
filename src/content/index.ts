/**
 * Typed access to all seed content. Server-side only in practice: pass the few items a
 * client component needs as props, never import this module into client code (it is large).
 */
import { BASELINE_SPEAKING, BASELINE_WRITING } from "./baseline";
import { RAW_PACKS } from "./packs";
import type {
  AccentUnit,
  ClientPhrase,
  ClientScenario,
  GrammarUnit,
  SpeakingPrompt,
  Source,
  Tip,
  VocabItem,
  WritingPrompt,
} from "./schemas";

const flat = <T,>(parts: ReadonlyArray<ReadonlyArray<unknown>>) => parts.flat() as T[];

export const WRITING = flat<WritingPrompt>(RAW_PACKS.writing);
export const SPEAKING = flat<SpeakingPrompt>(RAW_PACKS.speaking).map((s) => ({
  ...s,
  questions: s.questions ?? [],
  followUp: s.followUp ?? [],
}));
export const VOCAB = flat<VocabItem>(RAW_PACKS.vocab);
export const GRAMMAR = flat<GrammarUnit>(RAW_PACKS.grammar).sort((a, b) => a.order - b.order);
export const ACCENT = flat<AccentUnit>(RAW_PACKS.accent).sort((a, b) => a.order - b.order);
export const PHRASES = flat<ClientPhrase>(RAW_PACKS.phrases);
export const SCENARIOS = flat<ClientScenario>(RAW_PACKS.scenarios);
export const SOURCES = flat<Source>(RAW_PACKS.sources);
export const TIPS = flat<Tip>(RAW_PACKS.tips);

export { BASELINE_SPEAKING, BASELINE_WRITING };

const index = <T extends { id: string }>(items: T[]) => new Map(items.map((i) => [i.id, i]));
const writingById = index([...WRITING, BASELINE_WRITING]);
const speakingById = index([...SPEAKING, BASELINE_SPEAKING]);
const vocabById = index(VOCAB);
const phraseById = index(PHRASES);
const grammarById = index(GRAMMAR);
const accentById = index(ACCENT);
const scenarioById = index(SCENARIOS);

export const getWriting = (id: string) => writingById.get(id) ?? null;
export const getSpeaking = (id: string) => speakingById.get(id) ?? null;
export const getVocab = (id: string) => vocabById.get(id) ?? null;
export const getClientPhrase = (id: string) => phraseById.get(id) ?? null;
export const getGrammarUnit = (id: string) => grammarById.get(id) ?? null;
export const getAccentUnit = (id: string) => accentById.get(id) ?? null;
export const getScenario = (id: string) => scenarioById.get(id) ?? null;

export const PLAN_CONTENT = {
  writing: WRITING,
  speaking: SPEAKING,
  scenarios: SCENARIOS,
  baselineWriting: BASELINE_WRITING,
  baselineSpeaking: BASELINE_SPEAKING,
};

/** Seed vocabulary in teaching order: stage first, then a fixed interleave of categories. */
export function vocabTeachingOrder(stage: number): VocabItem[] {
  const byStage = (s: number) => {
    const g = VOCAB.filter((v) => v.stage === s && v.category === "general");
    const a = VOCAB.filter((v) => v.stage === s && v.category === "academic");
    const c = VOCAB.filter((v) => v.stage === s && v.category === "client");
    // Interleave 2 general : 1 academic : 1 client so every session mixes all three.
    const out: VocabItem[] = [];
    let gi = 0, ai = 0, ci = 0;
    while (gi < g.length || ai < a.length || ci < c.length) {
      if (gi < g.length) out.push(g[gi++]);
      if (gi < g.length) out.push(g[gi++]);
      if (ai < a.length) out.push(a[ai++]);
      if (ci < c.length) out.push(c[ci++]);
    }
    return out;
  };
  // Current stage first, then the next stages, then earlier stages.
  const order = [stage, ...[1, 2, 3, 4].filter((s) => s > stage), ...[1, 2, 3, 4].filter((s) => s < stage)];
  return order.flatMap(byStage);
}
