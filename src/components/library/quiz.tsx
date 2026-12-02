"use client";

import { useState } from "react";
import { Check, Lightbulb, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReadingQuestion } from "@/content/schemas";
import { scoreQuiz } from "@/lib/domain/library";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

/** Multiple-choice comprehension questions. Answers are checked all together at the end. */
export function Quiz({ questions, onDone }: { questions: ReadingQuestion[]; onDone: (correct: number) => void }) {
  const [chosen, setChosen] = useState<Array<string | null>>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const score = scoreQuiz(questions, chosen);
  const answered = chosen.filter((c) => c != null).length;

  return (
    <div className="grid gap-4">
      <ol className="grid gap-3.5">
        {questions.map((q, qi) => {
          const gotIt = checked && chosen[qi] === q.answer;
          return (
            <li key={qi} className="surface p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "numeral mt-px grid size-7 shrink-0 place-items-center rounded-full text-sm font-medium",
                    !checked && "bg-foreground/8 text-foreground",
                    checked && (gotIt ? "bg-success text-card" : "bg-destructive/12 text-destructive"),
                  )}
                  aria-hidden
                >
                  {checked ? gotIt ? <Check className="size-4" strokeWidth={3} /> : <X className="size-4" strokeWidth={3} /> : qi + 1}
                </span>
                <p className="text-[1.05rem] leading-snug font-medium text-pretty">
                  <span className="sr-only">{qi + 1}. </span>
                  {q.q}
                </p>
              </div>
              <div className="mt-3.5 grid gap-2" role="radiogroup" aria-label={`Question ${qi + 1}`}>
                {q.options.map((o, oi) => {
                  const sel = chosen[qi] === o;
                  const right = checked && o === q.answer;
                  const wrong = checked && sel && o !== q.answer;
                  return (
                    <button
                      key={o}
                      type="button"
                      role="radio"
                      aria-checked={sel}
                      disabled={checked}
                      onClick={() => setChosen((c) => c.map((x, i) => (i === qi ? o : x)))}
                      className={cn(
                        "tap flex items-center gap-3 rounded-xl border bg-background/60 px-3 py-2.5 text-left text-[15px] leading-snug outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                        !checked && !sel && "hover:border-foreground/30 hover:bg-muted/60",
                        sel && !checked && "border-primary bg-primary/6 ring-1 ring-primary",
                        right && "border-success bg-success/10",
                        wrong && "border-destructive bg-destructive/6",
                        checked && !right && !wrong && "text-muted-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors",
                          sel && !checked && "border-primary bg-primary text-primary-foreground",
                          right && "border-success bg-success text-card",
                          wrong && "border-destructive bg-destructive/12 text-destructive",
                        )}
                      >
                        {right ? (
                          <>
                            <Check className="size-4" strokeWidth={3} aria-hidden />
                            <span className="sr-only">Correct answer: </span>
                          </>
                        ) : wrong ? (
                          <>
                            <X className="size-4" strokeWidth={3} aria-hidden />
                            <span className="sr-only">Your answer, wrong: </span>
                          </>
                        ) : (
                          <span aria-hidden>{LETTERS[oi]}</span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">{o}</span>
                    </button>
                  );
                })}
              </div>
              {checked && (
                <p className="mt-3.5 flex items-start gap-2.5 rounded-xl bg-muted/70 px-3.5 py-3 text-sm leading-relaxed">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-flame-ink" aria-hidden />
                  <span>{q.explanation}</span>
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {!checked ? (
        <div className="grid gap-2">
          <Button
            size="lg"
            className="tap h-14 rounded-2xl text-base"
            disabled={chosen.some((c) => c == null)}
            onClick={() => {
              setChecked(true);
              onDone(score);
            }}
          >
            Check my answers
          </Button>
          {answered < questions.length && (
            <p className="text-center text-xs text-muted-foreground tabular-nums">
              {answered} of {questions.length} answered
            </p>
          )}
        </div>
      ) : (
        <div className="surface flex items-center gap-4 p-4 sm:p-5">
          <span className="numeral grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-2xl font-medium text-primary-foreground" aria-hidden>
            {score}
          </span>
          <div className="min-w-0 flex-1">
            <p role="status" className="font-medium">
              {score} of {questions.length} correct.
            </p>
            <div className="mt-2 flex gap-1.5" aria-hidden>
              {questions.map((q, qi) => (
                <span key={qi} className={cn("h-1.5 flex-1 rounded-full", chosen[qi] === q.answer ? "bg-success" : "bg-destructive/35")} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
