import { describe, expect, it } from "vitest";
import { PLAN_CONTENT } from "@/content";
import { allocateMinutes, generatePlan, pickNext, templateDayFor, type PlanInput } from "./plan";

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

function input(p: Partial<PlanInput> = {}): PlanInput {
  return {
    date: "2026-12-02", // Wednesday
    dayNumber: 3,
    weekIndex: 0,
    profile: { daily_minutes: 90, rest_weekday: 0, accent_enabled: false, ielts_module: "academic" },
    stages: { writing: 1, speaking: 1 },
    used: new Set(),
    hasMistakesToReview: false,
    grammarUnitId: "gu-articles",
    accentUnitId: "au-american-r",
    rewriteSource: null,
    content: PLAN_CONTENT,
    ...p,
  };
}

describe("minute allocation", () => {
  it("matches the presets exactly", () => {
    expect(allocateMinutes(30)).toEqual({ lesson: 10, vocabulary: 5, listening: 0, reading: 0, mistakes: 0, writing: 10, speaking: 5 });
    expect(allocateMinutes(90)).toEqual({ lesson: 20, vocabulary: 10, listening: 15, reading: 10, mistakes: 5, writing: 20, speaking: 10 });
    expect(allocateMinutes(120)).toEqual({ lesson: 25, vocabulary: 15, listening: 20, reading: 15, mistakes: 5, writing: 25, speaking: 15 });
  });
  it("always sums to the budget and never drops the lesson, writing, speaking or vocabulary", () => {
    for (let b = 30; b <= 150; b += 5) {
      const a = allocateMinutes(b);
      expect(sum(a)).toBe(b);
      expect(a.writing).toBeGreaterThan(0);
      expect(a.speaking).toBeGreaterThan(0);
      expect(a.vocabulary).toBeGreaterThan(0);
      expect(a.lesson).toBeGreaterThanOrEqual(10);
    }
  });
  it("scales in proportion between presets", () => {
    const a = allocateMinutes(75); // halfway between 60 and 90
    expect(a.listening).toBe(13); // 12.5 rounds to 13
    expect(a.lesson).toBe(18); // 17.5 rounds to 18
  });
});

