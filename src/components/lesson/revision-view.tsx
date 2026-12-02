"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, History, RotateCcw } from "lucide-react";
import { saveLessonLog } from "@/app/(app)/lesson/actions";
import { ProgressRing } from "@/components/progress-ring";
import { Button } from "@/components/ui/button";
import type { DrillItem, RecallCard } from "@/lib/domain/lessons";
import { useStopwatch } from "@/lib/hooks";
import { Drill, type DrillAnswer } from "./drill";
import { RecallCards } from "./recall-cards";

type Step = "intro" | "recall" | "quiz" | "done";

/**
 * Revision of the last lesson (the warm-up that opens each day) and the weekly review lesson.
 * Recall the phrases, answer the questions again, see what still needs work.
 */
export function RevisionView({
  kind,
  logLessonId,
  lessons,
  cards,
  items,
  taskId,
  alreadyDone,
  finishHref,
  finishLabel,
}: {
  kind: "revision" | "review";
  /** Stored with the result: the revised lesson, or the first lesson a review covers. */
  logLessonId: string;
  lessons: Array<{ id: string; number: number; title: string; objective: string }>;
  cards: RecallCard[];
  items: DrillItem[];
  taskId: string | null;
  alreadyDone: boolean;
  finishHref: string;
  finishLabel: string;
}) {
  const sw = useStopwatch();
  const [step, setStep] = useState<Step>("intro");
  const [known, setKnown] = useState(0);
  const [answers, setAnswers] = useState<DrillAnswer[]>([]);
  const [pending, start] = useTransition();
  const review = kind === "review";
  const go = (s: Step) => {
    setStep(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const finish = (a: DrillAnswer[]) => {
    setAnswers(a);
    sw.pause();
    if (alreadyDone) return go("done");
    start(async () => {
      const r = await saveLessonLog({
        kind,
        lessonId: logLessonId,
        taskId,
        answers: a,
        recallKnown: known,
        recallTotal: cards.length,
        minutes: Math.max(1, Math.round(sw.elapsed / 60)),
      });
      if (r.error) toast.error(r.error);
      go("done");
    });
  };

  if (step === "intro") {
    return (
      <div className="grid gap-4">
        <section className="surface p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="tint-icon size-10 shrink-0">
              <History className="size-5 text-flame-ink" aria-hidden />
            </span>
            <h2 className="text-xl leading-snug font-medium">{review ? "This week's lessons" : "What you learned"}</h2>
          </div>
          <ul className="mt-4 grid gap-2.5">
            {lessons.map((l) => (
              <li key={l.id} className="rounded-2xl border bg-card px-4 py-3">
                <p className="text-xs font-medium text-flame-ink">Lesson {l.number}</p>
                <p className="font-medium">{l.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{l.objective}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            First recall {cards.length} phrases from memory, then answer {items.length} questions. Memory gets stronger every time you pull something back out of it.
          </p>
        </section>
        {alreadyDone && <p className="text-center text-sm text-muted-foreground">Done already. Going through it again does not change your result.</p>}
        <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => (sw.start(), go("recall"))}>
          <RotateCcw /> Start the {review ? "review" : "revision"}
        </Button>
      </div>
    );
  }

  if (step === "recall")
    return (
      <RecallCards
        cards={cards}
        showLesson={review}
        onDone={(k) => {
          setKnown(k);
          go("quiz");
        }}
      />
    );

  if (step === "quiz") return <Drill label={review ? "Review" : "Revision"} items={items} showLesson finishLabel={pending ? "Saving…" : "See my result"} onDone={finish} />;

  const correct = answers.filter((a) => a.correct).length;
  const missed = items.filter((it) => !answers.find((a) => a.itemId === it.id)?.correct);
  return (
    <div className="grid gap-4">
      <div className="surface-raised rise grid justify-items-center gap-3 p-6 text-center sm:p-8">
        <ProgressRing value={correct} max={Math.max(1, items.length)} size={140} stroke={12} label={`${correct} of ${items.length} correct`}>
          <p className="numeral text-5xl leading-none font-medium">
            {correct}
            <span className="text-xl text-muted-foreground">/{items.length}</span>
          </p>
        </ProgressRing>
        <h2 className="text-2xl font-medium tracking-tight">{review ? "Weekly review done" : "Revision done"}</h2>
        <p className="max-w-sm text-[15px] leading-relaxed text-muted-foreground">
          You remembered {known} of {cards.length} phrases.{" "}
          {missed.length === 0 ? "Everything stuck. On to new material." : "Look at the ones you missed below before you move on."}
        </p>
      </div>
      {missed.length > 0 && (
        <section className="surface p-5 sm:p-6">
          <h2 className="text-lg font-medium">Still to learn</h2>
          <ul className="mt-3 grid gap-3">
            {missed.map((it) => (
              <li key={it.id} className="rounded-2xl border bg-muted/30 px-4 py-3 text-sm leading-relaxed">
                <p className="text-xs font-medium text-flame-ink">Lesson {it.lesson}</p>
                <p className="mt-0.5 text-muted-foreground">{it.prompt}</p>
                <p className="mt-0.5 font-medium">{it.answer}</p>
                <p className="mt-0.5 text-muted-foreground">{it.explanation}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            Open a lesson again any time from the{" "}
            <Link href="/course" className="font-medium text-foreground underline underline-offset-4">
              Course
            </Link>
            .
          </p>
        </section>
      )}
      <Button asChild size="lg" className="tap h-14 rounded-2xl text-base shadow-raised">
        <Link href={finishHref}>
          {finishLabel} <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}
