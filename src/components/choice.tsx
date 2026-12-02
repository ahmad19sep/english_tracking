"use client";

import { Check, Minus, Plus } from "lucide-react";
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
  /** `leading` is an optional small visual shown before the label (single-column lists only). */
  options: Array<{ value: T; label: string; hint?: string; leading?: React.ReactNode }>;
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
      {options.map((o, n) => {
        const selected = o.value === value;
        const stacked = columns > 1;
        // An odd number of options in two columns would leave a hole: the last one takes the full row.
        const fullRow = columns === 2 && options.length % 2 === 1 && n === options.length - 1;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "tap group relative flex items-center gap-3.5 rounded-2xl border bg-card text-left shadow-card outline-none",
              "transition-[border-color,background-color,box-shadow,transform] duration-150 active:scale-[0.99]",
              "focus-visible:ring-3 focus-visible:ring-ring/50",
              stacked ? "min-h-16 justify-center px-3 py-3 text-center" : "min-h-16 px-4 py-3.5",
              fullRow && "col-span-2",
              selected
                ? "border-primary bg-[color-mix(in_oklch,var(--flame)_7%,var(--card))] shadow-raised ring-1 ring-primary"
                : "hover:border-foreground/30 hover:bg-muted/40",
            )}
          >
            {!stacked && o.leading && <span className="shrink-0">{o.leading}</span>}
            <span className="min-w-0 flex-1">
              <span className={cn("block font-medium", stacked ? "text-[15px] leading-snug" : "text-[17px] leading-snug")}>{o.label}</span>
              {o.hint && <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{o.hint}</span>}
            </span>
            {stacked ? (
              selected && (
                <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground" aria-hidden>
                  <Check className="size-3" strokeWidth={3} />
                </span>
              )
            ) : (
              <span
                aria-hidden
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors",
                  selected ? "border-primary bg-primary text-primary-foreground" : "border-foreground/20",
                )}
              >
                {selected && <Check className="size-3.5" strokeWidth={3} />}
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
  const btn = cn(
    "tap grid shrink-0 place-items-center rounded-2xl border bg-card shadow-card outline-none",
    "transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-muted active:scale-95",
    "focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40",
    size === "lg" ? "size-16" : "size-12",
  );
  const icon = size === "lg" ? "size-6" : "size-5";
  return (
    <div className="flex items-center justify-between gap-4" role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(clamp(value - step))} disabled={value <= min} aria-label={`Decrease ${label}`}>
        <Minus className={icon} strokeWidth={1.75} aria-hidden />
      </button>
      <output aria-live="polite" className={cn("numeral min-w-0 text-center font-medium", size === "lg" ? "text-6xl leading-none" : "text-4xl")}>
        {format(value)}
      </output>
      <button type="button" className={btn} onClick={() => onChange(clamp(value + step))} disabled={value >= max} aria-label={`Increase ${label}`}>
        <Plus className={icon} strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
