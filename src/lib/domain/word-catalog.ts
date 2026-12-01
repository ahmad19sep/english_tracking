import { vocabCefr, vocabKind, type ClientPhrase, type Stage, type VocabItem } from "@/content/schemas";

export type WordCategory = VocabItem["category"];
export type WordRegister = VocabItem["register"];
/** What kind of entry it is, as a learner thinks of it (the Lists on the Words screen). */
export type WordType = "word" | "collocation" | "phrasal-verb" | "idiom" | "client-phrase";
export type WordCefr = "B2" | "C1" | "C2";
export const WORD_TYPES: WordType[] = ["word", "collocation", "phrasal-verb", "idiom", "client-phrase"];
export const WORD_TYPE_LABEL: Record<WordType, string> = {
  word: "Core words",
  collocation: "Collocations",
  "phrasal-verb": "Phrasal verbs",
  idiom: "Idioms",
  "client-phrase": "Client phrases",
};

type CatalogBase = {
  id: string;
  phrase: string;
  type: WordType;
  cefr: WordCefr | null;
  category: WordCategory;
  tags: string[];
  searchText: string;
};

export type VocabCatalogEntry = CatalogBase & {
  kind: "vocab";
  stage: Stage;
  register: WordRegister;
  item: VocabItem;
};

export type ClientPhraseCatalogEntry = CatalogBase & {
  kind: "client_phrase";
  category: "client";
  stage: null;
  register: null;
  item: ClientPhrase;
};

export type WordCatalogEntry = VocabCatalogEntry | ClientPhraseCatalogEntry;

export type WordCatalogFilters = {
  query?: string;
  category?: WordCategory;
  stage?: Stage;
  tag?: string;
  register?: WordRegister;
  type?: WordType;
  cefr?: WordCefr;
};

export type WordFacet<T extends string | number> = {
  value: T;
  count: number;
};

export type WordCatalogFacets = {
  categories: WordFacet<WordCategory>[];
  stages: WordFacet<Stage>[];
  tags: WordFacet<string>[];
  registers: WordFacet<WordRegister>[];
  types: WordFacet<WordType>[];
  cefrs: WordFacet<WordCefr>[];
};

const CATEGORY_ORDER: WordCategory[] = ["general", "academic", "client"];
const STAGE_ORDER: Stage[] = [1, 2, 3, 4];
const REGISTER_ORDER: WordRegister[] = ["neutral", "formal", "informal", "academic", "business"];

function normalize(value: string) {
  return value.trim().toLocaleLowerCase("en-US").replace(/\s+/g, " ");
}

function compareText(a: string, b: string) {
  return a.localeCompare(b, "en-US", { sensitivity: "base" });
}

function vocabSearchText(item: VocabItem) {
  return normalize(
    [
      item.phrase,
      item.pos,
      item.meaning,
      item.ipa,
      item.collocations.join(" "),
      item.examples.join(" "),
      item.cloze,
      item.clozeAnswer,
      item.register,
      item.commonMistake,
      item.tags.join(" "),
    ].join(" "),
  );
}

function clientPhraseSearchText(item: ClientPhrase) {
  return normalize([item.phrase, item.example, item.situation.replaceAll("-", " "), item.tone].join(" "));
}

/**
 * Builds one server-side catalog from the two existing learning-content shapes.
 * Client phrases use their situation as a topic tag; they intentionally have no
 * stage or register because the source content does not claim either one.
 */
export function buildWordCatalog(vocab: readonly VocabItem[], phrases: readonly ClientPhrase[]): WordCatalogEntry[] {
  const entries: WordCatalogEntry[] = [
    ...vocab.map(
      (item): VocabCatalogEntry => ({
        kind: "vocab",
        id: item.id,
        phrase: item.phrase,
        type: vocabKind(item),
        cefr: vocabCefr(item),
        category: item.category,
        stage: item.stage,
        register: item.register,
        tags: [...item.tags],
        searchText: vocabSearchText(item),
        item,
      }),
    ),
    ...phrases.map(
      (item): ClientPhraseCatalogEntry => ({
        kind: "client_phrase",
        id: item.id,
        phrase: item.phrase,
        type: "client-phrase",
        cefr: null,
        category: "client",
        stage: null,
        register: null,
        tags: [item.situation],
        searchText: clientPhraseSearchText(item),
        item,
      }),
    ),
  ];

  return entries.sort((a, b) => compareText(a.phrase, b.phrase) || compareText(a.id, b.id));
}

