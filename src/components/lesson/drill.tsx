"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { GrammarItem } from "@/content/schemas";
import { isCorrectAnswer } from "@/lib/domain/answers";
import { cn } from "@/lib/utils";
import { ResultMark } from "@/components/task/bits";

export type DrillQuestion = GrammarItem & { lesson?: number };
export type DrillAnswer = { itemId: string; given: string; correct: boolean };

const KIND_LABEL: Record<GrammarItem["kind"], string> = { mc: "Choose the answer", gap: "Fill the gap", correct: "Correct the sentence" };

/** One question at a time, marked against fixed answers, with the explanation after each. No AI. */
export function Drill({
  items,
  onDone,
  label,
  finishLabel = "Finish",
  showLesson = false,
}: {
  items: DrillQuestion[];
  onDone: (answers: DrillAnswer[]) => void;
  label: string;
  finishLabel?: string;
  /** Tag each question with the lesson it comes from (revision and review). */
  showLesson?: boolean;
}) {
  const [i, setI] = useState(0);
  const [given, setGiven] = useState("");
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<DrillAnswer[]>([]);
  const item = items[i];
  if (!item) return null;
  const correct = checked && isCorrectAnswer(given, item.answer, item.accept ?? []);
  const last = i + 1 >= items.length;

  const submit = () => {
    if (!given.trim()) return;
    if (!checked) {
      setChecked(true);
      return;
    }
    const next = [...answers, { itemId: item.id, given: given.trim(), correct }];
    setAnswers(next);
    setGiven("");
    setChecked(false);
    if (last) onDone(next);
    else setI(i + 1);
  };

  return (
    <div className="mx-auto grid w-full max-w-xl gap-4">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">
            {label} · {KIND_LABEL[item.kind]}
          </span>
          <span className="numeral text-sm text-muted-foreground tabular-nums">
            {i + 1} / {items.length}
          </span>
        </div>
        <div className="mt-2 flex gap-1" aria-hidden>
          {items.map((it, k) => (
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
      <div key={item.id} className="surface-raised rise p-5 sm:p-7">
        {showLesson && item.lesson != null && <p className="mb-2 text-xs font-medium text-flame-ink">From Lesson {item.lesson}</p>}
        <p className="font-serif text-[1.3rem] leading-relaxed">{item.prompt}</p>
        <div className="mt-5">
          {item.kind === "mc" ? (
            <div className="grid gap-2.5" role="radiogroup" aria-label="Options">
              {(item.options ?? []).map((o, k) => {
                const sel = given === o;
                const isAns = checked && isCorrectAnswer(o, item.answer, item.accept ?? []);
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
              data-gramm="false"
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
          <div
            role="status"
            className={cn("rise mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3.5", correct ? "border-success/30 bg-success/10" : "border-destructive/30 bg-destructive/5")}
          >
            <ResultMark ok={correct} className="mt-0.5" />
            <div className="min-w-0">
              <p className={cn("font-medium", correct ? "text-success" : "text-foreground")}>{correct ? "Correct." : `Answer: ${item.answer}`}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.explanation}</p>
            </div>
          </div>
        )}
      </div>
      <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" disabled={!given.trim()} onClick={submit}>
        {!checked ? (
          <>
            <Check /> Check
          </>
        ) : last ? (
          finishLabel
        ) : (
          <>
            Next <ArrowRight />
          </>
        )}
      </Button>
    </div>
  );
}
