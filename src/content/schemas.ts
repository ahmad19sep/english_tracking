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
  });
export type VocabItem = z.infer<typeof VocabItem>;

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
  });
export type ReadingArticle = z.infer<typeof ReadingArticle>;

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
