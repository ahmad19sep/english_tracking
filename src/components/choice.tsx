"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Large, thumb-friendly single-choice list with radio semantics. */
export function ChoiceList<T extends string | number>({
  label,
  value,
  onChange,
  options,
  columns = 1,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string; hint?: string }>;
  columns?: 1 | 2 | 3 | 4;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "grid gap-2.5",
        columns === 2 && "grid-cols-2",
        columns === 3 && "grid-cols-3",
        columns === 4 && "grid-cols-4",
      )}
      onKeyDown={(e) => {
        const i = options.findIndex((o) => o.value === value);
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          onChange(options[(i + 1) % options.length].value);
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          onChange(options[(i - 1 + options.length) % options.length].value);
        }
      }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "tap group flex items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-left transition-all outline-none",
              "focus-visible:ring-3 focus-visible:ring-ring/50",
              selected ? "border-primary ring-1 ring-primary" : "hover:border-foreground/30",
              columns > 1 && "justify-center text-center",
            )}
          >
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{o.label}</span>
              {o.hint && <span className="mt-0.5 block text-sm text-muted-foreground">{o.hint}</span>}
            </span>
            {columns === 1 && (
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border transition-colors",
                  selected ? "border-primary bg-primary text-primary-foreground" : "border-border",
                )}
              >
                {selected && <Check className="size-3.5" aria-hidden />}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** A big +/- stepper for numbers (scores, minutes, bands). */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step,
  format = (n) => String(n),
  size = "lg",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  format?: (n: number) => string;
  size?: "md" | "lg";
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n / step) * step));
  const btn =
    "tap grid place-items-center rounded-2xl border bg-card text-2xl font-light transition-colors hover:bg-muted disabled:opacity-40 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
  return (
    <div className="flex items-center justify-between gap-4" role="group" aria-label={label}>
      <button
        type="button"
        className={cn(btn, size === "lg" ? "size-16" : "size-12")}
        onClick={() => onChange(clamp(value - step))}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        −
      </button>
      <output
        aria-live="polite"
        className={cn("numeral text-center font-medium", size === "lg" ? "text-6xl" : "text-4xl")}
      >
        {format(value)}
      </output>
      <button
        type="button"
        className={cn(btn, size === "lg" ? "size-16" : "size-12")}
        onClick={() => onChange(clamp(value + step))}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        +
      </button>
    </div>
  );
}
