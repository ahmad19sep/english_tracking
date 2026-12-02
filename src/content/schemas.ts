import { z } from "zod";

/**
 * Zod schemas for every kind of seed content in /content.
 * The content test (src/content/content.test.ts) validates every pack against these.
 */

export const MISTAKE_CATEGORIES = [
  "articles",
  "tense",
  "prepositions",
  "agreement",
  "word_order",
  "word_choice",
  "collocation",
  "word_form",
  "punctuation",
  "spelling",
  "sentence_structure",
  "linking",
  "register",
  "other",
] as const;
export const MistakeCategory = z.enum(MISTAKE_CATEGORIES);
export type MistakeCategory = z.infer<typeof MistakeCategory>;

export const Stage = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
export type Stage = z.infer<typeof Stage>;

const Id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "ids are lowercase kebab-case");
const NonEmpty = z.string().trim().min(1);
const Phrases3 = z.array(NonEmpty).length(3);

// ---------- Writing ----------
export const WRITING_TYPES = [
  "opinion",
  "client_email",
  "ielts_task2",
  "ielts_task1_academic",
  "ielts_task1_gt",
] as const;
export const WritingType = z.enum(WRITING_TYPES);
export type WritingType = z.infer<typeof WritingType>;

export const ChartData = z
  .object({
    kind: z.enum(["bar", "line", "pie"]),
    title: NonEmpty,
    unit: z.string(), // e.g. "%", "millions", "" for plain counts
    xLabel: z.string().optional(),
    yLabel: z.string().optional(),
    categories: z.array(NonEmpty).min(2).max(12),
    series: z
      .array(z.object({ name: NonEmpty, values: z.array(z.number()) }))
      .min(1)
      .max(5),
  })
  .superRefine((c, ctx) => {
    for (const s of c.series) {
      if (s.values.length !== c.categories.length) {
        ctx.addIssue({ code: "custom", message: `series "${s.name}" length must equal categories length` });
      }
    }
    if (c.kind === "pie" && c.series.length !== 1) {
      ctx.addIssue({ code: "custom", message: "pie charts have exactly one series" });
    }
  });
export type ChartData = z.infer<typeof ChartData>;

export const WritingPrompt = z
  .object({
    id: Id,
    stage: Stage,
    type: WritingType,
    topic: NonEmpty, // short tag, e.g. "technology"
    title: NonEmpty, // short card title
    prompt: NonEmpty, // full task instructions shown to the learner
    wordRange: z.tuple([z.number().int().positive(), z.number().int().positive()]),
    timeLimitMin: z.number().int().positive().nullable(),
    usefulPhrases: Phrases3,
    chart: ChartData.optional(),
  })
  .superRefine((w, ctx) => {
    if (w.type === "ielts_task1_academic" && !w.chart) {
      ctx.addIssue({ code: "custom", message: "Academic Task 1 needs chart data" });
    }
    if (w.wordRange[0] > w.wordRange[1]) ctx.addIssue({ code: "custom", message: "wordRange min > max" });
  });
export type WritingPrompt = z.infer<typeof WritingPrompt>;

// ---------- Speaking ----------
export const SPEAKING_TYPES = ["part1", "part2", "part3", "retell", "mock"] as const;
export const SpeakingType = z.enum(SPEAKING_TYPES);
export type SpeakingType = z.infer<typeof SpeakingType>;

export const CueCard = z.object({
  topic: NonEmpty, // "Describe a skill you learned as an adult."
  bullets: z.array(NonEmpty).min(3).max(4), // "You should say: ..."
  closing: NonEmpty, // "and explain why it was useful to you."
});

