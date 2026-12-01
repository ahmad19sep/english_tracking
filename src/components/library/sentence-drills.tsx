"use client";

import { useMemo, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SentencePattern } from "@/content/schemas";
import { isCorrectAnswer } from "@/lib/domain/answers";
import { shuffleWords } from "@/lib/domain/library";
import { cn } from "@/lib/utils";

type Kind = "unscramble" | "gap" | "transform";
const KINDS: Kind[] = ["unscramble", "gap", "transform"];

/** Practice for one function: each pattern gets one drill, cycling unscramble → gap → transform. Auto-marked. */
export function SentenceDrills({ patterns }: { patterns: SentencePattern[] }) {
  const items = useMemo(() => patterns.map((p, i) => ({ p, kind: KINDS[i % 3] })), [patterns]);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);

  if (i >= items.length) {
    const right = results.filter(Boolean).length;
    return (
      <div className="grid gap-3 rounded-2xl border bg-card p-6 text-center">
        <p className="numeral text-5xl">
          {right}/{items.length}
        </p>
        <p className="text-muted-foreground">Use two of these patterns in your next writing task.</p>
        <Button variant="outline" className="tap justify-self-center rounded-xl" onClick={() => (setI(0), setResults([]))}>
          <RotateCcw /> Practice again
        </Button>
      </div>
    );
  }
  const { p, kind } = items[i];
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        {i + 1} of {items.length} · {kind === "unscramble" ? "Put the words in order" : kind === "gap" ? "Fill the gap" : p.drill.transform.instruction}
      </p>
      <Drill key={`${p.id}-${kind}`} p={p} kind={kind} onNext={(ok) => (setResults((r) => [...r, ok]), setI((x) => x + 1))} />
    </div>
  );
}

function Drill({ p, kind, onNext }: { p: SentencePattern; kind: Kind; onNext: (ok: boolean) => void }) {
  const words = useMemo(() => shuffleWords(p.drill.unscramble, p.id), [p]);
  const [picked, setPicked] = useState<number[]>([]);
  const [text, setText] = useState("");
  const [checked, setChecked] = useState(false);

  const answerText = kind === "unscramble" ? picked.map((i) => words[i]).join(" ") : text;
  const ok =
    kind === "unscramble"
      ? isCorrectAnswer(answerText, p.drill.unscramble)
      : kind === "gap"
        ? isCorrectAnswer(text, p.drill.gap.answer, p.drill.gap.accept)
        : isCorrectAnswer(text, p.drill.transform.answer, p.drill.transform.accept);
  const correct = kind === "unscramble" ? p.drill.unscramble : kind === "gap" ? p.drill.gap.answer : p.drill.transform.answer;

  return (
    <div className="grid gap-4 rounded-3xl border bg-card p-5">
      <p className="text-sm">
        <span className="font-medium">Pattern:</span> {p.pattern}
      </p>
      {kind === "unscramble" && (
        <>
          <div className="min-h-14 rounded-xl border border-dashed p-3 font-serif text-lg" aria-live="polite">
            {picked.length ? answerText : <span className="text-sm text-muted-foreground">Tap the words below in order.</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {words.map((w, wi) => (
              <button
                key={wi}
                type="button"
                disabled={picked.includes(wi) || checked}
                onClick={() => setPicked((x) => [...x, wi])}
                className="tap rounded-xl border bg-background px-3 text-sm disabled:opacity-30"
              >
                {w}
              </button>
            ))}
          </div>
          {!checked && picked.length > 0 && (
            <Button variant="ghost" size="sm" className="tap justify-self-start" onClick={() => setPicked((x) => x.slice(0, -1))}>
              Undo
            </Button>
          )}
        </>
      )}
      {kind === "gap" && (
        <>
          <p className="font-serif text-lg">{p.drill.gap.prompt}</p>
          <Input aria-label="Missing words" value={text} disabled={checked} onChange={(e) => setText(e.target.value)} className="h-12 rounded-xl" autoCapitalize="none" />
        </>
      )}
      {kind === "transform" && (
        <>
          <p className="font-serif text-lg">{p.drill.transform.prompt}</p>
          <Textarea aria-label="Your sentence" value={text} disabled={checked} onChange={(e) => setText(e.target.value)} className="min-h-20 rounded-xl" />
        </>
      )}
      {checked && (
        <div role="status" className={cn("rounded-xl px-4 py-3", ok ? "bg-success/10" : "bg-muted")}>
          <p className="flex items-center gap-2 font-medium">
            {ok ? <Check className="size-4 text-success" /> : <X className="size-4 text-destructive" />} {ok ? "Correct." : correct}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{p.note}</p>
        </div>
      )}
      {!checked ? (
        <Button size="lg" className="tap h-12 rounded-2xl" disabled={kind === "unscramble" ? picked.length !== words.length : !text.trim()} onClick={() => setChecked(true)}>
          Check
        </Button>
      ) : (
        <Button size="lg" className="tap h-12 rounded-2xl" onClick={() => onNext(ok)}>
          Next
        </Button>
      )}
    </div>
  );
}
