import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Check, ChevronDown, GraduationCap, History, Moon, PenLine, Sun } from "lucide-react";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { LESSON_REFS, WEEK_THEMES } from "@/content";
import { FOCUS_LABEL } from "@/lib/domain/lessons";
import { STAGES, type StageNum } from "@/lib/domain/stages";
import { requireLearner } from "@/lib/server/auth";
import { courseState } from "@/lib/server/lessons";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Course" };

const DAY = [
  { icon: History, title: "Revise", body: "Recall yesterday's phrases and answer its exit ticket again. About 5 minutes." },
  { icon: GraduationCap, title: "Learn", body: "Today's lesson: teaching, examples, 8 questions, your own sentences, a 3-question exit ticket." },
  { icon: PenLine, title: "Practise", body: "Vocabulary, then a writing and a speaking task, checked with your AI on the fixed scale." },
  { icon: BookOpenCheck, title: "Read and listen", body: "An article or a dialogue in the app, or real native sources on the other days." },
];

export default async function CoursePage() {
  const { supabase, userId } = await requireLearner();
  const s = await courseState(supabase, userId);
  const total = LESSON_REFS.length;
  const finished = LESSON_REFS.filter((l) => s.finished.has(l.id)).length;
  const next = s.next ? LESSON_REFS.find((l) => l.id === s.next!.id) ?? null : null;
  const currentStage = (next?.stage ?? 4) as StageNum;

  if (total === 0)
    return (
      <PageShell>
        <PageHeader eyebrow="Course" title="Your course" />
        <div className="mt-8">
          <EmptyState icon={GraduationCap} title="The course is on its way" body="The daily lessons are being written. Your plan works as before until they arrive." />
        </div>
      </PageShell>
    );

  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Course · B2 to C2"
        title="Your course"
        subtitle={`${total} lessons over ${Math.ceil(total / 5)} weeks, taught in order like a class. Each study day opens with a revision of the last lesson, then teaches the next one.`}
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Next lesson */}
        <section className="hero rise relative overflow-hidden p-5 sm:p-7" aria-labelledby="next-lesson">
          <p className="eyebrow">{next ? `Up next · Lesson ${next.number} of ${total}` : "Course complete"}</p>
          {next ? (
            <>
              <h2 id="next-lesson" className="mt-2 text-[1.7rem] leading-tight font-medium tracking-tight text-balance">
                {next.title}
              </h2>
              <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-hero-muted">{next.objective}</p>
              <p className="mt-3 text-sm text-hero-muted">
                {FOCUS_LABEL[next.focus]} · Week {next.week} · Stage {next.stage}, {STAGES[next.stage as StageNum].name}
              </p>
              <Button asChild size="lg" className="tap mt-5 h-12 rounded-2xl px-6 text-[15px]">
                <Link href={`/course/${next.id}`}>
                  Start Lesson {next.number} <ArrowRight />
                </Link>
              </Button>
            </>
          ) : (
            <h2 id="next-lesson" className="mt-2 text-[1.7rem] leading-tight font-medium tracking-tight">
              All {total} lessons finished. Keep revising from the map below.
            </h2>
          )}
          <div className="mt-6">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-hero-muted">Finished</span>
              <span className="numeral font-medium">
                {finished} / {total}
              </span>
            </div>
            <div className="meter mt-2" role="img" aria-label={`${finished} of ${total} lessons finished`}>
              <div style={{ width: `${(finished / total) * 100}%` }} />
            </div>
          </div>
        </section>

        {/* How a day works */}
        <section className="surface p-5 sm:p-6" aria-labelledby="your-day">
          <h2 id="your-day" className="flex items-center gap-2 text-lg font-medium">
            <Sun className="size-5 text-flame-ink" aria-hidden /> How every study day works
          </h2>
          <ol className="mt-4 grid gap-3.5">
            {DAY.map(({ icon: Icon, title, body }, k) => (
              <li key={title} className="flex gap-3">
                <span className="tint-icon numeral size-8 shrink-0 text-sm font-medium" aria-hidden>
                  {k + 1}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Icon className="size-4 text-flame-ink" aria-hidden /> {title}
                  </span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{body}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 flex gap-2 border-t pt-4 text-sm leading-relaxed text-muted-foreground">
            <Moon className="mt-0.5 size-4 shrink-0" aria-hidden />
            The sixth study day is a review lesson of the week. The rest day is a 10-minute weekly reflection. A missed day never skips a lesson.
          </p>
        </section>
      </div>

      {/* The map */}
      <h2 className="mt-10 text-[1.35rem] leading-tight font-medium tracking-tight">All lessons</h2>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3">
        {([1, 2, 3, 4] as const).map((stage) => {
          const lessons = LESSON_REFS.filter((l) => l.stage === stage);
          if (lessons.length === 0) return null;
          const stageDone = lessons.filter((l) => s.finished.has(l.id)).length;
          const weeks = [...new Set(lessons.map((l) => l.week))];
          return (
            <details key={stage} open={stage === currentStage} className="group surface overflow-hidden">
              <summary className="tap flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-5 [&::-webkit-details-marker]:hidden">
                <span className="tint-icon numeral size-10 shrink-0 font-medium">{stage}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    Stage {stage}: {STAGES[stage].name}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {STAGES[stage].from} to {STAGES[stage].to} · weeks {weeks[0]}–{weeks.at(-1)} · {stageDone}/{lessons.length} done
                  </span>
                </span>
                <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-5 border-t px-3 py-4 sm:px-5">
                {weeks.map((w) => (
                  <section key={w} aria-labelledby={`week-${w}`}>
                    <h3 id={`week-${w}`} className="px-1 text-sm font-medium">
                      Week {w}
                      {WEEK_THEMES.get(w) && <span className="font-normal text-muted-foreground"> · {WEEK_THEMES.get(w)}</span>}
                    </h3>
                    <ol className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-1.5">
                      {lessons
                        .filter((l) => l.week === w)
                        .map((l) => {
                          const done = s.finished.has(l.id);
                          const current = next?.id === l.id;
                          const best = s.best.get(l.id);
                          return (
                            <li key={l.id}>
                              <Link
                                href={`/course/${l.id}`}
                                className={cn(
                                  "lift flex items-center gap-3 rounded-2xl border px-3 py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                                  current ? "border-flame/60 bg-flame/8 shadow-card" : done ? "bg-card" : "border-dashed bg-card/50",
                                )}
                              >
                                <span
                                  className={cn(
                                    "numeral grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium",
                                    done ? "bg-success text-card" : current ? "bg-flame text-on-color" : "border text-muted-foreground",
                                  )}
                                  aria-hidden
                                >
                                  {done ? <Check className="size-4" strokeWidth={3} /> : l.number}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[15px] font-medium">{l.title}</span>
                                  <span className="block text-xs text-muted-foreground">
                                    Lesson {l.number} · {FOCUS_LABEL[l.focus]}
                                    {current && <span className="font-medium text-flame-ink"> · Up next</span>}
                                  </span>
                                </span>
                                {done && best && (
                                  <span className="numeral shrink-0 text-sm text-muted-foreground tabular-nums" aria-label={`Best ${best.correct} of ${best.total}`}>
                                    {best.correct}/{best.total}
                                  </span>
                                )}
                                <span className="sr-only">{done ? "(done)" : current ? "(up next)" : "(not started)"}</span>
                              </Link>
                            </li>
                          );
                        })}
                    </ol>
                  </section>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </PageShell>
  );
}