export const SpeakingPrompt = z
  .object({
    id: Id,
    stage: Stage,
    type: SpeakingType,
    topic: NonEmpty,
    title: NonEmpty,
    instructions: NonEmpty, // one or two simple sentences on what to do
    questions: z.array(NonEmpty).default([]), // part1 / part3 / retell guide questions / mock part 1
    cueCard: CueCard.optional(), // part2 and mock
    followUp: z.array(NonEmpty).default([]), // mock part 3 questions
    prepSeconds: z.number().int().min(0),
    speakingSeconds: z.number().int().positive(),
    usefulPhrases: Phrases3,
  })
  .superRefine((s, ctx) => {
    if ((s.type === "part2" || s.type === "mock") && !s.cueCard) {
      ctx.addIssue({ code: "custom", message: `${s.type} needs a cueCard` });
    }
    if ((s.type === "part1" || s.type === "part3") && s.questions.length < 4) {
      ctx.addIssue({ code: "custom", message: `${s.type} needs 4+ questions` });
    }
    if (s.type === "mock" && (s.questions.length < 4 || s.followUp.length < 4)) {
      ctx.addIssue({ code: "custom", message: "mock needs 4+ part 1 questions and 4+ follow-up questions" });
    }
  });
export type SpeakingPrompt = z.infer<typeof SpeakingPrompt>;

// ---------- Vocabulary ----------
export const VOCAB_CATEGORIES = ["general", "academic", "client"] as const;
export const VOCAB_KINDS = ["word", "collocation", "phrasal-verb", "idiom"] as const;
export type VocabKind = (typeof VOCAB_KINDS)[number];
export const Register = z.enum(["neutral", "formal", "informal", "academic", "business"]);
export const VocabItem = z
  .object({
    id: Id,
    category: z.enum(VOCAB_CATEGORIES),
    stage: Stage,
    phrase: NonEmpty,
    pos: NonEmpty, // "verb phrase", "noun", "adjective + noun", "idiom" ...
    meaning: NonEmpty, // simple English
    ipa: z.string().regex(/^\/.+\/$/, "IPA must be wrapped in slashes"),
    collocations: z.array(NonEmpty).min(3).max(5),
    examples: z.array(NonEmpty).length(2),
    cloze: z.string().includes("____"), // a NEW sentence with the phrase replaced by ____
    clozeAnswer: NonEmpty, // the exact words that fill the gap
    register: Register,
    commonMistake: NonEmpty,
    tags: z.array(NonEmpty).min(1),
    // Learner-dictionary fields. Optional so older packs stay valid; new packs fill them.
    kind: z.enum(VOCAB_KINDS).optional(), // derived for older items (see vocabKind)
    cefr: z.enum(["B2", "C1", "C2"]).optional(), // derived from stage for older items (see vocabCefr)
    family: z.array(NonEmpty).max(8).optional(), // "decide (verb)", "decision (noun)", "decisive (adjective)"
    synonyms: z.array(NonEmpty).max(6).optional(),
    opposites: z.array(NonEmpty).max(4).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "word" && v.phrase.trim().includes(" ") && !/^(a|an|the|to) /i.test(v.phrase.trim()))
      ctx.addIssue({ code: "custom", path: ["phrase"], message: 'a "word" item is one word (the partners go in collocations)' });
    if (v.kind === "word" && (!v.family || v.family.length === 0))
      ctx.addIssue({ code: "custom", path: ["family"], message: "core words need their word family" });
  });
export type VocabItem = z.infer<typeof VocabItem>;

/** Kind of item for older packs that do not say: from the part of speech and shape. */
export function vocabKind(v: Pick<VocabItem, "kind" | "pos" | "phrase">): VocabKind {
  if (v.kind) return v.kind;
  if (/phrasal/i.test(v.pos)) return "phrasal-verb";
  if (/idiom/i.test(v.pos)) return "idiom";
  if (!v.phrase.trim().includes(" ")) return "word";
  return "collocation";
}

/** CEFR level for older packs that do not say: stage 1 = B2, stages 2-3 = C1, stage 4 = C2. */
export function vocabCefr(v: Pick<VocabItem, "cefr" | "stage">): "B2" | "C1" | "C2" {
  return v.cefr ?? (v.stage === 1 ? "B2" : v.stage === 4 ? "C2" : "C1");
}

