"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowRight,
  BookOpenText,
  Check,
  ExternalLink,
  GraduationCap,
  Headphones,
  Home,
  Lightbulb,
  ListChecks,
  MessageCircleQuestion,
  Mic,
  PenLine,
  PlayCircle,
  Search,
  Sparkles,
  Target,
  Volume2,
} from "lucide-react";
import { saveLessonLog } from "@/app/(app)/lesson/actions";
import { CopyButton } from "@/components/copy-button";
import { speakText } from "@/components/library/glossary-term";
import { ProgressRing } from "@/components/progress-ring";
import { ResultMark } from "@/components/task/bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Lesson } from "@/content/schemas";
import { FOCUS_LABEL, produceCheckPrompt } from "@/lib/domain/lessons";
import { countWords } from "@/lib/domain/text";
import { useDraft, useStopwatch } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Drill, type DrillAnswer } from "./drill";

export type ResourceLink = { label: string; url: string; type: "youtube" | "dictionary" | "youglish" | "source" };

const STEPS = ["Learn", "Practice", "Use it", "Exit ticket", "Done"] as const;
type Step = "intro" | (typeof STEPS)[number];

const RESOURCE_ICON = { youtube: PlayCircle, dictionary: Search, youglish: Headphones, source: BookOpenText } as const;

/** Plain-text teaching: paragraphs split by blank lines, "- " lines become a list. */
export function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("grid gap-3", className)}>
      {text.split(/\n\s*\n/).map((para, i) => {
        const lines = para.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length > 0 && lines.every((l) => l.startsWith("- ")))
          return (
            <ul key={i} className="grid gap-1.5 pl-1">
              {lines.map((l) => (
                <li key={l} className="flex gap-2.5">
                  <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-flame" aria-hidden />
                  <span>{l.slice(2)}</span>
                </li>
              ))}
            </ul>
          );
        return <p key={i}>{lines.join(" ")}</p>;
      })}
    </div>
  );
}

