"use client";

import { useMemo, useRef } from "react";
import { AlarmClock, Check, Pause, Play, RotateCcw, ShieldCheck } from "lucide-react";
import { CheckFlow } from "@/components/check/check-flow";
import { Button } from "@/components/ui/button";
import type { PromptKind } from "../../../content/prompts";
import { countWords } from "@/lib/domain/text";
import { formatClock, useDraft, useStopwatch } from "@/lib/hooks";
import { buildPrompt, type Provider } from "@/lib/prompts";
import { cn } from "@/lib/utils";

export type WritingTaskProps = {
  taskId: string;
  promptKind: PromptKind;
  baseVars: Record<string, string | number | null>;
  wordRange: [number, number];
  timeLimitMin: number | null;
  defaultProvider: Provider;
  initialText?: string;
  submissionKind?: "writing" | "real_work" | "reflection";
  criteriaKeys?: string[];
  placeholder?: string;
  checkLabel?: string;
};

export function WritingTask(p: WritingTaskProps) {
  const [text, setText, { clear }] = useDraft(`ascend:draft:${p.taskId}`, p.initialText ?? "");
  const sw = useStopwatch();
  const firstKey = useRef<number | null>(null);
  const words = useMemo(() => countWords(text), [text]);
  const [min, max] = p.wordRange;
  const limitSec = (p.timeLimitMin ?? 0) * 60;
  const remaining = limitSec ? limitSec - sw.elapsed : null;

  const minutesTaken = () => {
    if (sw.elapsed > 0) return Math.max(1, Math.round(sw.elapsed / 60));
    if (firstKey.current) return Math.max(1, Math.round((Date.now() - firstKey.current) / 60000));
    return 0;
  };

  // Where the count stands against the target range. Shown as words, a color and a short status.
  const state = words === 0 ? "empty" : words < min ? "under" : words > max * 1.15 ? "over" : "in";
  const tone = state === "empty" ? "text-foreground" : state === "under" ? "text-flame-ink" : state === "over" ? "text-destructive" : "text-success";
  const status = state === "empty" ? null : state === "under" ? `${min - words} to go` : state === "over" ? "Too long" : "In range";
  // The bar runs a little past the top of the range, so "over" is visible.
  const scale = max * 1.25;
  const pct = (n: number) => `${Math.min(100, (n / scale) * 100)}%`;
  const timeUp = remaining != null && remaining < 0;

  return (
    <div className="grid gap-4">
      <div className="sticky top-2 z-10 flex items-center gap-3 rounded-2xl border bg-card/92 py-1.5 pr-1.5 pl-4 shadow-raised backdrop-blur-md">
        <div className="min-w-0 flex-1 py-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm tabular-nums" aria-live="polite">
              <span className={cn("font-medium", tone)}>
                <span className="numeral text-xl leading-none">{words}</span> words
              </span>
              <span className="text-muted-foreground">
                · aim {min}–{max}
              </span>
            </p>
            {status && (
              <span className={cn("hidden shrink-0 items-center gap-1 text-xs font-medium min-[420px]:inline-flex", tone)}>
                {state === "in" && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                {status}
              </span>
            )}
          </div>
          <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
            <div className="absolute inset-y-0 bg-success/25" style={{ left: pct(min), width: pct(max - min) }} />
            <div
              className={cn(
                "absolute inset-y-0 left-0 rounded-full transition-[width] duration-300",
                state === "in" ? "bg-success" : state === "over" ? "bg-destructive" : "bg-flame",
              )}
              style={{ width: pct(words) }}
            />
          </div>
        </div>
        <div className={cn("flex shrink-0 items-center rounded-xl bg-muted/70 pl-3", timeUp && "bg-destructive/10")}>
          <span className="sr-only">{remaining != null ? "Time left" : "Time"}</span>
          <span className={cn("numeral min-w-12 text-right text-lg tabular-nums", timeUp && "text-destructive")}>
            {remaining != null ? formatClock(Math.abs(remaining)) : formatClock(sw.elapsed)}
          </span>
          <Button variant="ghost" size="icon" className="tap rounded-xl" onClick={sw.running ? sw.pause : sw.start} aria-label={sw.running ? "Pause timer" : "Start timer"}>
            {sw.running ? <Pause /> : <Play />}
          </Button>
          {sw.elapsed > 0 && !sw.running && (
            <Button variant="ghost" size="icon" className="tap -ml-1.5 rounded-xl" onClick={sw.reset} aria-label="Reset timer">
              <RotateCcw />
            </Button>
          )}
        </div>
      </div>
      {timeUp && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
          <AlarmClock className="size-4 shrink-0" aria-hidden /> Time is up. Finish your sentence and check it.
        </p>
      )}

      {/* The notebook page. */}
      <div className="surface-raised relative overflow-hidden transition-shadow focus-within:ring-3 focus-within:ring-ring/40">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-2.5 sm:pr-6 sm:pl-[4.25rem]">
          <span className="eyebrow">Your draft</span>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" aria-hidden /> Saves on this device
          </span>
        </div>
        <span className="pointer-events-none absolute inset-y-0 left-12 hidden w-px bg-flame/35 sm:block" aria-hidden />
        <label className="sr-only" htmlFor={`editor-${p.taskId}`}>
          Your text
        </label>
        <textarea
          id={`editor-${p.taskId}`}
          value={text}
          onChange={(e) => {
            if (!firstKey.current) firstKey.current = Date.now();
            setText(e.target.value);
          }}
          spellCheck={false}
          autoCorrect="off"
          data-gramm="false"
          data-gramm_editor="false"
          data-enable-grammarly="false"
          autoCapitalize="sentences"
          placeholder={p.placeholder ?? "Start writing here. Your draft saves on this device as you type."}
          className="ruled block min-h-[50dvh] w-full resize-y bg-transparent [background-attachment:local] px-5 py-0 font-serif text-[17px] outline-none placeholder:text-muted-foreground sm:pr-8 sm:pl-[4.25rem] sm:text-[18px]"
        />
      </div>
      <p className="-mt-1 flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>Spell check and writing assistants are off here, so the check sees your own writing. Draft saved on this device.</span>
      </p>

      <CheckFlow
        taskId={p.taskId}
        defaultProvider={p.defaultProvider}
        criteriaKeys={p.criteriaKeys ?? ["task", "coherence", "vocabulary", "grammar"]}
        canCheck={words >= 10}
        disabledReason="Write at least 10 words first."
        checkLabel={p.checkLabel}
        buildPrompt={() =>
          buildPrompt(p.promptKind, { ...p.baseVars, learner_text: text.trim(), word_count: words, minutes_taken: minutesTaken() })
        }
        getSubmission={() => ({ kind: p.submissionKind ?? "writing", text: text.trim(), word_count: words, duration_seconds: sw.elapsed || null })}
        getMinutes={() => minutesTaken() || undefined}
        onSaved={() => {
          clear();
          sw.pause();
        }}
      />
    </div>
  );
}