// ---------- Grammar ----------
export const GrammarItem = z
  .object({
    id: Id,
    kind: z.enum(["mc", "gap", "correct"]),
    prompt: NonEmpty, // mc/gap: sentence with ____ ; correct: a sentence with one error
    options: z.array(NonEmpty).optional(), // mc only, 3-4 options
    answer: NonEmpty, // mc: the option text; gap: the missing words; correct: the full corrected sentence
    accept: z.array(NonEmpty).default([]), // other accepted answers
    explanation: NonEmpty, // one line
  })
  .superRefine((g, ctx) => {
    if (g.kind === "mc") {
      if (!g.options || g.options.length < 3) ctx.addIssue({ code: "custom", message: "mc needs 3+ options" });
      else if (!g.options.includes(g.answer)) ctx.addIssue({ code: "custom", message: "mc answer must be one of options" });
    }
    if ((g.kind === "mc" || g.kind === "gap") && !g.prompt.includes("____")) {
      ctx.addIssue({ code: "custom", message: `${g.kind} prompt needs ____` });
    }
  });
export type GrammarItem = z.infer<typeof GrammarItem>;

export const GrammarUnit = z.object({
  id: Id,
  order: z.number().int().min(1),
  title: NonEmpty,
  categories: z.array(MistakeCategory).min(1), // which Mistake Bank categories this unit fixes
  rule: NonEmpty, // simple English, 2-5 short sentences
  examples: z.array(NonEmpty).length(3),
  typicalError: z.object({ wrong: NonEmpty, right: NonEmpty, why: NonEmpty }),
  items: z.array(GrammarItem).length(10),
});
export type GrammarUnit = z.infer<typeof GrammarUnit>;

// ---------- Course: the daily lesson ----------
/** Each lesson has one focus. A week of five lessons covers all five. */
export const LESSON_FOCUS = ["grammar", "function", "vocabulary", "ielts", "speech"] as const;
export type LessonFocus = (typeof LESSON_FOCUS)[number];

/**
 * Outside resources are structured, and the app builds the link. A lesson can never carry a
 * made-up URL: YouTube and YouGlish links are searches, dictionary links are entries, and
 * `source` points at a vetted entry in sources.json.
 */
export const LessonResource = z.discriminatedUnion("type", [
  z.object({ type: z.literal("youtube"), label: NonEmpty, query: NonEmpty }),
  z.object({ type: z.literal("dictionary"), label: NonEmpty, word: NonEmpty }),
  z.object({ type: z.literal("youglish"), label: NonEmpty, phrase: NonEmpty }),
  z.object({ type: z.literal("source"), label: NonEmpty, id: Id }),
]);
export type LessonResource = z.infer<typeof LessonResource>;

export const Lesson = z
  .object({
    id: Id, // "lesson-001"
    number: z.number().int().min(1),
    week: z.number().int().min(1),
    stage: Stage,
    focus: z.enum(LESSON_FOCUS),
    title: NonEmpty,
    objective: NonEmpty, // "By the end of this lesson you can ..."
    why: NonEmpty, // why it matters at C1-C2, in IELTS or with clients
    warmup: NonEmpty, // a question to think about before the lesson
    teach: z
      .array(z.object({ heading: NonEmpty, body: z.string().trim().min(40).max(900) }))
      .min(2)
      .max(4),
    examples: z.array(z.object({ text: NonEmpty, note: NonEmpty.optional() })).min(4).max(6),
    language: z.array(z.object({ phrase: NonEmpty, meaning: NonEmpty, example: NonEmpty })).min(5).max(8),
    mistakes: z.array(z.object({ wrong: NonEmpty, right: NonEmpty, why: NonEmpty })).min(2).max(3),
    practice: z.array(GrammarItem).length(8),
    produce: z.object({ mode: z.enum(["write", "say"]), task: NonEmpty, sentences: z.number().int().min(3).max(6) }),
    exit: z.array(GrammarItem).length(3), // the exit ticket; tomorrow's revision asks these again
    resources: z.array(LessonResource).min(2).max(3),
    homework: NonEmpty, // one small real-world task for the rest of the day
  })
  .superRefine((l, ctx) => {
    if (l.id !== `lesson-${String(l.number).padStart(3, "0")}`) ctx.addIssue({ code: "custom", message: "id must be lesson-NNN matching number" });
    const ids = [...l.practice, ...l.exit].map((i) => i.id);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", message: "item ids must be unique within a lesson" });
  });
