import { describe, expect, it } from "vitest";
import type { Lesson } from "@/content/schemas";
import { buildReview, buildRevision, lessonScore, lessonsForReview, lessonToRevise, nextLesson, produceCheckPrompt, resourceUrl, weekEarlier } from "./lessons";

function lesson(n: number): Lesson {
  const id = `lesson-${String(n).padStart(3, "0")}`;
  const item = (k: string) => ({ id: `l${n}-${k}`, kind: "gap" as const, prompt: `Item ${k} ____.`, answer: "x", accept: [], explanation: "Because." });
  return {
    id,
    number: n,
    week: Math.ceil(n / 5),
    stage: 1,
    focus: "grammar",
    title: `Lesson ${n}`,
    objective: "By the end you can do it.",
    why: "It matters.",
    warmup: "Think.",
    teach: [],
    examples: [],
    language: Array.from({ length: 7 }, (_, i) => ({ phrase: `phrase ${n}.${i + 1}`, meaning: "m", example: "e" })),
    mistakes: [],
    practice: Array.from({ length: 8 }, (_, i) => item(`p${i + 1}`)),
    produce: { mode: "write", task: "Write about your week.", sentences: 4 },
    exit: [item("e1"), item("e2"), item("e3")],
    resources: [],
    homework: "Notice it.",
  };
}

const done = (n: number, date: string, at = `${date}T10:00:00Z`) => ({ lessonId: `lesson-${String(n).padStart(3, "0")}`, localDate: date, createdAt: at });

describe("nextLesson", () => {
  const all = [3, 1, 2].map((n) => ({ id: `lesson-00${n}`, number: n }));
  it("is the lowest-numbered lesson not finished, so a missed day never skips one", () => {
    expect(nextLesson(all, new Set())?.number).toBe(1);
    expect(nextLesson(all, new Set(["lesson-001"]))?.number).toBe(2);
    expect(nextLesson(all, new Set(["lesson-001", "lesson-003"]))?.number).toBe(2);
    expect(nextLesson(all, new Set(["lesson-001", "lesson-002", "lesson-003"]))).toBeNull();
  });
});

describe("lessonToRevise", () => {
  it("is the last finished lesson, marked as yesterday's when it was", () => {
    const r = lessonToRevise([done(1, "2026-12-01"), done(2, "2026-12-02")], new Set(), "2026-12-03");
    expect(r).toMatchObject({ lessonId: "lesson-002", yesterday: true });
  });
  it("after a gap it is still the last lesson, not called yesterday's", () => {
    expect(lessonToRevise([done(2, "2026-11-28")], new Set(), "2026-12-03")).toMatchObject({ lessonId: "lesson-002", yesterday: false });
  });
  it("nothing to revise: no lessons, finished today, or already revised", () => {
    expect(lessonToRevise([], new Set(), "2026-12-03")).toBeNull();
    expect(lessonToRevise([done(3, "2026-12-03")], new Set(), "2026-12-03")).toBeNull();
    expect(lessonToRevise([done(2, "2026-12-02")], new Set(["lesson-002"]), "2026-12-03")).toBeNull();
  });
});

describe("lessonsForReview", () => {
  const five = [1, 2, 3, 4, 5, 6].map((n) => done(n, `2026-12-0${n}`));
  it("takes the newest five finished since the last review", () => {
    expect(lessonsForReview(five, null)).toEqual(["lesson-002", "lesson-003", "lesson-004", "lesson-005", "lesson-006"]);
    expect(lessonsForReview(five, "2026-12-03T23:00:00Z")).toEqual(["lesson-004", "lesson-005", "lesson-006"]);
  });
  it("with fewer than two new lessons, reviews the last five; with fewer than two in total, none", () => {
    expect(lessonsForReview(five, "2026-12-05T23:00:00Z")).toHaveLength(5);
    expect(lessonsForReview([done(1, "2026-12-01")], null)).toBeNull();
  });
});

describe("revision and review content", () => {
  it("revision: six phrases to recall, the exit ticket again, two harder items from a week earlier", () => {
    const r = buildRevision(lesson(12), lesson(7));
    expect(r.cards).toHaveLength(6);
    expect(r.cards[0]).toMatchObject({ phrase: "phrase 12.1", lesson: 12 });
    expect(r.items.map((i) => i.id)).toEqual(["l12-e1", "l12-e2", "l12-e3", "l7-p6", "l7-p8"]);
    expect(buildRevision(lesson(1), null).items).toHaveLength(3);
  });
  it("weekly review: two phrases and two items per lesson, in lesson order", () => {
    const r = buildReview([lesson(9), lesson(8)]);
    expect(r.cards.map((c) => c.lesson)).toEqual([8, 8, 9, 9]);
    expect(r.items.map((i) => i.id)).toEqual(["l8-p4", "l8-p7", "l9-p4", "l9-p7"]);
  });
  it("weekEarlier is five lessons back", () => {
    expect(weekEarlier([lesson(2), lesson(7)], lesson(7))?.number).toBe(2);
    expect(weekEarlier([lesson(2)], lesson(3))).toBeNull();
  });
});

describe("helpers", () => {
  it("scores on the 0-10 scale", () => {
    expect(lessonScore(8, 11)).toBe(7.3);
    expect(lessonScore(0, 0)).toBeNull();
  });
  it("builds links only from structured resources", () => {
    expect(resourceUrl({ type: "youtube", label: "x", query: "past perfect vs past simple" }, [])).toBe(
      "https://www.youtube.com/results?search_query=past%20perfect%20vs%20past%20simple",
    );
    expect(resourceUrl({ type: "dictionary", label: "x", word: "Mitigate" }, [])).toBe("https://dictionary.cambridge.org/dictionary/english/mitigate");
    expect(resourceUrl({ type: "youglish", label: "x", phrase: "to be fair" }, [])).toBe("https://youglish.com/pronounce/to%20be%20fair/english/us");
    expect(resourceUrl({ type: "source", label: "x", id: "src-01" }, [{ id: "src-01", url: "https://example.com/a" }])).toBe("https://example.com/a");
    expect(resourceUrl({ type: "source", label: "x", id: "src-99" }, [])).toBeNull();
  });
  it("the AI check prompt carries the task, the target language and the text", () => {
    const p = produceCheckPrompt(lesson(3), "  My sentences.  ", "C1");
    expect(p).toContain("Write about your week.");
    expect(p).toContain("phrase 3.1; phrase 3.2");
    expect(p.endsWith("My sentences.")).toBe(true);
  });
});
