"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { saveGrammarAttempt } from "@/app/(app)/deck/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { GrammarUnit } from "@/content/schemas";
import { isCorrectAnswer } from "@/lib/domain/answers";
import { useStopwatch } from "@/lib/hooks";
import { cn } from "@/lib/utils";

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
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="text-xl font-medium">The rule</h2>
          <p className="mt-2 leading-relaxed">{unit.rule}</p>
          <h3 className="mt-5 text-sm font-medium text-muted-foreground">Examples</h3>
          <ul className="mt-2 grid gap-1.5 font-serif text-[16px]">
            {unit.examples.map((e) => (
              <li key={e} className="border-l-2 border-grammar pl-3">
                {e}
              </li>
            ))}
          </ul>
          <h3 className="mt-5 text-sm font-medium text-muted-foreground">The typical error</h3>
          <p className="mt-2">
            <span className="text-muted-foreground line-through decoration-destructive/60">{unit.typicalError.wrong}</span>
            <br />
            <span className="font-medium">{unit.typicalError.right}</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{unit.typicalError.why}</p>
        </section>
        <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={() => (setPhase("items"), sw.start())}>
          Start the 10 questions
        </Button>
      </div>
    );
  }

  if (phase === "done") {
    const correct = answers.filter((a) => a.correct).length;
    return (
      <div className="grid gap-4">
        <div className="rounded-2xl border bg-card p-6 text-center">
          <p className="numeral text-6xl">
            {correct}
            <span className="text-3xl text-muted-foreground">/10</span>
          </p>
          <p className="mt-2 text-muted-foreground">{correct >= 9 ? "Strong. Use it in your next text." : correct >= 6 ? "Good. Review the ones you missed." : "Read the rule again tomorrow and retry."}</p>
        </div>
        <ul className="grid gap-2">
          {unit.items.map((it, k) => {
            const a = answers[k];
            return (
              <li key={it.id} className="flex gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
                {a?.correct ? <Check className="size-5 shrink-0 text-success" /> : <X className="size-5 shrink-0 text-destructive" />}
                <span>
                  <span className="block">{it.prompt}</span>
                  <span className="block font-medium">{it.answer}</span>
                  {!a?.correct && a?.given && <span className="block text-muted-foreground">You: {a.given}</span>}
                </span>
              </li>
            );
          })}
        </ul>
        <Button size="lg" className="tap h-14 rounded-2xl" onClick={() => router.push(taskId ? "/today" : "/library")}>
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
    <div className="grid gap-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{item.kind === "mc" ? "Choose the answer" : item.kind === "gap" ? "Fill the gap" : "Correct the sentence"}</span>
        <span className="tabular-nums">{i + 1} / 10</span>
      </div>
      <div className="rounded-3xl border bg-card p-6">
        <p className="font-serif text-xl leading-relaxed">{item.prompt}</p>
        <div className="mt-5">
          {item.kind === "mc" ? (
            <div className="grid gap-2" role="radiogroup" aria-label="Options">
              {item.options!.map((o) => {
                const sel = given === o;
                const isAns = checked && isCorrectAnswer(o, item.answer, item.accept);
                return (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={sel}
                    disabled={checked}
                    onClick={() => setGiven(o)}
                    className={cn(
                      "tap rounded-xl border px-4 py-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      sel && !checked && "border-primary ring-1 ring-primary",
                      isAns && "border-success bg-success/10",
                      checked && sel && !isAns && "border-destructive bg-destructive/5",
                    )}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          ) : item.kind === "gap" ? (
            <Input aria-label="Your answer" value={given} disabled={checked} onChange={(e) => setGiven(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} className="h-12 rounded-xl text-base" autoCapitalize="none" autoComplete="off" />
          ) : (
            <Textarea aria-label="Corrected sentence" value={given} disabled={checked} onChange={(e) => setGiven(e.target.value)} className="min-h-20 rounded-xl text-base" placeholder="Write the whole sentence correctly." />
          )}
        </div>
        {checked && (
          <div role="status" className={cn("mt-4 rounded-xl px-4 py-3", correct ? "bg-success/10" : "bg-destructive/5")}>
            <p className="font-medium">{correct ? "Correct." : `Answer: ${item.answer}`}</p>
            <p className="mt-1 text-sm text-muted-foreground">{item.explanation}</p>
          </div>
        )}
      </div>
      <Button size="lg" className="tap h-14 rounded-2xl text-base" disabled={!given.trim() || pending} onClick={submit}>
        {!checked ? "Check" : i + 1 < unit.items.length ? "Next" : "See my score"}
      </Button>
    </div>
  );
}
