import type { ClientScenario, SpeakingPrompt, WritingPrompt, WritingType } from "@/content/schemas";
import { weekday, type LocalDate } from "./dates";

/**
 * Deterministic daily plan generator. Same inputs → same plan.
 * The caller saves the result the first time a day is opened; a saved plan never changes.
 */

export type Track =
  | "writing"
  | "speaking"
  | "vocabulary"
  | "listening"
  | "reading"
  | "grammar"
  | "mistakes"
  | "client"
  | "accent"
  | "review"
  | "lesson";

export type TaskType =
  | "writing"
  | "speaking"
  | "roleplay"
  | "vocab_session"
  | "listening"
  | "reading"
  | "grammar_unit"
  | "mistake_review"
  | "accent_drill"
  | "weekly_review"
  | "real_work_check"
  | "lesson"
  | "revision"
  | "lesson_review";

export type Context = "anywhere" | "focus";

export type PlannedTask = {
  track: Track;
  task_type: TaskType;
  content_id: string | null;
  title: string;
  context: Context;
  est_minutes: number;
  sort_order: number;
  meta: Record<string, unknown>;
};

export type Allocation = {
  /** The daily lesson, including the warm-up revision of the last lesson. */
  lesson: number;
  vocabulary: number;
  listening: number;
  reading: number;
  mistakes: number; // "mistake review or grammar unit" slot
  writing: number;
  speaking: number;
};

// The lesson slot was added in D-028: a taught lesson every study day, taken from the other slots.
const PRESETS: Array<[number, Allocation]> = [
  [30, { lesson: 10, vocabulary: 5, listening: 0, reading: 0, mistakes: 0, writing: 10, speaking: 5 }],
  [60, { lesson: 15, vocabulary: 5, listening: 10, reading: 5, mistakes: 0, writing: 15, speaking: 10 }],
  [90, { lesson: 20, vocabulary: 10, listening: 15, reading: 10, mistakes: 5, writing: 20, speaking: 10 }],
  [120, { lesson: 25, vocabulary: 15, listening: 20, reading: 15, mistakes: 5, writing: 25, speaking: 15 }],
];
const KEYS: Array<keyof Allocation> = ["lesson", "vocabulary", "listening", "reading", "mistakes", "writing", "speaking"];

/**
 * Minutes per track for a daily budget (30–150). Between presets the minutes scale in
 * proportion (linear interpolation); above 120 the 120 preset scales up. The total always
 * equals the budget. Lesson, Writing, Speaking and Vocabulary never drop to zero.
 */
export function allocateMinutes(budgetIn: number): Allocation {
  const budget = Math.round(Math.min(150, Math.max(30, budgetIn)));
  let raw: Allocation;
  const exact = PRESETS.find(([b]) => b === budget);
  if (exact) raw = { ...exact[1] };
  else if (budget > 120) {
    const base = PRESETS[3][1];
    raw = Object.fromEntries(KEYS.map((k) => [k, (base[k] * budget) / 120])) as Allocation;
  } else {
    const hiIdx = PRESETS.findIndex(([b]) => b > budget);
    const [b0, a0] = PRESETS[hiIdx - 1];
    const [b1, a1] = PRESETS[hiIdx];
    const t = (budget - b0) / (b1 - b0);
    raw = Object.fromEntries(KEYS.map((k) => [k, a0[k] + (a1[k] - a0[k]) * t])) as Allocation;
  }
  const out = Object.fromEntries(KEYS.map((k) => [k, Math.round(raw[k])])) as Allocation;
  // Tiny slots are not worth a task.
  for (const k of ["listening", "reading", "mistakes"] as const) if (out[k] > 0 && out[k] < 3) out[k] = 0;
  // Fix rounding drift so the total equals the budget: adjust writing first (largest focus task).
  const drift = budget - KEYS.reduce((s, k) => s + out[k], 0);
  out.writing += drift;
  return out;
}

export type PlanProfile = {
  daily_minutes: number;
  rest_weekday: number; // 0 = Sunday
  accent_enabled: boolean;
  ielts_module: "academic" | "general";
};