export type Lesson = z.infer<typeof Lesson>;

// ---------- Accent ----------
export const AccentUnit = z.object({
  id: Id,
  order: z.number().int().min(1),
  title: NonEmpty,
  focus: NonEmpty, // the sound or pattern, e.g. "/r/ after vowels"
  howTo: z.array(NonEmpty).min(2).max(6), // steps, simple English
  words: z.array(NonEmpty).length(12),
  minimalPairs: z.array(z.tuple([NonEmpty, NonEmpty])).length(6),
  sentences: z.array(NonEmpty).length(5),
  commonError: NonEmpty,
});
export type AccentUnit = z.infer<typeof AccentUnit>;

// ---------- Client English ----------
export const CLIENT_SITUATIONS = [
  "opening-a-call",
  "small-talk",
  "understanding-requirements",
  "clarifying-questions",
  "estimates-and-timelines",
  "pushing-back-politely",
  "saying-no",
  "scope-creep",
  "progress-reports",
  "bad-news-and-delays",
  "complaints",
  "negotiating-price",
  "asking-for-payment",
  "asking-for-feedback",
  "closing-and-following-up",
] as const;
export const ClientSituation = z.enum(CLIENT_SITUATIONS);
export type ClientSituation = z.infer<typeof ClientSituation>;

export const ClientPhrase = z.object({
  id: Id,
  situation: ClientSituation,
  phrase: NonEmpty,
  tone: z.enum(["neutral", "warm", "firm"]),
  example: NonEmpty,
});
export type ClientPhrase = z.infer<typeof ClientPhrase>;

export const ClientScenario = z.object({
  id: Id,
  stage: Stage,
  situation: ClientSituation,
  title: NonEmpty,
  context: NonEmpty, // the situation card, 2-4 sentences
  goal: NonEmpty, // what the learner must achieve
  clientPersonality: NonEmpty,
  difficulty: z.enum(["easy", "medium", "hard", "expert"]),
  usefulPhrases: z.array(NonEmpty).length(6),
});
export type ClientScenario = z.infer<typeof ClientScenario>;

// ---------- Reading ----------
export const ReadingQuestion = z
  .object({
    q: NonEmpty,
    options: z.array(NonEmpty).length(4),
    answer: NonEmpty,
    explanation: NonEmpty,
  })
  .superRefine((question, ctx) => {
    if (!question.options.includes(question.answer)) {
      ctx.addIssue({ code: "custom", path: ["answer"], message: "answer must be one of the four options" });
    }
    if (new Set(question.options).size !== question.options.length) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "options must be unique" });
    }
  });
export type ReadingQuestion = z.infer<typeof ReadingQuestion>;