export function ResourceList({ resources }: { resources: ResourceLink[] }) {
  if (resources.length === 0) return null;
  return (
    <ul className="grid gap-2">
      {resources.map((r) => {
        const Icon = RESOURCE_ICON[r.type];
        return (
          <li key={r.url}>
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="lift flex items-center gap-3 rounded-2xl border bg-card px-4 py-3 shadow-card outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="tint-icon size-9 shrink-0">
                <Icon className="size-4 text-flame-ink" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-[15px] leading-snug font-medium">{r.label}</span>
              <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function Stepper({ step }: { step: Step }) {
  const at = STEPS.indexOf(step as (typeof STEPS)[number]);
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Lesson steps">
      {STEPS.map((s, k) => (
        <li key={s} className="min-w-0" aria-current={k === at ? "step" : undefined}>
          <span className={cn("block h-1.5 rounded-full transition-colors", k < at ? "bg-success" : k === at ? "bg-flame" : "bg-foreground/10")} aria-hidden />
          <span className={cn("mt-1.5 block truncate text-[11px] leading-tight sm:text-xs", k === at ? "font-medium text-foreground" : "text-muted-foreground")}>
            {k < at && <span className="sr-only">Done: </span>}
            {s}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function LessonView({
  lesson,
  resources,
  taskId,
  alreadyDone,
  level,
  finishHref,
  finishLabel,
}: {
  lesson: Lesson;
  resources: ResourceLink[];
  taskId: string | null;
  /** Finished before: study it again without saving a second result. */
  alreadyDone: boolean;
  level: string;
  finishHref: string;
  finishLabel: string;
}) {
  const sw = useStopwatch();
  const [step, setStep] = useState<Step>("intro");
  const [practice, setPractice] = useState<DrillAnswer[]>([]);
  const [exit, setExit] = useState<DrillAnswer[]>([]);
  const [text, setText] = useDraft(`lesson:${lesson.id}:produce`);
  const [added, setAdded] = useState(0);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const go = (s: Step) => {
    setStep(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const sentences = text.split(/[.!?]+/).filter((s) => countWords(s) >= 3).length;

  const finish = (exitAnswers: DrillAnswer[]) => {
    setExit(exitAnswers);
    sw.pause();
    if (alreadyDone) return go("Done");
    start(async () => {
      const r = await saveLessonLog({
        kind: "lesson",
        lessonId: lesson.id,
        taskId,
        answers: [...practice, ...exitAnswers],
        produced: text,
        minutes: Math.max(1, Math.round(sw.elapsed / 60)),
        addToDeck: true,
      });
      if (r.error) toast.error(r.error);
      else {
        setSaved(true);
        setAdded(r.added ?? 0);
      }
      go("Done");
    });
  };

  if (step === "intro") {
    return (
      <div className="grid gap-4">
        <section className="surface p-5 sm:p-7">
          <p className="eyebrow">
            Lesson {lesson.number} · {FOCUS_LABEL[lesson.focus]} · Week {lesson.week}
          </p>
          <div className="mt-3 flex items-start gap-3">
            <span className="tint-icon size-10 shrink-0">
              <Target className="size-5 text-flame-ink" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg leading-snug font-medium">Today&apos;s goal</h2>
              <p className="mt-1 text-[17px] leading-relaxed">{lesson.objective}</p>
            </div>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{lesson.why}</p>
          <div className="mt-5 rounded-2xl border border-dashed bg-muted/30 p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <MessageCircleQuestion className="size-4 text-flame-ink" aria-hidden /> Warm-up: think about this for a moment
            </p>
            <p className="mt-1.5 font-serif text-[17px] leading-relaxed">{lesson.warmup}</p>
          </div>
          <ol className="mt-5 grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
            {[
              "Learn: the teaching, examples and key phrases",
              "Practice: 8 questions, marked as you go",
              `Use it: ${lesson.produce.sentences} sentences of your own`,
              "Exit ticket: 3 questions. Tomorrow starts with them.",
            ].map((s, k) => (
              <li key={s} className="flex gap-2">
                <span className="numeral w-4 shrink-0 text-foreground">{k + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </section>
        {alreadyDone && <p className="text-center text-sm text-muted-foreground">You finished this lesson before. Studying it again does not change your result.</p>}
        <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => (sw.start(), go("Learn"))}>
          <GraduationCap /> Start the lesson
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <Stepper step={step} />

      {step === "Learn" && (
        <>
          {lesson.teach.map((t, k) => (
            <section key={t.heading} className="surface p-5 sm:p-7">
              <h2 className="flex items-baseline gap-3 text-xl leading-snug font-medium">
                {/* Some lessons number their own headings ("Step 1: ..."). */}
                {!/^(step|part)\s*\d/i.test(t.heading) && <span className="numeral text-flame-ink">{k + 1}</span>}
                {t.heading}
              </h2>
              <Prose text={t.body} className="mt-3 max-w-[68ch] text-[17px] leading-[1.7]" />
            </section>
          ))}

          <section className="surface p-5 sm:p-7">
            <h2 className="eyebrow font-sans">Examples</h2>
            <ul className="mt-3 grid gap-3">
              {lesson.examples.map((e) => (
                <li key={e.text} className="border-l-2 border-flame pl-3.5">
                  <p className="font-serif text-[17px] leading-relaxed">{e.text}</p>
                  {e.note && <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{e.note}</p>}
                </li>
              ))}
            </ul>
          </section>

          <section className="surface p-5 sm:p-7">
            <h2 className="eyebrow font-sans">Watch out</h2>
            <ul className="mt-3 grid gap-3">
              {lesson.mistakes.map((m) => (
                <li key={m.wrong} className="grid gap-2 rounded-2xl border bg-muted/40 p-4">
                  <p className="flex items-start gap-2.5">
                    <ResultMark ok={false} className="mt-0.5" />
                    <span className="text-muted-foreground line-through decoration-destructive/60">{m.wrong}</span>
                    <span className="sr-only">(wrong)</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <ResultMark ok className="mt-0.5" />
                    <span className="font-medium">{m.right}</span>
                  </p>
                  <p className="pl-[2.125rem] text-sm leading-relaxed text-muted-foreground">{m.why}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="surface p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-xl leading-snug font-medium">
              <Sparkles className="size-5 text-flame-ink" aria-hidden /> Language to keep
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">These go into your deck when you finish. Tap the speaker to hear each one.</p>
            <ul className="mt-4 grid gap-2.5">
              {lesson.language.map((l) => (
                <li key={l.phrase} className="flex items-start gap-3 rounded-2xl border bg-card px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{l.phrase}</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">{l.meaning}</p>
                    <p className="mt-1 font-serif text-[15px] leading-relaxed">{l.example}</p>
                  </div>
                  <Button variant="outline" size="icon" className="tap shrink-0 rounded-full" onClick={() => speakText(l.example)} aria-label={`Hear the example for "${l.phrase}"`}>
                    <Volume2 />
                  </Button>
                </li>
              ))}
            </ul>
          </section>

          {resources.length > 0 && (
            <section className="surface p-5 sm:p-7">
              <h2 className="eyebrow font-sans">Go deeper (optional, opens outside the app)</h2>
              <div className="mt-3">
                <ResourceList resources={resources} />
              </div>
            </section>
          )}

          <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => go("Practice")}>
            <ListChecks /> Practice: 8 questions
          </Button>
        </>
      )}

      {step === "Practice" && (
        <Drill
          key="practice"
          label="Practice"
          items={lesson.practice}
          finishLabel="Next: use it yourself"
          onDone={(a) => {
            setPractice(a);
            go("Use it");
          }}
        />
      )}

      {step === "Use it" && (
        <div className="mx-auto grid w-full max-w-xl gap-4">
          <section className="surface-raised p-5 sm:p-7">
            <p className="flex items-center gap-2 text-sm font-medium text-flame-ink">
              {lesson.produce.mode === "say" ? <Mic className="size-4" aria-hidden /> : <PenLine className="size-4" aria-hidden />}
              {lesson.produce.mode === "say" ? "Say it, then write it down" : "Write it"}
            </p>
            <p className="mt-2 text-[17px] leading-relaxed">{lesson.produce.task}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Phrases to use">
              {lesson.language.map((l) => (
                <li key={l.phrase} className="rounded-full border bg-muted/40 px-2.5 py-1 text-xs font-medium">
                  {l.phrase}
                </li>
              ))}
            </ul>
            <Textarea
              aria-label="Your sentences"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-4 min-h-40 rounded-2xl bg-muted/30 px-4 py-3 font-serif text-[17px] leading-relaxed md:text-[17px]"
              placeholder={lesson.produce.mode === "say" ? "Say each sentence out loud first. Then type it here." : "Write your sentences here."}
              data-gramm="false"
              data-gramm_editor="false"
              data-enable-grammarly="false"
            />
            <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
              <span className="font-medium text-foreground tabular-nums">{sentences}</span> of {lesson.produce.sentences} sentences
            </p>
            {sentences > 0 && (
              <div className="mt-4 rounded-2xl border bg-muted/30 p-4">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <Lightbulb className="size-4 text-flame-ink" aria-hidden /> Want feedback? (optional)
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Copy a ready prompt with your sentences, paste it into ChatGPT or Claude, and read the corrections.</p>
                <CopyButton className="mt-3" label="Copy the check prompt" text={produceCheckPrompt(lesson, text, level)} />
              </div>
            )}
          </section>
          <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" disabled={sentences === 0} onClick={() => go("Exit ticket")}>
            Exit ticket: 3 questions <ArrowRight />
          </Button>
          {sentences === 0 && (
            <button type="button" className="tap mx-auto rounded-lg px-3 text-sm text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50" onClick={() => go("Exit ticket")}>
              Skip this step today
            </button>
          )}
        </div>
      )}

      {step === "Exit ticket" && <Drill key="exit" label="Exit ticket" items={lesson.exit} finishLabel={pending ? "Saving…" : "Finish the lesson"} onDone={finish} />}

      {step === "Done" && (
        <div className="grid gap-4">
          {(() => {
            const all = [...practice, ...exit];
            const correct = all.filter((a) => a.correct).length;
            const exitOk = exit.filter((a) => a.correct).length;
            return (
              <div className="surface-raised rise grid justify-items-center gap-3 p-6 text-center sm:p-8">
                <ProgressRing value={correct} max={Math.max(1, all.length)} size={140} stroke={12} label={`${correct} of ${all.length} correct`}>
                  <p className="numeral text-5xl leading-none font-medium">
                    {correct}
                    <span className="text-xl text-muted-foreground">/{all.length}</span>
                  </p>
                </ProgressRing>
                <h2 className="text-2xl font-medium tracking-tight">Lesson {lesson.number} {saved || alreadyDone ? "done" : "finished"}</h2>
                <p className="max-w-sm text-[15px] leading-relaxed text-muted-foreground">
                  {exitOk === 3
                    ? "Every exit question right. You have it."
                    : exitOk === 2
                      ? "Nearly there. Tomorrow's revision will ask the exit questions again."
                      : "This one needs another look. Tomorrow starts with a revision of it."}
                </p>
                {added > 0 && (
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1 text-sm font-medium text-success">
                    <Check className="size-4" aria-hidden /> {added} phrases added to your deck
                  </p>
                )}
              </div>
            );
          })()}

          <section className="surface p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-medium">
              <Home className="size-5 text-flame-ink" aria-hidden /> Homework for today
            </h2>
            <p className="mt-2 text-[16px] leading-relaxed">{lesson.homework}</p>
          </section>

          {resources.length > 0 && (
            <section className="surface p-5 sm:p-6">
              <h2 className="text-lg font-medium">Go deeper</h2>
              <p className="mt-1 text-sm text-muted-foreground">Optional. These open outside the app.</p>
              <div className="mt-3">
                <ResourceList resources={resources} />
              </div>
            </section>
          )}

          <Button asChild size="lg" className="tap h-14 rounded-2xl text-base shadow-raised">
            <Link href={finishHref}>{finishLabel}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