export type PlanContent = {
  writing: WritingPrompt[];
  speaking: SpeakingPrompt[];
  scenarios: ClientScenario[];
  baselineWriting: WritingPrompt;
  baselineSpeaking: SpeakingPrompt;
  /** In-app library. Optional so older callers and tests still work. */
  reading?: Array<{ id: string; stage: 1 | 2 | 3 | 4; title: string }>;
  listening?: Array<{ id: string; stage: 1 | 2 | 3 | 4; title: string }>;
};

/** In-app reading on Mon/Wed/Fri, in-app listening on Tue/Thu/Sat; real native sources on the other days. */
export const IN_APP_READING_DAYS = new Set([1, 3, 5]);
export const IN_APP_LISTENING_DAYS = new Set([2, 4, 6]);

export type PlanInput = {
  date: LocalDate;
  dayNumber: number;
  weekIndex: number;
  profile: PlanProfile;
  stages: { writing: 1 | 2 | 3 | 4; speaking: 1 | 2 | 3 | 4 };
  /** Content ids already completed (used). These are not picked again until the pool runs out. */
  used: ReadonlySet<string>;
  /** Last date each content id was used, to pick the least recent one when a pool is used up. */
  lastUsed?: ReadonlyMap<string, LocalDate>;
  /** True if the learner has mistakes to review (yesterday's, or due ones). */
  hasMistakesToReview: boolean;
  grammarUnitId: string | null;
  grammarUnitTitle?: string;
  accentUnitId: string | null;
  accentUnitTitle?: string;
  /** For Thursday's rewrite: the latest checked writing task not yet rewritten. */
  rewriteSource: { taskId: string; title: string } | null;
  content: PlanContent;
  /** The course. Optional so older callers and tests still work. */
  lesson?: {
    /** The next lesson to teach (lowest number not finished). */
    next: LessonPick | null;
    /** The last finished lesson, when it has not been revised yet. */
    revise: (LessonPick & { yesterday: boolean }) | null;
    /** Lessons for the weekly review lesson (two or more). */
    review: { ids: string[]; first: number; last: number } | null;
  };
};

export type LessonPick = { id: string; number: number; title: string; focus: string };

export type PlanOutput = {
  isRestDay: boolean;
  plannedMinutes: number;
  /** The weekday whose template was used (after swapping the rest day with Sunday). */
  templateDay: number;
  tasks: PlannedTask[];
};

/** The rest day swaps its plan with Sunday's. */
export function templateDayFor(date: LocalDate, restWeekday: number): number {
  const wd = weekday(date);
  if (restWeekday === 0) return wd;
  if (wd === restWeekday) return 0;
  if (wd === 0) return restWeekday;
  return wd;
}

const WRITING_LABEL: Record<WritingType | "rewrite", string> = {
  opinion: "Opinion paragraph",
  client_email: "Client email",
  ielts_task2: "IELTS Task 2 essay",
  ielts_task1_academic: "IELTS Task 1 chart report",
  ielts_task1_gt: "IELTS Task 1 letter",
  rewrite: "Rewrite and improve",
};

export const SPEAKING_LABEL: Record<SpeakingPrompt["type"] | "roleplay", string> = {
  part1: "Short answers (Part 1)",
  part2: "Long turn (Part 2)",
  part3: "Discussion (Part 3)",
  retell: "Retell",
  mock: "Mock interview",
  roleplay: "Client role-play",
};

/** Next unused item, in id order. If all are used, the least recently used one. */
export function pickNext<T extends { id: string }>(
  pool: T[],
  used: ReadonlySet<string>,
  lastUsed?: ReadonlyMap<string, LocalDate>,
  exclude: ReadonlySet<string> = new Set(),
): T | null {
  const sorted = [...pool].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const fresh = sorted.find((p) => !used.has(p.id) && !exclude.has(p.id));
  if (fresh) return fresh;
  const candidates = sorted.filter((p) => !exclude.has(p.id));
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => {
    const da = lastUsed?.get(a.id) ?? "";
    const db = lastUsed?.get(b.id) ?? "";
    return da < db ? -1 : da > db ? 1 : 0;
  })[0];
}