export const ReadingArticle = z
  .object({
    id: Id,
    stage: Stage,
    topic: NonEmpty,
    title: NonEmpty,
    dek: NonEmpty,
    body: z.array(NonEmpty).min(5).max(24),
    wordCount: z.number().int().positive(),
    glossary: z
      .array(
        z.object({
          phrase: NonEmpty,
          meaning: NonEmpty,
          vocabId: Id.optional(),
        }),
      )
      .min(5)
      .max(12),
    questions: z.array(ReadingQuestion).length(5),
    discussion: z.array(NonEmpty).length(3),
    usefulPhrases: z.array(NonEmpty).length(5),
  })
  .superRefine((article, ctx) => {
    const actual = article.body.join(" ").trim().split(/\s+/).filter(Boolean).length;
    if (article.wordCount !== actual) {
      ctx.addIssue({ code: "custom", path: ["wordCount"], message: `wordCount is ${article.wordCount}; body contains ${actual}` });
    }
    const ranges: Record<Stage, readonly [number, number]> = {
      1: [400, 650],
      2: [550, 850],
      3: [750, 1100],
      4: [950, 1400],
    };
    const [min, max] = ranges[article.stage];
    if (actual < min || actual > max) {
      ctx.addIssue({ code: "custom", path: ["body"], message: `stage ${article.stage} articles need ${min}-${max} words` });
    }
    const phrases = article.glossary.map((entry) => entry.phrase.toLowerCase());
    if (new Set(phrases).size !== phrases.length) {
      ctx.addIssue({ code: "custom", path: ["glossary"], message: "glossary phrases must be unique" });
    }
    const text = article.body.join(" ").toLowerCase();
    article.glossary.forEach((g, i) => {
      if (!text.includes(g.phrase.toLowerCase())) {
        ctx.addIssue({ code: "custom", path: ["glossary", i, "phrase"], message: `glossary phrase "${g.phrase}" must appear in the body exactly as written` });
      }
    });
  });
export type ReadingArticle = z.infer<typeof ReadingArticle>;

// ---------- Listening (in-app, read aloud by the browser's en-US voices) ----------
export const ListeningItem = z
  .object({
    id: Id,
    stage: Stage,
    kind: z.enum(["dialogue", "talk"]),
    topic: NonEmpty,
    title: NonEmpty,
    setting: NonEmpty, // one sentence: who is talking, where, why
    speakers: z
      .array(z.object({ id: z.string().regex(/^[A-Z]$/), name: NonEmpty, role: NonEmpty, voice: z.enum(["female", "male"]) }))
      .min(1)
      .max(3),
    lines: z.array(z.object({ speaker: z.string().regex(/^[A-Z]$/), text: NonEmpty })).min(6).max(40),
    glossary: z.array(z.object({ phrase: NonEmpty, meaning: NonEmpty, vocabId: Id.optional() })).min(4).max(10),
    questions: z.array(ReadingQuestion).length(5),
    dictation: z.array(NonEmpty).length(3), // sentences copied exactly from the lines
  })
  .superRefine((l, ctx) => {
    const ids = new Set(l.speakers.map((s) => s.id));
    if (l.kind === "talk" && l.speakers.length !== 1) ctx.addIssue({ code: "custom", path: ["speakers"], message: "a talk has exactly one speaker" });
    if (l.kind === "dialogue" && l.speakers.length < 2) ctx.addIssue({ code: "custom", path: ["speakers"], message: "a dialogue has 2-3 speakers" });
    l.lines.forEach((line, i) => {
      if (!ids.has(line.speaker)) ctx.addIssue({ code: "custom", path: ["lines", i, "speaker"], message: `unknown speaker ${line.speaker}` });
    });
    const words = l.lines.map((x) => x.text).join(" ").trim().split(/\s+/).filter(Boolean).length;
    const ranges: Record<Stage, readonly [number, number]> = { 1: [180, 380], 2: [280, 480], 3: [380, 620], 4: [480, 780] };
    const [min, max] = ranges[l.stage];
    if (words < min || words > max) ctx.addIssue({ code: "custom", path: ["lines"], message: `stage ${l.stage} listening needs ${min}-${max} words; has ${words}` });
    const all = l.lines.map((x) => x.text).join(" ");
    l.dictation.forEach((d, i) => {
      if (!all.includes(d)) ctx.addIssue({ code: "custom", path: ["dictation", i], message: "dictation sentence must be copied exactly from a line" });
    });
    l.glossary.forEach((g, i) => {
      if (!all.toLowerCase().includes(g.phrase.toLowerCase()))
        ctx.addIssue({ code: "custom", path: ["glossary", i, "phrase"], message: `glossary phrase "${g.phrase}" must appear in the lines` });
    });
  });
export type ListeningItem = z.infer<typeof ListeningItem>;

