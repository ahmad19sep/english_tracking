"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReadingQuestion } from "@/content/schemas";
import { scoreQuiz } from "@/lib/domain/library";
import { cn } from "@/lib/utils";

/** Multiple-choice comprehension questions. Answers are checked all together at the end. */
export function Quiz({ questions, onDone }: { questions: ReadingQuestion[]; onDone: (correct: number) => void }) {
  const [chosen, setChosen] = useState<Array<string | null>>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const score = scoreQuiz(questions, chosen);

  return (
    <div className="grid gap-4">
      <ol className="grid gap-4">
        {questions.map((q, qi) => (
          <li key={qi} className="rounded-2xl border bg-card p-4">
            <p className="font-medium">
              {qi + 1}. {q.q}
            </p>
            <div className="mt-3 grid gap-2" role="radiogroup" aria-label={`Question ${qi + 1}`}>
              {q.options.map((o) => {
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
                      "tap flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      sel && !checked && "border-primary ring-1 ring-primary",
                      right && "border-success bg-success/10",
                      wrong && "border-destructive bg-destructive/5",
                    )}
                  >
                    {right && <Check className="size-4 shrink-0 text-success" aria-label="Correct answer" />}
                    {wrong && <X className="size-4 shrink-0 text-destructive" aria-label="Your answer, wrong" />}
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
            {checked && <p className="mt-2 text-sm text-muted-foreground">{q.explanation}</p>}
          </li>
        ))}
      </ol>
      {!checked ? (
        <Button
          size="lg"
          className="tap h-12 rounded-2xl"
          disabled={chosen.some((c) => c == null)}
          onClick={() => {
            setChecked(true);
            onDone(score);
          }}
        >
          Check my answers
        </Button>
      ) : (
        <p role="status" className="text-center font-medium">
          {score} of {questions.length} correct.
        </p>
      )}
    </div>
  );
}
