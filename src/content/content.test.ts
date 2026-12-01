import { describe, expect, it } from "vitest";
import { z } from "zod";
import { generatePlan, type PlanInput } from "@/lib/domain/plan";
import { addDays, dayNumber, weekIndex } from "@/lib/domain/dates";
import { RAW_PACKS } from "./packs";
import { ACCENT, GRAMMAR, LISTENING, MODELS, PHRASES, PLAN_CONTENT, READING, SCENARIOS, SENTENCES, SOURCES, SPEAKING, TIPS, VOCAB, WRITING } from "./index";
import * as S from "./schemas";

function validateAll(name: string, schema: z.ZodType, files: ReadonlyArray<ReadonlyArray<unknown>>) {
  it(`${name}: every item matches the schema`, () => {
    const errors: string[] = [];
    files.flat().forEach((item, i) => {
      const r = schema.safeParse(item);
      if (!r.success) errors.push(`${(item as { id?: string }).id ?? i}: ${r.error.issues[0].path.join(".")} ${r.error.issues[0].message}`);
    });
    expect(errors).toEqual([]);
  });
}

describe("seed content", () => {
  validateAll("writing", S.WritingPrompt, RAW_PACKS.writing);
  validateAll("speaking", S.SpeakingPrompt, RAW_PACKS.speaking);
  validateAll("vocab", S.VocabItem, RAW_PACKS.vocab);
  validateAll("grammar", S.GrammarUnit, RAW_PACKS.grammar);
  validateAll("accent", S.AccentUnit, RAW_PACKS.accent);
  validateAll("phrases", S.ClientPhrase, RAW_PACKS.phrases);
  validateAll("scenarios", S.ClientScenario, RAW_PACKS.scenarios);
  validateAll("sources", S.Source, RAW_PACKS.sources);
  validateAll("tips", S.Tip, RAW_PACKS.tips);

  it("meets the v1 minimums", () => {
    expect(WRITING.length).toBeGreaterThanOrEqual(240);
    for (const s of [1, 2, 3, 4]) expect(WRITING.filter((w) => w.stage === s).length).toBeGreaterThanOrEqual(60);
    expect(SPEAKING.length).toBeGreaterThanOrEqual(240);
    for (const s of [1, 2, 3, 4]) expect(SPEAKING.filter((w) => w.stage === s).length).toBeGreaterThanOrEqual(60);
    expect(VOCAB.length).toBeGreaterThanOrEqual(900);
    expect(VOCAB.filter((v) => v.category === "general").length).toBeGreaterThanOrEqual(450);
    expect(VOCAB.filter((v) => v.category === "academic").length).toBeGreaterThanOrEqual(225);
    expect(VOCAB.filter((v) => v.category === "client").length).toBeGreaterThanOrEqual(225);
    expect(GRAMMAR.length).toBeGreaterThanOrEqual(24);
    expect(ACCENT.length).toBeGreaterThanOrEqual(16);
    expect(PHRASES.length).toBeGreaterThanOrEqual(200);
    expect(new Set(PHRASES.map((p) => p.situation)).size).toBe(15);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(40);
    expect(SOURCES.length).toBeGreaterThanOrEqual(30);
    expect(TIPS.length).toBeGreaterThanOrEqual(60);
  });

  it("ids are unique across all content", () => {
    const ids = [WRITING, SPEAKING, VOCAB, GRAMMAR, ACCENT, PHRASES, SCENARIOS, SOURCES, TIPS].flat().map((x) => x.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dupes).toEqual([]);
  });

  it("vocabulary phrases are unique", () => {
    const keys = VOCAB.map((v) => v.phrase.toLowerCase().replace(/[^a-z ]/g, "").trim());
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  it("every mistake category has a grammar unit", () => {
    for (const c of S.MISTAKE_CATEGORIES) expect(GRAMMAR.some((u) => u.categories.includes(c)), c).toBe(true);
  });

  it("official IELTS practice materials are included and American speakers come first", () => {
    expect(SOURCES.filter((s) => s.kind === "ielts").length).toBeGreaterThanOrEqual(3);
    const firstAudio = SOURCES.filter((s) => s.kind === "podcast" || s.kind === "video").slice(0, 10);
    expect(firstAudio.every((s) => s.accent === "american")).toBe(true);
  });
});

describe("plan generator over real content", () => {
  function simulate(module: "academic" | "general", restWeekday: number, start: string, days: number) {
    const used = new Set<string>();
    const lastUsed = new Map<string, string>();
    const seen: string[] = [];
    let lastWritingTask: { taskId: string; title: string } | null = null;
    for (let n = 0; n < days; n++) {
      const date = addDays(start, n);
      const input: PlanInput = {
        date,
        dayNumber: dayNumber(start, date),
        weekIndex: weekIndex(start, date),
        profile: { daily_minutes: 90, rest_weekday: restWeekday, accent_enabled: true, ielts_module: module },
        stages: { writing: 1, speaking: 1 },
        used,
        lastUsed,
        hasMistakesToReview: n > 0,
        grammarUnitId: GRAMMAR[0].id,
        accentUnitId: ACCENT[0].id,
        rewriteSource: lastWritingTask,
        content: PLAN_CONTENT,
      };
      const plan = generatePlan(input);
      for (const t of plan.tasks) {
        if ((t.track === "writing" || t.track === "speaking" || t.track === "client") && t.content_id && !t.content_id.startsWith("rewrite:")) {
          seen.push(t.content_id);
          used.add(t.content_id);
          lastUsed.set(t.content_id, date);
        }
        if (t.track === "writing") lastWritingTask = t.content_id?.startsWith("rewrite:") ? null : { taskId: `t-${n}`, title: t.title };
      }
    }
    return seen;
  }

  it("12 weeks of plans repeat no prompt (Academic, Sunday rest, from a Monday)", () => {
    const seen = simulate("academic", 0, "2026-11-30", 84);
    expect(seen.length).toBeGreaterThan(100);
    expect(seen.filter((id, i) => seen.indexOf(id) !== i)).toEqual([]);
  });

  it("12 weeks of plans repeat no prompt (General Training, Friday rest, from a Wednesday)", () => {
    const seen = simulate("general", 5, "2026-12-02", 84);
    expect(seen.filter((id, i) => seen.indexOf(id) !== i)).toEqual([]);
  });
});

describe("in-app library content", () => {
  validateAll("reading", S.ReadingArticle, RAW_PACKS.reading);
  validateAll("listening", S.ListeningItem, RAW_PACKS.listening);
  validateAll("sentences", S.SentencePattern, RAW_PACKS.sentences);
  validateAll("models", S.ModelAnswer, RAW_PACKS.models);

  it("meets the library minimums", () => {
    for (const s of [1, 2, 3, 4]) {
      expect(READING.filter((r) => r.stage === s).length, `reading stage ${s}`).toBeGreaterThanOrEqual(20);
      expect(LISTENING.filter((l) => l.stage === s).length, `listening stage ${s}`).toBeGreaterThanOrEqual(12);
    }
    expect(SENTENCES.length).toBeGreaterThanOrEqual(300);
    for (const f of S.SENTENCE_FUNCTIONS) expect(SENTENCES.filter((p) => p.function === f).length, f).toBeGreaterThanOrEqual(10);
    expect(MODELS.length).toBe(20);
  });

  it("library ids are unique, also against the rest of the content", () => {
    const ids = [READING, LISTENING, SENTENCES, MODELS, WRITING, SPEAKING, VOCAB, GRAMMAR, ACCENT, PHRASES, SCENARIOS, SOURCES, TIPS].flat().map((x) => x.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("every glossary vocabId points to a real vocabulary item", () => {
    const vocabIds = new Set(VOCAB.map((v) => v.id));
    const bad = [...READING, ...LISTENING].flatMap((x) => x.glossary.filter((g) => g.vocabId && !vocabIds.has(g.vocabId)).map((g) => `${x.id}:${g.vocabId}`));
    expect(bad).toEqual([]);
  });

  it("every model answer answers a real prompt of its type and stage, inside its word range", () => {
    for (const m of MODELS) {
      const p = WRITING.find((w) => w.id === m.promptId);
      expect(p, m.id).toBeDefined();
      expect(p!.type, m.id).toBe(m.writingType);
      expect(p!.stage, m.id).toBe(m.stage);
      expect(m.wordCount, `${m.id} words`).toBeGreaterThanOrEqual(p!.wordRange[0]);
      expect(m.wordCount, `${m.id} words`).toBeLessThanOrEqual(Math.round(p!.wordRange[1] * 1.1));
    }
    for (const s of [1, 2, 3, 4]) for (const t of S.WRITING_TYPES) expect(MODELS.some((m) => m.stage === s && m.writingType === t), `${t} s${s}`).toBe(true);
  });

  it("sentence drills mark their own answers as correct", async () => {
    const { isCorrectAnswer } = await import("@/lib/domain/answers");
    for (const p of SENTENCES) {
      expect(isCorrectAnswer(p.drill.gap.answer, p.drill.gap.answer, p.drill.gap.accept), p.id).toBe(true);
      expect(isCorrectAnswer(p.drill.transform.answer, p.drill.transform.answer, p.drill.transform.accept), p.id).toBe(true);
      const words = p.drill.unscramble.trim().split(/\s+/).length;
      expect(words, `${p.id} unscramble length`).toBeGreaterThanOrEqual(4);
      expect(words, `${p.id} unscramble length`).toBeLessThanOrEqual(20);
    }
  });
});