describe("generatePlan", () => {
  it("a normal day's planned minutes equal the budget", () => {
    for (const m of [30, 45, 60, 90, 120, 150]) {
      const p = generatePlan(input({ profile: { ...input().profile, daily_minutes: m }, hasMistakesToReview: true }));
      expect(p.plannedMinutes).toBe(m);
    }
  });

  it("Wednesday: IELTS Task 2 and a Part 2 long turn", () => {
    const p = generatePlan(input());
    const w = p.tasks.find((t) => t.track === "writing")!;
    const s = p.tasks.find((t) => t.track === "speaking")!;
    expect(w.meta.writingType).toBe("ielts_task2");
    expect(s.meta.speakingType).toBe("part2");
    expect(w.context).toBe("focus");
    expect(p.tasks.find((t) => t.track === "vocabulary")?.context).toBe("anywhere");
  });

  it("Tuesday is a client email plus a client role-play", () => {
    const p = generatePlan(input({ date: "2026-12-01" }));
    expect(p.tasks.find((t) => t.track === "writing")?.meta.writingType).toBe("client_email");
    expect(p.tasks.find((t) => t.task_type === "roleplay")?.track).toBe("client");
  });

  it("Saturday mock alternates Task 1 and Task 2 by week", () => {
    const a = generatePlan(input({ date: "2026-12-05", weekIndex: 0 })).tasks.find((t) => t.track === "writing")!;
    const b = generatePlan(input({ date: "2026-12-12", weekIndex: 1 })).tasks.find((t) => t.track === "writing")!;
    expect(a.meta.writingType).toBe("ielts_task1_academic");
    expect(b.meta.writingType).toBe("ielts_task2");
    expect(a.meta.mock).toBe(true);
  });

  it("Sunday is a rest day with a 10-minute weekly review", () => {
    const p = generatePlan(input({ date: "2026-12-06" }));
    expect(p.isRestDay).toBe(true);
    expect(p.tasks).toHaveLength(1);
    expect(p.tasks[0].task_type).toBe("weekly_review");
  });

  it("a custom rest day swaps its plan with Sunday's", () => {
    expect(templateDayFor("2026-12-04", 5)).toBe(0); // Friday → Sunday template
    expect(templateDayFor("2026-12-06", 5)).toBe(5); // Sunday → Friday template
    expect(templateDayFor("2026-12-02", 5)).toBe(3);
    const fri = generatePlan(input({ date: "2026-12-04", profile: { ...input().profile, rest_weekday: 5 } }));
    expect(fri.isRestDay).toBe(true);
    const sun = generatePlan(input({ date: "2026-12-06", profile: { ...input().profile, rest_weekday: 5 } }));
    expect(sun.tasks.find((t) => t.track === "writing")?.meta.writingType).toBe("ielts_task1_academic");
  });

  it("day 1 is the baseline, even on the rest weekday", () => {
    const p = generatePlan(input({ date: "2026-12-06", dayNumber: 1 }));
    expect(p.isRestDay).toBe(false);
    expect(p.tasks.find((t) => t.track === "writing")?.content_id).toBe("baseline-writing");
    expect(p.tasks.find((t) => t.track === "speaking")?.content_id).toBe("baseline-speaking");
    expect(p.tasks.some((t) => t.track === "mistakes")).toBe(false);
  });

  it("opens with a mistake review when there are mistakes, even at 30 minutes", () => {
    const p = generatePlan(input({ hasMistakesToReview: true, profile: { ...input().profile, daily_minutes: 30 } }));
    expect(p.tasks[0].task_type).toBe("mistake_review");
    expect(p.tasks[0].est_minutes).toBe(3);
    expect(p.plannedMinutes).toBe(30);
  });

  it("Monday has the grammar unit", () => {
    const p = generatePlan(input({ date: "2026-11-30" }));
    expect(p.tasks.some((t) => t.task_type === "grammar_unit" && t.content_id === "gu-articles")).toBe(true);
  });

  it("the accent track turns 10 listening minutes into a shadowing drill", () => {
    const p = generatePlan(input({ profile: { ...input().profile, accent_enabled: true } }));
    expect(p.tasks.find((t) => t.track === "accent")?.est_minutes).toBe(10);
    expect(p.tasks.find((t) => t.track === "listening")?.est_minutes).toBe(5);
  });

  it("Thursday rewrites the latest checked text when there is one", () => {
    const p = generatePlan(input({ date: "2026-12-03", rewriteSource: { taskId: "abc", title: "My city" } }));
    const w = p.tasks.find((t) => t.track === "writing")!;
    expect(w.content_id).toBe("rewrite:abc");
    expect(w.meta.promptKind).toBe("rewrite");
  });

  it("is deterministic and skips used prompts", () => {
    const a = generatePlan(input());
    const b = generatePlan(input());
    expect(a).toEqual(b);
    const firstId = a.tasks.find((t) => t.track === "writing")!.content_id!;
    const c = generatePlan(input({ used: new Set([firstId]) }));
    expect(c.tasks.find((t) => t.track === "writing")!.content_id).not.toBe(firstId);
  });

  it("'on the go' can hide focus tasks: only anywhere tasks remain", () => {
    const p = generatePlan(input({ hasMistakesToReview: true }));
    const onTheGo = p.tasks.filter((t) => t.context === "anywhere").map((t) => t.track);
    expect(onTheGo).toEqual(["mistakes", "vocabulary", "listening", "reading"]);
  });
});

describe("pickNext", () => {
  const pool = [{ id: "b" }, { id: "a" }, { id: "c" }];
  it("takes the first unused id, then the least recently used", () => {
    expect(pickNext(pool, new Set())?.id).toBe("a");
    expect(pickNext(pool, new Set(["a"]))?.id).toBe("b");
    const used = new Set(["a", "b", "c"]);
    const last = new Map([["a", "2026-01-03"], ["b", "2026-01-01"], ["c", "2026-01-02"]]);
    expect(pickNext(pool, used, last)?.id).toBe("b");
  });
});