/** Applies all active filters with AND semantics while preserving catalog order. */
export function filterWordCatalog(entries: readonly WordCatalogEntry[], filters: WordCatalogFilters): WordCatalogEntry[] {
  const query = normalize(filters.query ?? "");
  const tag = normalize(filters.tag ?? "");

  return entries.filter((entry) => {
    if (query && !entry.searchText.includes(query)) return false;
    if (filters.category && entry.category !== filters.category) return false;
    if (filters.stage && entry.stage !== filters.stage) return false;
    if (tag && !entry.tags.some((value) => normalize(value) === tag)) return false;
    if (filters.register && entry.register !== filters.register) return false;
    if (filters.type && entry.type !== filters.type) return false;
    if (filters.cefr && entry.cefr !== filters.cefr) return false;
    return true;
  });
}

function orderedFacets<T extends string | number>(values: readonly T[], order: readonly T[]): WordFacet<T>[] {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return order.flatMap((value) => {
    const count = counts.get(value);
    return count ? [{ value, count }] : [];
  });
}

function tagFacets(entries: readonly WordCatalogEntry[]): WordFacet<string>[] {
  const tags = new Map<string, WordFacet<string>>();
  for (const entry of entries) {
    for (const value of entry.tags) {
      const key = normalize(value);
      const current = tags.get(key);
      if (current) current.count++;
      else tags.set(key, { value, count: 1 });
    }
  }
  return [...tags.values()].sort((a, b) => compareText(a.value, b.value));
}

/** Returns deterministic filter options and their total catalog counts. */
export function wordCatalogFacets(entries: readonly WordCatalogEntry[]): WordCatalogFacets {
  return {
    categories: orderedFacets(
      entries.map((entry) => entry.category),
      CATEGORY_ORDER,
    ),
    stages: orderedFacets(
      entries.flatMap((entry) => (entry.stage ? [entry.stage] : [])),
      STAGE_ORDER,
    ),
    tags: tagFacets(entries),
    registers: orderedFacets(
      entries.flatMap((entry) => (entry.register ? [entry.register] : [])),
      REGISTER_ORDER,
    ),
    types: orderedFacets(
      entries.map((entry) => entry.type),
      WORD_TYPES,
    ),
    cefrs: orderedFacets(
      entries.flatMap((entry) => (entry.cefr ? [entry.cefr] : [])),
      ["B2", "C1", "C2"] as WordCefr[],
    ),
  };
}

/**
 * Word of the day: the same item all day on every device. Picks from core words and collocations
 * at the learner's level (falls back to all vocabulary). Deterministic by local date.
 */
export function wordOfTheDay(entries: readonly WordCatalogEntry[], localDate: string, cefr?: WordCefr): WordCatalogEntry | null {
  const vocab = entries.filter((e) => e.kind === "vocab" && (e.type === "word" || e.type === "collocation"));
  const pool = cefr ? vocab.filter((e) => e.cefr === cefr) : vocab;
  const list = pool.length ? pool : vocab;
  if (!list.length) return null;
  let h = 0;
  for (const c of localDate) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return list[Math.abs(h) % list.length];
}

/** Learned / total per list, for the progress shown on each list chip. */
export function listProgress(entries: readonly WordCatalogEntry[], learnedIds: ReadonlySet<string>) {
  const out = new Map<WordType, { total: number; learned: number }>();
  for (const t of WORD_TYPES) out.set(t, { total: 0, learned: 0 });
  for (const e of entries) {
    const p = out.get(e.type)!;
    p.total++;
    if (learnedIds.has(e.id)) p.learned++;
  }
  return out;
}