// ---------- Sentence bank ----------
export const SENTENCE_FUNCTIONS = [
  "giving-opinion",
  "agreeing",
  "disagreeing",
  "conceding",
  "contrasting",
  "adding",
  "cause",
  "result",
  "examples",
  "emphasis",
  "hedging",
  "sequencing",
  "describing-trends",
  "comparing-data",
  "describing-a-process",
  "concluding",
  "email-opening",
  "email-requests",
  "email-follow-up",
  "email-closing",
  "bad-news",
  "meetings-and-calls",
  "clarifying",
  "persuading",
] as const;
export const SentenceFunction = z.enum(SENTENCE_FUNCTIONS);
export type SentenceFunction = z.infer<typeof SentenceFunction>;

export const SentencePattern = z.object({
  id: Id,
  function: SentenceFunction,
  stage: Stage,
  register: Register,
  pattern: NonEmpty, // reusable frame with ___ for the slots, e.g. "Not only ___, but ___ as well."
  use: NonEmpty, // when to use it, simple English
  examples: z.array(NonEmpty).length(3),
  note: NonEmpty, // common mistake or usage note
  drill: z.object({
    unscramble: NonEmpty, // one natural sentence using the pattern, 6-16 words; the app shuffles its words
    gap: z.object({ prompt: z.string().includes("____"), answer: NonEmpty, accept: z.array(NonEmpty).default([]) }),
    transform: z.object({
      instruction: NonEmpty, // e.g. "Make it more formal using the pattern."
      prompt: NonEmpty, // the plain sentence to rewrite
      answer: NonEmpty,
      accept: z.array(NonEmpty).default([]),
    }),
  }),
});
export type SentencePattern = z.infer<typeof SentencePattern>;

// ---------- Model answers ----------
export const ModelAnswer = z
  .object({
    id: Id,
    writingType: WritingType,
    stage: Stage,
    promptId: Id, // the WritingPrompt this answers
    paragraphs: z.array(NonEmpty).min(1).max(8),
    wordCount: z.number().int().positive(),
    notes: z
      .array(z.object({ label: z.enum(["Structure", "Linking", "Vocabulary", "Grammar", "Tone", "Task"]), text: NonEmpty }))
      .min(4)
      .max(6),
    keyPhrases: z.array(NonEmpty).length(5),
  })
  .superRefine((m, ctx) => {
    const actual = m.paragraphs.join(" ").trim().split(/\s+/).filter(Boolean).length;
    if (m.wordCount !== actual) ctx.addIssue({ code: "custom", path: ["wordCount"], message: `wordCount is ${m.wordCount}; paragraphs contain ${actual}` });
    const text = m.paragraphs.join(" ").toLowerCase();
    m.keyPhrases.forEach((k, i) => {
      if (!text.includes(k.toLowerCase())) ctx.addIssue({ code: "custom", path: ["keyPhrases", i], message: `key phrase "${k}" must appear in the answer` });
    });
  });
export type ModelAnswer = z.infer<typeof ModelAnswer>;

// ---------- Sources and tips ----------
export const Source = z.object({
  id: Id,
  name: NonEmpty,
  kind: z.enum(["podcast", "video", "article", "news", "ielts"]),
  skill: z.enum(["listening", "reading", "both"]),
  accent: z.enum(["american", "british", "mixed", "none"]),
  level: z.enum(["B2+", "C1", "C2"]),
  why: NonEmpty,
  url: z.url(),
});
export type Source = z.infer<typeof Source>;

export const TIP_CRITERIA = ["task", "coherence", "vocabulary", "grammar", "fluency", "clarity", "tone"] as const;
export const Tip = z.object({
  id: Id,
  trigger: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("criterion"), key: z.enum(TIP_CRITERIA) }),
    z.object({ kind: z.literal("category"), key: MistakeCategory }),
    z.object({ kind: z.literal("general") }),
  ]),
  message: NonEmpty,
});
export type Tip = z.infer<typeof Tip>;
