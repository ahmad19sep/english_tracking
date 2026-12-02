/**
 * Typed access to all seed content. Server-side only in practice: pass the few items a
 * client component needs as props, never import this module into client code (it is large).
 */
import { BASELINE_SPEAKING, BASELINE_WRITING } from "./baseline";
import { RAW_PACKS } from "./packs";
import { VOCAB } from "./words";
export { getVocab, getClientPhrase, VOCAB, PHRASES } from "./words";
import type {
  AccentUnit,
  ClientScenario,
  GrammarUnit,
  Lesson,
  ListeningItem,
  ModelAnswer,
  ReadingArticle,
  SentencePattern,
  SpeakingPrompt,
  Source,
  Tip,
  VocabItem,
  WritingPrompt,
} from "./schemas";
import { vocabKind } from "./schemas";

const flat = <T,>(parts: ReadonlyArray<ReadonlyArray<unknown>>) => parts.flat() as T[];

export const WRITING = flat<WritingPrompt>(RAW_PACKS.writing);
export const SPEAKING = flat<SpeakingPrompt>(RAW_PACKS.speaking).map((s) => ({
  ...s,
  questions: s.questions ?? [],
  followUp: s.followUp ?? [],
}));
export const GRAMMAR = flat<GrammarUnit>(RAW_PACKS.grammar).sort((a, b) => a.order - b.order);
export const ACCENT = flat<AccentUnit>(RAW_PACKS.accent).sort((a, b) => a.order - b.order);
const byId = <T extends { id: string }>(a: T, b: T) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
export const READING = flat<ReadingArticle>(RAW_PACKS.reading).sort(byId);
export const LISTENING = flat<ListeningItem>(RAW_PACKS.listening).sort(byId);
export const SENTENCES = flat<SentencePattern>(RAW_PACKS.sentences).map((p) => ({
  ...p,
  drill: { ...p.drill, gap: { ...p.drill.gap, accept: p.drill.gap.accept ?? [] }, transform: { ...p.drill.transform, accept: p.drill.transform.accept ?? [] } },
}));
export const MODELS = flat<ModelAnswer>(RAW_PACKS.models);
export const LESSONS = flat<Lesson>(RAW_PACKS.lessons)
  .map((l) => ({ ...l, practice: l.practice.map((i) => ({ ...i, accept: i.accept ?? [] })), exit: l.exit.map((i) => ({ ...i, accept: i.accept ?? [] })) }))
  .sort((a, b) => a.number - b.number);
export const SCENARIOS = flat<ClientScenario>(RAW_PACKS.scenarios);
export const SOURCES = flat<Source>(RAW_PACKS.sources);
export const TIPS = flat<Tip>(RAW_PACKS.tips);

export { BASELINE_SPEAKING, BASELINE_WRITING };

const index = <T extends { id: string }>(items: T[]) => new Map(items.map((i) => [i.id, i]));
const writingById = index([...WRITING, BASELINE_WRITING]);
const speakingById = index([...SPEAKING, BASELINE_SPEAKING]);
const grammarById = index(GRAMMAR);
const accentById = index(ACCENT);
const scenarioById = index(SCENARIOS);

export const getWriting = (id: string) => writingById.get(id) ?? null;
export const getSpeaking = (id: string) => speakingById.get(id) ?? null;
export const getGrammarUnit = (id: string) => grammarById.get(id) ?? null;
export const getAccentUnit = (id: string) => accentById.get(id) ?? null;
export const getScenario = (id: string) => scenarioById.get(id) ?? null;
const readingById = index(READING);
const listeningById = index(LISTENING);
const modelById = index(MODELS);
export const getReading = (id: string) => readingById.get(id) ?? null;
export const getListening = (id: string) => listeningById.get(id) ?? null;
export const getModel = (id: string) => modelById.get(id) ?? null;
const lessonById = index(LESSONS);
export const getLesson = (id: string) => lessonById.get(id) ?? null;
/** Week number to theme, from the syllabus. */
export const WEEK_THEMES = new Map<number, string>(RAW_PACKS.syllabus.map((x) => [x.week, x.theme]));
/** The course outline without the lesson bodies (small enough to pass to client components). */
export const LESSON_REFS = LESSONS.map(({ id, number, title, stage, focus, week, objective }) => ({ id, number, title, stage, focus, week, objective }));
export const modelFor = (writingType: string, stage: number) => MODELS.find((m) => m.writingType === writingType && m.stage === stage) ?? null;

export const PLAN_CONTENT = {
  writing: WRITING,
  speaking: SPEAKING,
  scenarios: SCENARIOS,
  reading: READING,
  listening: LISTENING,
  baselineWriting: BASELINE_WRITING,
  baselineSpeaking: BASELINE_SPEAKING,
};

/**
 * Seed vocabulary in teaching order: the learner's stage first, then later stages, then earlier ones.
 * Within a stage, a fixed round-robin mixes kinds so every session has core words, collocations,
 * academic and client language, phrasal verbs and idioms.
 */
export function vocabTeachingOrder(stage: number): VocabItem[] {
  const bucketOf = (v: VocabItem) => {
    const k = vocabKind(v);
    if (k === "phrasal-verb" || k === "idiom") return k;
    if (v.category === "client") return "client";
    if (v.category === "academic") return "academic";
    return k === "word" ? "word" : "collocation";
  };
  // Two core words and two collocations per round, one of each other kind.
  const ROUND = ["word", "collocation", "academic", "word", "client", "phrasal-verb", "collocation", "idiom"] as const;
  const byStage = (st: number) => {
    const buckets = new Map<string, VocabItem[]>();
    for (const v of VOCAB.filter((x) => x.stage === st).sort((a, b) => (a.id < b.id ? -1 : 1))) {
      const b = bucketOf(v);
      buckets.set(b, [...(buckets.get(b) ?? []), v]);
    }
    const out: VocabItem[] = [];
    let left = [...buckets.values()].reduce((n, l) => n + l.length, 0);
    while (left > 0) {
      for (const b of ROUND) {
        const l = buckets.get(b);
        if (l?.length) {
          out.push(l.shift()!);
          left--;
        }
      }
      // Kinds not in the round (none today) are appended at the end of each pass.
      for (const [b, l] of buckets) {
        if (!(ROUND as readonly string[]).includes(b) && l.length) {
          out.push(l.shift()!);
          left--;
        }
      }
    }
    return out;
  };
  const order = [stage, ...[1, 2, 3, 4].filter((s) => s > stage), ...[1, 2, 3, 4].filter((s) => s < stage)];
  return order.flatMap(byStage);
}