describe("in-app reading and listening", () => {
  const reading = ([1, 2, 3, 4] as const).flatMap((stage) =>
    Array.from({ length: 3 }, (_, i) => ({ id: `r${stage}-0${i + 1}`, stage, title: `Article ${stage}.${i + 1}` })),
  );
  const listening = ([1, 2, 3, 4] as const).flatMap((stage) =>
    Array.from({ length: 3 }, (_, i) => ({ id: `l${stage}-0${i + 1}`, stage, title: `Talk ${stage}.${i + 1}` })),
  );
  const content = { ...PLAN_CONTENT, reading, listening };

  it("Monday, Wednesday and Friday read an in-app article at the writing stage", () => {
    const mon = generatePlan(input({ date: "2026-11-30", content }));
    const r = mon.tasks.find((t) => t.track === "reading")!;
    expect(r.content_id).toBe("r1-01");
    expect(r.meta.inApp).toBe(true);
    const tue = generatePlan(input({ date: "2026-12-01", content }));
    expect(tue.tasks.find((t) => t.track === "reading")?.content_id).toBeNull();
  });

  it("Tuesday, Thursday and Saturday listen in the app at the speaking stage", () => {
    const tue = generatePlan(input({ date: "2026-12-01", content, stages: { writing: 1, speaking: 2 } }));
    expect(tue.tasks.find((t) => t.track === "listening")?.content_id).toBe("l2-01");
    const wed = generatePlan(input({ date: "2026-12-02", content }));
    expect(wed.tasks.find((t) => t.track === "listening")?.content_id).toBeNull();
  });

  it("skips articles already read, and still matches the minute budget", () => {
    const p = generatePlan(input({ date: "2026-12-02", content, used: new Set(["r1-01"]) }));
    expect(p.tasks.find((t) => t.track === "reading")?.content_id).toBe("r1-02");
    expect(p.plannedMinutes).toBe(90);
  });

  it("never repeats: a finished stage moves to the next stage, then to native sources", () => {
    const p = generatePlan(input({ date: "2026-12-02", content, used: new Set(["r1-01", "r1-02", "r1-03"]) }));
    expect(p.tasks.find((t) => t.track === "reading")?.content_id).toBe("r2-01");
    const all = new Set(reading.map((r) => r.id));
    const q = generatePlan(input({ date: "2026-12-02", content, used: all }));
    expect(q.tasks.find((t) => t.track === "reading")?.content_id).toBeNull();
  });

  it("without in-app content, input tasks fall back to native sources", () => {
    const p = generatePlan(input({ date: "2026-11-30", content: { ...PLAN_CONTENT, reading: [], listening: [] } }));
    expect(p.tasks.find((t) => t.track === "reading")?.content_id).toBeNull();
  });
});

describe("the daily lesson", () => {
  const next = { id: "lesson-012", number: 12, title: "Hedging claims", focus: "vocabulary" };
  const revise = { id: "lesson-011", number: 11, title: "Cleft sentences", focus: "grammar", yesterday: true };

  it("opens with yesterday's revision, then the mistakes, then the new lesson; minutes still match", () => {
    const p = generatePlan(input({ hasMistakesToReview: true, lesson: { next, revise, review: null } }));
    expect(p.tasks.slice(0, 3).map((t) => t.task_type)).toEqual(["revision", "mistake_review", "lesson"]);
    expect(p.tasks[0]).toMatchObject({ track: "lesson", content_id: "lesson-011", est_minutes: 5 });
    expect(p.tasks[0].meta.label).toBe("Yesterday's lesson");
    expect(p.tasks[2]).toMatchObject({ content_id: "lesson-012", est_minutes: 15, title: "Hedging claims" });
    expect(p.plannedMinutes).toBe(90);
  });

  it("without anything to revise, the whole slot is the lesson", () => {
    const p = generatePlan(input({ lesson: { next, revise: null, review: null } }));
    expect(p.tasks.filter((t) => t.track === "lesson").map((t) => [t.task_type, t.est_minutes])).toEqual([["lesson", 20]]);
  });

  it("a short day still teaches: 3-minute revision and a 7-minute lesson at 30 minutes", () => {
    const p = generatePlan(input({ profile: { ...input().profile, daily_minutes: 30 }, lesson: { next, revise, review: null } }));
    expect(p.tasks.filter((t) => t.track === "lesson").map((t) => t.est_minutes)).toEqual([3, 7]);
    expect(p.plannedMinutes).toBe(30);
  });

  it("the sixth study day is a weekly review lesson instead", () => {
    const review = { ids: ["lesson-008", "lesson-009", "lesson-010", "lesson-011", "lesson-012"], first: 8, last: 12 };
    const p = generatePlan(input({ date: "2026-12-05", lesson: { next, revise, review } }));
    const lessonTasks = p.tasks.filter((t) => t.track === "lesson");
    expect(lessonTasks.map((t) => t.task_type)).toEqual(["lesson_review"]);
    expect(lessonTasks[0].meta.lessonIds).toEqual(review.ids);
    expect(p.plannedMinutes).toBe(90);
  });

  it("day 1 starts the course without a revision", () => {
    const p = generatePlan(input({ dayNumber: 1, lesson: { next: { ...next, id: "lesson-001", number: 1 }, revise, review: null } }));
    expect(p.tasks.filter((t) => t.track === "lesson").map((t) => t.task_type)).toEqual(["lesson"]);
  });

  it("the rest day has no lesson", () => {
    const p = generatePlan(input({ date: "2026-12-06", lesson: { next, revise, review: null } }));
    expect(p.tasks.map((t) => t.task_type)).toEqual(["weekly_review"]);
  });

  it("a finished course gives the lesson minutes to writing", () => {
    const a = generatePlan(input({ lesson: { next: null, revise: null, review: null } }));
    expect(a.tasks.some((t) => t.track === "lesson")).toBe(false);
    expect(a.tasks.find((t) => t.track === "writing")?.est_minutes).toBe(40);
    expect(a.plannedMinutes).toBe(90);
  });
});
