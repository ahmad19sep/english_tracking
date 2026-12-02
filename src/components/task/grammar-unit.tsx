"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, BookOpenCheck, Check } from "lucide-react";
import { saveGrammarAttempt } from "@/app/(app)/deck/actions";
import { ProgressRing } from "@/components/progress-ring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { GrammarUnit } from "@/content/schemas";
import { isCorrectAnswer } from "@/lib/domain/answers";
import { useStopwatch } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { ResultMark, tintOf } from "./bits";

const GRAMMAR = "var(--grammar)";

/** Lesson card, then 10 auto-marked items with fixed answers. Score out of 10, no AI. */
export function GrammarUnitView({ unit, taskId }: { unit: GrammarUnit; taskId: string | null }) {
  const router = useRouter();
  const sw = useStopwatch();
  const [phase, setPhase] = useState<"lesson" | "items" | "done">("lesson");
  const [i, setI] = useState(0);
  const [given, setGiven] = useState("");
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<Array<{ itemId: string; given: string; correct: boolean }>>([]);
  const [pending, start] = useTransition();
  const item = unit.items[i];

  if (phase === "lesson") {
    return (
      <div className="grid gap-4">
        <section className="surface p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="tint-icon size-10 shrink-0" style={tintOf(GRAMMAR)}>
              <BookOpenCheck className="size-5 text-grammar-ink" aria-hidden />
            </span>
            <h2 className="text-xl font-medium">The rule</h2>
          </div>
          <p className="mt-4 max-w-[68ch] text-[17px] leading-[1.7]">{unit.rule}</p>

          <h3 className="eyebrow mt-6 font-sans">Examples</h3>
          <ul className="mt-2.5 grid gap-2.5 font-serif text-[17px] leading-relaxed">
            {unit.examples.map((e) => (
              <li key={e} className="border-l-2 border-grammar pl-3.5">
                {e}
              </li>
            ))}
          </ul>

          <h3 className="eyebrow mt-6 font-sans">The typical error</h3>
          <div className="mt-2.5 grid gap-2 rounded-2xl border bg-muted/40 p-4">
            <p className="flex items-start gap-2.5">
              <ResultMark ok={false} className="mt-0.5" />
              <span className="text-muted-foreground line-through decoration-destructive/60">{unit.typicalError.wrong}</span>
            </p>
            <p className="flex items-start gap-2.5">
              <ResultMark ok className="mt-0.5" />
              <span className="font-medium">{unit.typicalError.right}</span>
            </p>
            <p className="pl-[2.125rem] text-sm leading-relaxed text-muted-foreground">{unit.typicalError.why}</p>
          </div>
        </section>
        <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => (setPhase("items"), sw.start())}>
          Start the 10 questions <ArrowRight aria-hidden />
        </Button>
      </div>
    );
  }

  if (phase === "done") {
    const correct = answers.filter((a) => a.correct).length;
    return (
      <div className="grid gap-4">
        <div className="surface-raised rise grid justify-items-center gap-4 p-6 text-center sm:p-8">
          <ProgressRing value={correct} max={10} size={148} stroke={12} label={`${correct} of 10 correct`}>
            <p className="numeral text-6xl leading-none font-medium">
              {correct}
              <span className="text-2xl text-muted-foreground">/10</span>
            </p>
          </ProgressRing>
          <p className="max-w-sm text-[17px] leading-relaxed text-muted-foreground">
            {correct >= 9 ? "Strong. Use it in your next text." : correct >= 6 ? "Good. Review the ones you missed." : "Read the rule again tomorrow and retry."}
          </p>
        </div>
        <ul className="grid gap-2">
          {unit.items.map((it, k) => {
            const a = answers[k];
            return (
              <li key={it.id} className="surface flex gap-3 px-4 py-3 text-sm leading-relaxed">
                <ResultMark ok={!!a?.correct} className="mt-0.5" />
                <span className="min-w-0">
                  <span className="sr-only">{a?.correct ? "Correct: " : "Wrong: "}</span>
                  <span className="block text-muted-foreground">{it.prompt}</span>
                  <span className="mt-0.5 block font-medium">{it.answer}</span>
                  {!a?.correct && a?.given && <span className="mt-0.5 block text-destructive">You: {a.given}</span>}
                </span>
              </li>
            );
          })}
        </ul>
        <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={() => router.push(taskId ? "/today" : "/library")}>
          {taskId ? "Back to Today" : "Back to Library"}
        </Button>
      </div>
    );
  }

  const correct = checked && isCorrectAnswer(given, item.answer, item.accept);
  const submit = () => {
    if (!checked) {
      if (!given.trim()) return;
      setChecked(true);
      return;
    }
    const next = [...answers, { itemId: item.id, given: given.trim(), correct }];
    setAnswers(next);
    setGiven("");
    setChecked(false);
    if (i + 1 < unit.items.length) setI(i + 1);
    else {
      sw.pause();
      start(async () => {
        const r = await saveGrammarAttempt({ unitId: unit.id, taskId, answers: next, minutes: Math.max(1, Math.round(sw.elapsed / 60)) });
        if (r.error) toast.error(r.error);
        setPhase("done");
      });
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-xl gap-4">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">{item.kind === "mc" ? "Choose the answer" : item.kind === "gap" ? "Fill the gap" : "Correct the sentence"}</span>
          <span className="numeral text-sm text-muted-foreground tabular-nums">{i + 1} / 10</span>
        </div>
        {/* One pip per question: green or red once answered, flame for the current one. */}
        <div className="mt-2 flex gap-1" aria-hidden>
          {unit.items.map((it, k) => (
            <span
              key={it.id}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                k < answers.length ? (answers[k].correct ? "bg-success" : "bg-destructive") : k === i ? "bg-flame" : "bg-foreground/10",
              )}
            />
          ))}
        </div>
      </div>
      <div key={item.id} className="surface-raised rise p-5 sm:p-8">
        <p className="font-serif text-[1.35rem] leading-relaxed">{item.prompt}</p>
        <div className="mt-6">
          {item.kind === "mc" ? (
            <div className="grid gap-2.5" role="radiogroup" aria-label="Options">
              {item.options!.map((o, k) => {
                const sel = given === o;
                const isAns = checked && isCorrectAnswer(o, item.answer, item.accept);
                const isWrong = checked && sel && !isAns;
                return (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={sel}
                    disabled={checked}
                    onClick={() => setGiven(o)}
                    className={cn(
                      "tap flex items-center gap-3 rounded-2xl border bg-card px-3.5 py-3 text-left text-[16px] transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      !checked && !sel && "shadow-card hover:border-foreground/30",
                      sel && !checked && "border-primary shadow-raised ring-1 ring-primary",
                      isAns && "border-success bg-success/10",
                      isWrong && "border-destructive bg-destructive/5",
                    )}
                  >
                    {isAns ? (
                      <ResultMark ok className="size-7" />
                    ) : isWrong ? (
                      <ResultMark ok={false} className="size-7" />
                    ) : (
                      <span
                        className={cn(
                          "numeral grid size-7 shrink-0 place-items-center rounded-full border text-[13px] font-medium",
                          sel ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
                        )}
                        aria-hidden
                      >
                        {String.fromCharCode(65 + k)}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">{o}</span>
                  </button>
                );
              })}
            </div>
          ) : item.kind === "gap" ? (
            <Input
              aria-label="Your answer"
              value={given}
              disabled={checked}
              onChange={(e) => setGiven(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              className="h-14 rounded-2xl bg-muted/30 px-4 font-serif text-[18px] disabled:bg-muted/30 disabled:opacity-100 md:text-[18px] dark:disabled:bg-input/30"
              placeholder="Type the missing word or words"
              autoCapitalize="none"
              autoComplete="off"
            />
          ) : (
            <Textarea
              aria-label="Corrected sentence"
              value={given}
              disabled={checked}
              onChange={(e) => setGiven(e.target.value)}
              className="min-h-24 rounded-2xl bg-muted/30 px-4 py-3 font-serif text-[17px] leading-relaxed disabled:bg-muted/30 disabled:opacity-100 md:text-[17px] dark:disabled:bg-input/30"
              placeholder="Write the whole sentence correctly."
            />
          )}
        </div>
        {checked && (
          <div role="status" className={cn("rise mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3.5", correct ? "border-success/30 bg-success/10" : "border-destructive/30 bg-destructive/5")}>
            <ResultMark ok={correct} className="mt-0.5" />
            <div className="min-w-0">
              <p className={cn("font-medium", correct ? "text-success" : "text-foreground")}>{correct ? "Correct." : `Answer: ${item.answer}`}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.explanation}</p>
            </div>
          </div>
        )}
      </div>
      <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" disabled={!given.trim() || pending} onClick={submit}>
        {!checked ? (
          <>
            <Check /> Check
          </>
        ) : i + 1 < unit.items.length ? (
          <>
            Next <ArrowRight />
          </>
        ) : (
          "See my score"
        )}
      </Button>
    </div>
  );
}
