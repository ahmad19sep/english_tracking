"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Eraser, Lightbulb, type LucideIcon, PenLine, RotateCcw, Shuffle, TextCursorInput, Undo2, X } from "lucide-react";
import { ProgressRing } from "@/components/progress-ring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SentencePattern } from "@/content/schemas";
import { isCorrectAnswer } from "@/lib/domain/answers";
import { shuffleWords } from "@/lib/domain/library";
import { cn } from "@/lib/utils";
import { Frame } from "./frame";

type Kind = "unscramble" | "gap" | "transform";
const KINDS: Kind[] = ["unscramble", "gap", "transform"];
const KIND: Record<Kind, { name: string; icon: LucideIcon }> = {
  unscramble: { name: "Word order", icon: Shuffle },
  gap: { name: "Gap fill", icon: TextCursorInput },
  transform: { name: "Rewrite", icon: PenLine },
};
const WRITING_TINT = { "--tint": "var(--writing)" } as React.CSSProperties;

/** Practice for one function: each pattern gets one drill, cycling unscramble → gap → transform. Auto-marked. */
export function SentenceDrills({ patterns }: { patterns: SentencePattern[] }) {
  const items = useMemo(() => patterns.map((p, i) => ({ p, kind: KINDS[i % 3] })), [patterns]);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);

  if (i >= items.length) {
    const right = results.filter(Boolean).length;
    return (
      <div className="grid gap-4">
        <div className="surface-raised rise grid justify-items-center gap-4 px-5 py-8 text-center">
          <ProgressRing value={right} max={items.length} size={148} stroke={12} label={`${right} of ${items.length} correct`}>
            <p className="numeral text-[2.6rem] leading-none font-medium">
              {right}
              <span className="text-2xl text-muted-foreground">/{items.length}</span>
            </p>
          </ProgressRing>
          <div>
            <p className="font-heading text-[1.45rem] leading-tight font-medium">{right === items.length ? "All correct." : right >= items.length * 0.7 ? "Solid work." : "Good practice."}</p>
            <p className="mx-auto mt-1.5 max-w-sm text-[15px] leading-relaxed text-muted-foreground">Use two of these patterns in your next writing task.</p>
          </div>
          <Button size="lg" className="tap h-12 rounded-2xl px-6" onClick={() => (setI(0), setResults([]))}>
            <RotateCcw /> Practice again
          </Button>
        </div>
        <div className="surface p-4 sm:p-5">
          <p className="eyebrow">Your answers</p>
          <ul className="mt-3 grid gap-1">
            {items.map(({ p, kind }, n) => (
              <li key={p.id} className="flex items-start gap-3 border-b py-2.5 last:border-b-0">
                <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", results[n] ? "bg-success text-card" : "bg-destructive/12 text-destructive")}>
                  {results[n] ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : <X className="size-3.5" strokeWidth={3} aria-hidden />}
                  <span className="sr-only">{results[n] ? "Correct:" : "Wrong:"}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <Frame text={p.pattern} className="font-serif text-[1.02rem] leading-snug" />
                  <span className="mt-0.5 block text-xs text-muted-foreground">{KIND[kind].name}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }
  const { p, kind } = items[i];
  return (
    <div className="grid gap-3.5">
      <div>
        <p className="text-sm text-muted-foreground">
          <span className="numeral text-base font-medium text-foreground">
            {i + 1} of {items.length}
          </span>{" "}
          · {kind === "unscramble" ? "Put the words in order" : kind === "gap" ? "Fill the gap" : p.drill.transform.instruction}
        </p>
        <div className="mt-2.5 flex gap-1" aria-hidden>
          {items.map((_, n) => (
            <span
              key={n}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                n < results.length ? (results[n] ? "bg-success" : "bg-destructive/45") : n === i ? "bg-flame" : "bg-foreground/10",
              )}
            />
          ))}
        </div>
      </div>
      <Drill key={`${p.id}-${kind}`} p={p} kind={kind} last={i === items.length - 1} onNext={(ok) => (setResults((r) => [...r, ok]), setI((x) => x + 1))} />
    </div>
  );
}

const TILE =
  "tap inline-flex items-center justify-center rounded-[0.7rem] px-3.5 text-[15px] font-medium outline-none transition-[transform,background-color,border-color,box-shadow] focus-visible:ring-3 focus-visible:ring-ring/50";

function Drill({ p, kind, last, onNext }: { p: SentencePattern; kind: Kind; last: boolean; onNext: (ok: boolean) => void }) {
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
  const KindIcon = KIND[kind].icon;

  return (
    <div className="surface-raised rise grid gap-5 p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="tint-icon size-10 shrink-0" style={WRITING_TINT}>
          <KindIcon className="size-5 text-writing-ink" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[0.72rem] leading-4 font-semibold tracking-[0.12em] text-writing-ink uppercase">{KIND[kind].name}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Pattern:</span> <Frame text={p.pattern} className="font-serif text-[15px]" />
          </p>
        </div>
      </div>

      {kind === "unscramble" && (
        <div className="grid gap-3.5">
          <div
            className={cn(
              "flex min-h-[4.5rem] flex-wrap content-start items-start gap-2 rounded-2xl border-2 border-dashed p-2.5 transition-colors",
              picked.length > 0 && "border-solid border-foreground/15 bg-background/60",
              checked && (ok ? "border-success/50 bg-success/8" : "border-destructive/40 bg-destructive/5"),
            )}
          >
            {picked.length === 0 && <p className="self-center px-2 text-sm text-muted-foreground">Tap the words below in order.</p>}
            {picked.map((wi) => (
              <button
                key={wi}
                type="button"
                disabled={checked}
                aria-label={`Remove "${words[wi]}"`}
                onClick={() => setPicked((x) => x.filter((y) => y !== wi))}
                className={cn(TILE, "animate-in bg-primary font-serif text-[1.05rem] text-primary-foreground shadow-card duration-150 zoom-in-90 fade-in active:scale-95")}
              >
                {words[wi]}
              </button>
            ))}
          </div>
          <p className="sr-only" aria-live="polite">
            {picked.length ? `Your sentence so far: ${answerText}` : ""}
          </p>
          <div className={cn("flex flex-wrap gap-2", checked && "hidden")}>
            {words.map((w, wi) => {
              const used = picked.includes(wi);
              return (
                <button
                  key={wi}
                  type="button"
                  disabled={used || checked}
                  aria-hidden={used || undefined}
                  onClick={() => setPicked((x) => [...x, wi])}
                  className={cn(
                    TILE,
                    "border border-b-[3px] font-serif text-[1.05rem]",
                    used
                      ? "border-dashed border-b bg-transparent text-transparent shadow-none"
                      : "border-foreground/15 bg-card shadow-card hover:-translate-y-0.5 hover:border-foreground/30 active:translate-y-px active:border-b disabled:opacity-50",
                  )}
                >
                  {w}
                </button>
              );
            })}
          </div>
          {!checked && picked.length > 0 && (
            <div className="-my-1 flex gap-1">
              <Button variant="ghost" className="tap rounded-xl px-3 text-muted-foreground" onClick={() => setPicked((x) => x.slice(0, -1))}>
                <Undo2 /> Undo
              </Button>
              <Button variant="ghost" className="tap rounded-xl px-3 text-muted-foreground" onClick={() => setPicked([])}>
                <Eraser /> Clear
              </Button>
            </div>
          )}
        </div>
      )}
      {kind === "gap" && (
        <div className="grid gap-3.5">
          <p className="font-serif text-[1.3rem] leading-normal text-pretty">
            <Frame text={p.drill.gap.prompt} />
          </p>
          <Input
            aria-label="Missing words"
            placeholder="Type the missing words"
            value={text}
            disabled={checked}
            onChange={(e) => setText(e.target.value)}
            className={cn("h-13 rounded-xl bg-background/60 px-4 font-serif text-[17px] md:text-[17px]", checked && "disabled:opacity-100", checked && (ok ? "border-success" : "border-destructive/60"))}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      )}
      {kind === "transform" && (
        <div className="grid gap-3.5">
          <p className="border-l-2 border-writing/50 pl-4 font-serif text-[1.25rem] leading-normal text-pretty">{p.drill.transform.prompt}</p>
          <Textarea
            aria-label="Your sentence"
            placeholder="Write your sentence"
            value={text}
            disabled={checked}
            onChange={(e) => setText(e.target.value)}
            className={cn(
              "min-h-24 rounded-xl bg-background/60 px-4 py-3 font-serif text-[17px] leading-relaxed md:text-[17px]",
              checked && "disabled:opacity-100",
              checked && (ok ? "border-success" : "border-destructive/60"),
            )}
          />
        </div>
      )}
      {checked && (
        <div role="status" className={cn("animate-in rounded-2xl border px-4 py-3.5 duration-200 fade-in slide-in-from-bottom-1", ok ? "border-success/35 bg-success/10" : "border-destructive/25 bg-destructive/5")}>
          <p className="flex items-center gap-2.5 font-medium">
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", ok ? "bg-success text-card" : "bg-destructive/12 text-destructive")}>
              {ok ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : <X className="size-3.5" strokeWidth={3} aria-hidden />}
            </span>
            {ok ? "Correct." : "Not quite. A good answer:"}
          </p>
          {!ok && <p className="mt-2 font-serif text-[1.1rem] leading-snug text-pretty">{correct}</p>}
          <p className="mt-2.5 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-grammar-ink" aria-hidden />
            <span>{p.note}</span>
          </p>
        </div>
      )}
      {!checked ? (
        <Button size="lg" className="tap h-14 rounded-2xl text-base" disabled={kind === "unscramble" ? picked.length !== words.length : !text.trim()} onClick={() => setChecked(true)}>
          Check
        </Button>
      ) : (
        <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={() => onNext(ok)}>
          {last ? "See my score" : "Next"} <ArrowRight />
        </Button>
      )}
    </div>
  );
}
