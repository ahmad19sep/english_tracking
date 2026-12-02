import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { getLesson, WEEK_THEMES } from "@/content";
import { LessonView } from "@/components/lesson/lesson-view";
import { PageHeader, PageShell } from "@/components/page-header";
import { FOCUS_LABEL } from "@/lib/domain/lessons";
import { STAGES } from "@/lib/domain/stages";
import { requireLearner } from "@/lib/server/auth";
import { courseState, lessonResources } from "@/lib/server/lessons";
import { levelForPrompts } from "@/lib/server/levels";

export const metadata: Metadata = { title: "Lesson" };

/** A lesson outside the daily plan: catch up, study ahead, or study one again. */
export default async function CourseLessonPage({ params }: PageProps<"/course/[id]">) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  const { supabase, userId, profile, today } = await requireLearner();

  // Today's plan already has this lesson: open it there, so finishing it ticks off the plan.
  const { data: planned } = await supabase
    .from("tasks")
    .select("id")
    .eq("user_id", userId)
    .eq("local_date", today)
    .eq("task_type", "lesson")
    .eq("content_id", lesson.id)
    .neq("status", "done")
    .limit(1);
  if (planned?.[0]) redirect(`/task/${planned[0].id}`);

  const [s, level] = await Promise.all([courseState(supabase, userId), levelForPrompts(supabase, userId, profile.current_level)]);
  const done = s.finished.has(lesson.id);
  const ahead = !done && s.next != null && lesson.number > s.next.number;
  const theme = WEEK_THEMES.get(lesson.week);

  return (
    <PageShell>
      <Link href="/course" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <ArrowLeft className="size-4" aria-hidden /> Course
      </Link>
      <PageHeader
        className="mt-3"
        eyebrow={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="grid size-6 place-items-center rounded-full bg-flame/15">
              <GraduationCap className="size-3.5 text-flame-ink" aria-hidden />
            </span>
            <span className="text-flame-ink">Lesson {lesson.number}</span>
            <span aria-hidden>·</span>
            <span>{FOCUS_LABEL[lesson.focus]}</span>
            <span aria-hidden>·</span>
            <span>
              Stage {lesson.stage}, {STAGES[lesson.stage].name}
            </span>
          </span>
        }
        title={lesson.title}
        subtitle={theme ? `Week ${lesson.week}: ${theme}` : `Week ${lesson.week}`}
      />
      {ahead && (
        <p className="mt-4 rounded-2xl border border-dashed bg-muted/30 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          This lesson is ahead of where you are (Lesson {s.next!.number}). You can study it now; the course still goes in order, so earlier lessons stay in your plan.
        </p>
      )}
      <div className="mt-6">
        <LessonView
          lesson={lesson}
          resources={lessonResources(lesson)}
          taskId={null}
          alreadyDone={done}
          level={level}
          finishHref="/course"
          finishLabel="Back to the course"
        />
      </div>
    </PageShell>
  );
}
