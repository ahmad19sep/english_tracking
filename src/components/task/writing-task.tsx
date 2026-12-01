"use client";

import { useMemo, useRef } from "react";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";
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

  const tone = words === 0 ? "text-muted-foreground" : words < min ? "text-grammar-ink" : words > max * 1.15 ? "text-speaking-ink" : "text-success";

  return (
    <div className="grid gap-4">
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b bg-background/90 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <p className={cn("text-sm font-medium tabular-nums", tone)} aria-live="polite">
          {words} words <span className="text-muted-foreground">· aim {min}–{max}</span>
        </p>
        <div className="flex items-center gap-1">
          <Timer className="size-4 text-muted-foreground" aria-hidden />
          <span className={cn("numeral w-14 text-right tabular-nums", remaining != null && remaining < 0 && "text-destructive")}>
            {remaining != null ? formatClock(Math.abs(remaining)) : formatClock(sw.elapsed)}
          </span>
          <Button variant="ghost" size="icon" className="tap" onClick={sw.running ? sw.pause : sw.start} aria-label={sw.running ? "Pause timer" : "Start timer"}>
            {sw.running ? <Pause /> : <Play />}
          </Button>
          {sw.elapsed > 0 && !sw.running && (
            <Button variant="ghost" size="icon" className="tap" onClick={sw.reset} aria-label="Reset timer">
              <RotateCcw />
            </Button>
          )}
        </div>
      </div>
      {remaining != null && remaining < 0 && (
        <p role="status" className="text-sm text-destructive">Time is up. Finish your sentence and check it.</p>
      )}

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
        className="ruled min-h-[50dvh] w-full resize-y rounded-2xl border bg-card px-5 py-0 font-serif text-[17px] outline-none placeholder:text-muted-foreground/70 focus-visible:ring-3 focus-visible:ring-ring/40"
      />
      <p className="-mt-2 text-xs text-muted-foreground">
        Spell check and writing assistants are off here, so the check sees your own writing. Draft saved on this device.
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
