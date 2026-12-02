import type { GrammarItem, Lesson, LessonResource } from "@/content/schemas";
import { addDays, type LocalDate } from "./dates";

/**
 * The course: numbered lessons taught in order, like a class with a teacher.
 * A missed day never skips a lesson: the plan always offers the lowest-numbered lesson not yet finished.
 */

export type LessonRef = Pick<Lesson, "id" | "number" | "title" | "stage" | "focus" | "week">;

/** A finished lesson, as stored in lesson_logs. */
export type LessonDone = { lessonId: string; localDate: LocalDate; createdAt: string };

export const FOCUS_LABEL: Record<Lesson["focus"], string> = {
  grammar: "Grammar",
  function: "Client English",
  vocabulary: "Vocabulary",
  ielts: "IELTS skills",
  speech: "Natural speech",
};

/** The next lesson to teach: the lowest number not finished. Null when the course is complete. */
export function nextLesson<T extends { id: string; number: number }>(lessons: readonly T[], done: ReadonlySet<string>): T | null {
  return [...lessons].sort((a, b) => a.number - b.number).find((l) => !done.has(l.id)) ?? null;
}

/** The most recently finished lesson (by when it was finished, not by number). */
export function lastFinished(done: readonly LessonDone[]): LessonDone | null {
  return [...done].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))[0] ?? null;
}

/**
 * Which lesson today's warm-up revises: the last finished lesson, unless it was finished today
 * (then there is nothing to revise yet) or it has already been revised.
 */
export function lessonToRevise(done: readonly LessonDone[], revised: ReadonlySet<string>, today: LocalDate): (LessonDone & { yesterday: boolean }) | null {
  const last = lastFinished(done);
  if (!last || last.localDate >= today || revised.has(last.lessonId)) return null;
  return { ...last, yesterday: last.localDate === addDays(today, -1) };
}

/**
 * The lessons a weekly review covers: those finished since the last review, newest five.
 * With fewer than two new ones, the last five finished lessons. Null with fewer than two in total.
 */
export function lessonsForReview(done: readonly LessonDone[], lastReviewAt: string | null): string[] | null {
  const sorted = [...done].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  const fresh = lastReviewAt ? sorted.filter((d) => d.createdAt > lastReviewAt) : sorted;
  const pick = (fresh.length >= 2 ? fresh : sorted).slice(-5).map((d) => d.lessonId);
  return pick.length >= 2 ? pick : null;
}

export type RecallCard = { phrase: string; meaning: string; example: string; lesson: number };
export type DrillItem = GrammarItem & { lesson: number };

/** Yesterday's revision: recall the key language, answer the exit ticket again, plus two harder items from a week earlier. */
export function buildRevision(prev: Lesson, older: Lesson | null): { cards: RecallCard[]; items: DrillItem[] } {
  const cards = prev.language.slice(0, 6).map((l) => ({ ...l, lesson: prev.number }));
  const items: DrillItem[] = prev.exit.map((i) => ({ ...i, lesson: prev.number }));
  if (older) for (const i of [older.practice[5], older.practice[7]]) if (i) items.push({ ...i, lesson: older.number });
  return { cards, items };
}

/** The weekly review lesson: two phrases and two practice items from each lesson. */
export function buildReview(lessons: readonly Lesson[]): { cards: RecallCard[]; items: DrillItem[] } {
  const sorted = [...lessons].sort((a, b) => a.number - b.number);
  return {
    cards: sorted.flatMap((l) => l.language.slice(0, 2).map((x) => ({ ...x, lesson: l.number }))),
    items: sorted.flatMap((l) => [l.practice[3], l.practice[6]].filter(Boolean).map((i) => ({ ...i, lesson: l.number }))),
  };
}

/** The lesson a week before `lesson`, for spaced revision. */
export function weekEarlier<T extends { number: number }>(lessons: readonly T[], lesson: { number: number }): T | null {
  return lessons.find((l) => l.number === lesson.number - 5) ?? null;
}

/** Score on the app's 0–10 scale, one decimal. */
export function lessonScore(correct: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((correct / total) * 100) / 10;
}

/** Builds the real link for a structured outside resource. Unknown sources return null. */
export function resourceUrl(r: LessonResource, sources: ReadonlyArray<{ id: string; url: string }>): string | null {
  const q = (s: string) => encodeURIComponent(s.trim());
  switch (r.type) {
    case "youtube":
      return `https://www.youtube.com/results?search_query=${q(r.query)}`;
    case "dictionary":
      return `https://dictionary.cambridge.org/dictionary/english/${q(r.word.toLowerCase().replace(/\s+/g, "-"))}`;
    case "youglish":
      return `https://youglish.com/pronounce/${q(r.phrase)}/english/us`;
    case "source":
      return sources.find((s) => s.id === r.id)?.url ?? null;
  }
}

/** Text for the AI check of the "Use it" task. The learner pastes it into their own AI chat. */
export function produceCheckPrompt(lesson: Pick<Lesson, "title" | "language" | "produce">, text: string, level: string): string {
  return [
    `I am an English learner at ${level}, aiming for C2. Today's lesson was "${lesson.title}".`,
    `Task: ${lesson.produce.task}`,
    `Target language: ${lesson.language.map((l) => l.phrase).join("; ")}.`,
    "",
    "Please check my sentences below. For each sentence: say if it is correct and natural in American English; if not, give a corrected version and a one-line reason. Then tell me which target phrases I used well, which I misused, and give one C2-level upgrade for the whole answer. Be brief.",
    "",
    "My sentences:",
    text.trim(),
  ].join("\n");
}