function writingPromptKind(type: WritingType): string {
  switch (type) {
    case "client_email":
      return "writing_client";
    case "ielts_task2":
      return "ielts_task2";
    case "ielts_task1_academic":
    case "ielts_task1_gt":
      return "ielts_task1";
    default:
      return "writing_general";
  }
}

/** Next unread library piece: the learner's stage first, then harder stages, then easier ones. Never repeats. */
export function pickUnread<T extends { id: string; stage: number }>(pool: T[], stage: number, used: ReadonlySet<string>, exclude: ReadonlySet<string>): T | null {
  const order = [stage, ...[1, 2, 3, 4].filter((x) => x > stage), ...[1, 2, 3, 4].filter((x) => x < stage).reverse()];
  for (const st of order) {
    const next = pool
      .filter((p) => p.stage === st && !used.has(p.id) && !exclude.has(p.id))
      .sort((a, b) => (a.id < b.id ? -1 : 1))[0];
    if (next) return next;
  }
  return null;
}

export function generatePlan(input: PlanInput): PlanOutput {
  const { profile, stages, content } = input;
  const td = templateDayFor(input.date, profile.rest_weekday);
  const isBaseline = input.dayNumber === 1;
  const picked = new Set<string>();
  const tasks: Omit<PlannedTask, "sort_order">[] = [];

  // ---- Rest day: weekly review only ----
  if (td === 0 && !isBaseline) {
    const t: PlannedTask = {
      track: "review",
      task_type: "weekly_review",
      content_id: null,
      title: "Weekly review",
      context: "anywhere",
      est_minutes: 10,
      sort_order: 0,
      meta: { label: "10 minutes. Look back, then plan next week." },
    };
    return { isRestDay: true, plannedMinutes: 10, templateDay: td, tasks: [t] };
  }

  const alloc = allocateMinutes(profile.daily_minutes);
  let accent = 0;
  if (profile.accent_enabled && alloc.listening >= 10) {
    accent = 10;
    alloc.listening -= 10;
  }

  // Mistake review needs 3 minutes. Take them from the slot, or else from the largest input task, else writing.
  let grammarMinutes = 0;
  let mistakeMinutes = 0;
  const grammarDay = td === 1 && !isBaseline && input.grammarUnitId != null && alloc.mistakes > 0;
  if (grammarDay) grammarMinutes = alloc.mistakes;
  else if (input.hasMistakesToReview && !isBaseline) mistakeMinutes = Math.max(alloc.mistakes, 0);
  if (input.hasMistakesToReview && !isBaseline) {
    const need = 3 - mistakeMinutes;
    if (need > 0) {
      mistakeMinutes += need;
      const donor = alloc.listening >= alloc.reading && alloc.listening >= 3 + need ? "listening" : alloc.reading >= 3 + need ? "reading" : "writing";
      alloc[donor] -= need;
    }
  } else if (!grammarDay) {
    // Slot unused today (no mistakes yet): give it to reading, or writing at low budgets.
    if (alloc.reading > 0) alloc.reading += alloc.mistakes;
    else alloc.writing += alloc.mistakes;
  }

  // ---- 1. Mistake review opens the day ----
  if (mistakeMinutes > 0) {
    tasks.push({
      track: "mistakes",
      task_type: "mistake_review",
      content_id: null,
      title: "Review your mistakes",
      context: "anywhere",
      est_minutes: mistakeMinutes,
      meta: { label: "Fix yesterday's mistakes" },
    });
  }

  // ---- 1b. The lesson: revise the last one, then learn the next (the sixth study day reviews the week) ----
  const L = input.lesson;
  const reviewDay = td === 6 && !isBaseline && !!L?.review;
  let lessonMinutes = alloc.lesson;
  if (reviewDay && L?.review) {
    tasks.push({
      track: "lesson",
      task_type: "lesson_review",
      content_id: null,
      title: "Weekly review lesson",
      context: "anywhere",
      est_minutes: lessonMinutes,
      meta: { label: `Lessons ${L.review.first}–${L.review.last}`, lessonIds: L.review.ids },
    });
    lessonMinutes = 0;
  } else if (L && (L.next || L.revise)) {
    if (L.revise && !isBaseline) {
      const rev = lessonMinutes >= 20 ? 5 : 3;
      // The warm-up opens the day, before the mistake review.
      tasks.unshift({
        track: "lesson",
        task_type: "revision",
        content_id: L.revise.id,
        title: `Revise: ${L.revise.title}`,
        context: "anywhere",
        est_minutes: L.next ? rev : lessonMinutes,
        meta: { label: L.revise.yesterday ? "Yesterday's lesson" : "Your last lesson", lessonNumber: L.revise.number },
      });
      lessonMinutes = L.next ? lessonMinutes - rev : 0;
    }
    if (L.next) {
      tasks.push({
        track: "lesson",
        task_type: "lesson",
        content_id: L.next.id,
        title: L.next.title,
        context: "anywhere",
        est_minutes: lessonMinutes,
        meta: { label: `Lesson ${L.next.number}`, lessonNumber: L.next.number, focus: L.next.focus },
      });
      lessonMinutes = 0;
    }
  }
  // No lesson today (course finished, or a caller without the course): the minutes go to writing.
  alloc.writing += lessonMinutes;

  // ---- 2. Vocabulary ----
  tasks.push({
    track: "vocabulary",
    task_type: "vocab_session",
    content_id: null,
    title: td === 6 ? "Vocabulary review and weekly quiz" : "Vocabulary review and new phrases",
    context: "anywhere",
    est_minutes: alloc.vocabulary,
    meta: { quiz: td === 6, label: td === 6 ? "Review + weekly quiz" : "Review + new phrases" },
  });

  // ---- 3. Writing ----
  const wStage = stages.writing;
  const wPool = (type: WritingType) => content.writing.filter((p) => p.type === type && p.stage === wStage);
  const task1Type: WritingType = profile.ielts_module === "academic" ? "ielts_task1_academic" : "ielts_task1_gt";
  let writing: Omit<PlannedTask, "sort_order"> | null = null;
  const makeWriting = (p: WritingPrompt, extra: Record<string, unknown> = {}, labelKey: WritingType | "rewrite" = p.type) => {
    picked.add(p.id);
    return {
      track: "writing" as const,
      task_type: "writing" as const,
      content_id: p.id,
      title: p.title,
      context: "focus" as const,
      est_minutes: alloc.writing,
      meta: {
        label: WRITING_LABEL[labelKey],
        writingType: p.type,
        promptKind: writingPromptKind(p.type),
        ...extra,
      },
    };
  };
  if (isBaseline) {
    writing = makeWriting(content.baselineWriting, { baseline: true });
    writing.meta.label = "Baseline: writing";
  } else if (td === 4 && input.rewriteSource) {
    writing = {
      track: "writing",
      task_type: "writing",
      content_id: `rewrite:${input.rewriteSource.taskId}`,
      title: `Rewrite: ${input.rewriteSource.title}`,
      context: "focus",
      est_minutes: alloc.writing,
      meta: { label: WRITING_LABEL.rewrite, promptKind: "rewrite", sourceTaskId: input.rewriteSource.taskId },
    };
  } else {
    let type: WritingType;
    let mock = false;
    if (td === 1 || td === 4) type = "opinion";
    else if (td === 2) type = "client_email";
    else if (td === 3) type = "ielts_task2";
    else if (td === 5) type = task1Type;
    else {
      mock = true;
      type = input.weekIndex % 2 === 0 ? task1Type : "ielts_task2";
    }
    const p = pickNext(wPool(type), input.used, input.lastUsed, picked);
    if (p) {
      writing = makeWriting(p, mock ? { mock: true, timeLimitMin: type === "ielts_task2" ? 40 : 20 } : {});
      if (mock) writing.meta.label = `Timed mock: ${WRITING_LABEL[type]}`;
    }
  }
  if (writing) tasks.push(writing);

  // ---- 4. Speaking (Tuesday: client role-play) ----
  const sStage = stages.speaking;
  if (isBaseline) {
    const p = content.baselineSpeaking;
    picked.add(p.id);
    tasks.push({
      track: "speaking",
      task_type: "speaking",
      content_id: p.id,
      title: p.title,
      context: "focus",
      est_minutes: alloc.speaking,
      meta: { label: "Baseline: speaking", speakingType: p.type, baseline: true },
    });
  } else if (td === 2) {
    const pool = content.scenarios.filter((s) => s.stage === sStage);
    const fallback = content.scenarios;
    let sc = pickNext(pool, input.used, input.lastUsed, picked);
    if (sc && input.used.has(sc.id)) {
      // Stage pool used up: prefer any unused scenario before repeating.
      const unused = pickNext(fallback, input.used, input.lastUsed, picked);
      if (unused && !input.used.has(unused.id)) sc = unused;
    }
    if (sc) {
      picked.add(sc.id);
      tasks.push({
        track: "client",
        task_type: "roleplay",
        content_id: sc.id,
        title: sc.title,
        context: "focus",
        est_minutes: alloc.speaking,
        meta: { label: SPEAKING_LABEL.roleplay, situation: sc.situation },
      });
    }
  } else {
    const type: SpeakingPrompt["type"] =
      td === 1 ? "part1" : td === 3 ? "part2" : td === 4 ? "part3" : td === 5 ? "retell" : "mock";
    const p = pickNext(
      content.speaking.filter((s) => s.type === type && s.stage === sStage),
      input.used,
      input.lastUsed,
      picked,
    );
    if (p) {
      picked.add(p.id);
      tasks.push({
        track: "speaking",
        task_type: "speaking",
        content_id: p.id,
        title: p.title,
        context: "focus",
        est_minutes: alloc.speaking,
        meta: { label: SPEAKING_LABEL[type], speakingType: type },
      });
    }
  }

  // ---- 5. Grammar unit (Mondays) ----
  if (grammarMinutes > 0 && input.grammarUnitId) {
    tasks.push({
      track: "grammar",
      task_type: "grammar_unit",
      content_id: input.grammarUnitId,
      title: input.grammarUnitTitle ?? "Grammar unit of the week",
      context: "anywhere",
      est_minutes: grammarMinutes,
      meta: { label: "Grammar unit of the week" },
    });
  }

  // ---- 6. Accent drill ----
  if (accent > 0 && input.accentUnitId) {
    tasks.push({
      track: "accent",
      task_type: "accent_drill",
      content_id: input.accentUnitId,
      title: input.accentUnitTitle ?? "Sound of the week",
      context: "focus",
      est_minutes: accent,
      meta: { label: "Shadowing drill" },
    });
  } else if (accent > 0) {
    alloc.listening += accent;
  }

  // ---- 7. Input: in-app pieces on alternate days, real native sources on the others ----
  if (alloc.listening > 0) {
    const item = !isBaseline && IN_APP_LISTENING_DAYS.has(td) ? pickUnread(content.listening ?? [], stages.speaking, input.used, picked) : null;
    if (item) picked.add(item.id);
    tasks.push({
      track: "listening",
      task_type: "listening",
      content_id: item?.id ?? null,
      title: item ? item.title : "Listen to native speakers",
      context: "anywhere",
      est_minutes: alloc.listening,
      meta: { label: item ? "In-app listening" : "Podcast or video", inApp: !!item },
    });
  }
  if (alloc.reading > 0) {
    const item = IN_APP_READING_DAYS.has(td) || isBaseline ? pickUnread(content.reading ?? [], stages.writing, input.used, picked) : null;
    if (item) picked.add(item.id);
    tasks.push({
      track: "reading",
      task_type: "reading",
      content_id: item?.id ?? null,
      title: item ? item.title : "Read a long article",
      context: "anywhere",
      est_minutes: alloc.reading,
      meta: { label: item ? "In-app article" : "Long-form article", inApp: !!item },
    });
  }

  const withOrder = tasks.filter((t) => t.est_minutes > 0).map((t, i) => ({ ...t, sort_order: i }));
  return {
    isRestDay: false,
    plannedMinutes: withOrder.reduce((s, t) => s + t.est_minutes, 0),
    templateDay: td,
    tasks: withOrder,
  };
}
