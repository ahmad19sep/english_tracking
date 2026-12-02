import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getLesson, LESSONS, SOURCES } from "@/content";
import type { Lesson } from "@/content/schemas";
import type { ResourceLink } from "@/components/lesson/lesson-view";
import type { LocalDate } from "@/lib/domain/dates";
import { buildReview, buildRevision, lessonsForReview, lessonToRevise, nextLesson, resourceUrl, weekEarlier, type LessonDone } from "@/lib/domain/lessons";
import type { LessonPick } from "@/lib/domain/plan";
import type { Database } from "@/lib/supabase/database.types";

type DB = SupabaseClient<Database>;

export type LessonLog = { lesson_id: string; kind: string; local_date: string; correct: number; total: number; created_at: string };

/** Everything about the learner's place in the course, from lesson_logs. */
export async function courseState(supabase: DB, userId: string) {
  const { data } = await supabase
    .from("lesson_logs")
    .select("lesson_id, kind, local_date, correct, total, created_at")
    .eq("user_id", userId)
    .order("created_at");
  const logs = (data ?? []) as LessonLog[];
  // First finish of each lesson counts (a lesson studied twice is finished once).
  const firstDone = new Map<string, LessonLog>();
  for (const l of logs) if (l.kind === "lesson" && !firstDone.has(l.lesson_id)) firstDone.set(l.lesson_id, l);
  const done: LessonDone[] = [...firstDone.values()].map((l) => ({ lessonId: l.lesson_id, localDate: l.local_date, createdAt: l.created_at }));
  const revised = new Set(logs.filter((l) => l.kind === "revision").map((l) => l.lesson_id));
  const lastReviewAt = logs.filter((l) => l.kind === "review").at(-1)?.created_at ?? null;
  const next = nextLesson(LESSONS, new Set(firstDone.keys()));
  // The best score per lesson, for the course map.
  const best = new Map<string, { correct: number; total: number }>();
  for (const l of logs) {
    if (l.kind !== "lesson") continue;
    const b = best.get(l.lesson_id);
    if (!b || l.correct / Math.max(1, l.total) > b.correct / Math.max(1, b.total)) best.set(l.lesson_id, { correct: l.correct, total: l.total });
  }
  return { logs, done, finished: new Set(firstDone.keys()), revised, lastReviewAt, next, best };
}

const pick = (id: string): LessonPick | null => {
  const l = getLesson(id);
  return l ? { id: l.id, number: l.number, title: l.title, focus: l.focus } : null;
};

/** The plan generator's lesson input for `date`. */
export async function lessonPlanInput(supabase: DB, userId: string, date: LocalDate) {
  if (LESSONS.length === 0) return undefined;
  const s = await courseState(supabase, userId);
  const rev = lessonToRevise(s.done, s.revised, date);
  const revise = rev ? pick(rev.lessonId) : null;
  const reviewIds = lessonsForReview(s.done, s.lastReviewAt);
  const numbers = (reviewIds ?? []).map((id) => getLesson(id)?.number ?? 0).filter(Boolean);
  return {
    next: s.next ? pick(s.next.id) : null,
    revise: revise && rev ? { ...revise, yesterday: rev.yesterday } : null,
    review: reviewIds && numbers.length >= 2 ? { ids: reviewIds, first: Math.min(...numbers), last: Math.max(...numbers) } : null,
  };
}

/** The lesson's outside resources as real links (unknown sources are dropped). */
export function lessonResources(lesson: Lesson): ResourceLink[] {
  return lesson.resources.flatMap((r) => {
    const url = resourceUrl(r, SOURCES);
    return url ? [{ label: r.label, url, type: r.type }] : [];
  });
}

/** Revision content for a lesson: its recall cards and questions, plus two items from a week earlier. */
export function revisionFor(lessonId: string) {
  const lesson = getLesson(lessonId);
  if (!lesson) return null;
  const older = weekEarlier(LESSONS, lesson);
  return { lesson, ...buildRevision(lesson, older) };
}

/** Weekly review content for the given lessons. */
export function reviewFor(ids: string[]) {
  const lessons = ids.map((id) => getLesson(id)).filter((l): l is Lesson => !!l);
  if (lessons.length === 0) return null;
  return { lessons: lessons.sort((a, b) => a.number - b.number), ...buildReview(lessons) };
}
