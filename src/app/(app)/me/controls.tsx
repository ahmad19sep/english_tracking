"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChevronDown, type LucideIcon, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** One look for every text field and select on this screen: a 44 px well set into the card. */
export const fieldCls =
  "h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base outline-none transition-[border-color,box-shadow] " +
  "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

/** 40 px icon tiles keep the squircle of the 48 px tiles on Today (the shared radius would make them circles). */
export const tileCls = "rounded-[1rem]!";

/** A settings group: icon tile, serif title, one line of context, then rows split by hairlines. */
export function SettingsCard({
  id,
  icon: Icon,
  title,
  description,
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="surface @container scroll-mt-6 overflow-hidden">
      <header className="flex items-center gap-3 px-4 pt-4 pb-3.5 @lg:px-5">
        <span className={cn("tint-icon size-10 shrink-0", tileCls)} style={{ "--tint": "var(--foreground)" } as React.CSSProperties} aria-hidden>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-[1.3rem] leading-tight font-medium tracking-tight">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-[13px] leading-snug text-pretty text-muted-foreground">{description}</p>}
        </div>
      </header>
      <div className="divide-y border-t">{children}</div>
    </section>
  );
}

/**
 * One setting: label and hint on the left, control on the right.
 * The card is a size container, so the row follows the card's width, not the window's:
 *  - "stack"  (fields, selects, segmented): the control drops under the label and hint on narrow cards.
 *  - "inline" (steppers, switches, small buttons): the control stays on the right at every width.
 */
export function Row({
  label,
  hint,
  htmlFor,
  labelId,
  layout = "stack",
  leading,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  /** Id of the single form control this row labels. */
  htmlFor?: string;
  /** Id given to the label text, for groups that use aria-labelledby. */
  labelId?: string;
  layout?: "stack" | "inline";
  leading?: React.ReactNode;
  children: React.ReactNode;
}) {
  const stack = layout === "stack";
  const labelCls = "block text-[15px] leading-snug font-medium";
  return (
    <div className="flex min-h-[4.25rem] items-center gap-3 px-4 py-3.5 @lg:px-5">
      {leading}
      <div className={cn("flex min-w-0 flex-1 gap-x-3 gap-y-2.5 @lg:gap-x-6", stack ? "flex-col @lg:flex-row @lg:items-center" : "items-center")}>
        <div className={cn("min-w-0", stack ? "@lg:flex-1" : "flex-1")}>
          {htmlFor ? (
            <label htmlFor={htmlFor} className={labelCls}>
              {label}
            </label>
          ) : (
            <p id={labelId} className={labelCls}>
              {label}
            </p>
          )}
          {hint && <p className="mt-0.5 text-[13px] leading-snug text-pretty text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn("min-w-0 @lg:shrink-0", !stack && "flex min-h-11 shrink-0 items-center")}>{children}</div>
      </div>
    </div>
  );
}

/** Native select with the shared field look and one chevron. */
export function SelectBox({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <select
        {...props}
        className={cn(fieldCls, "cursor-pointer appearance-none truncate pr-9 [&>option]:bg-popover [&>option]:text-popover-foreground")}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
    </div>
  );
}

/** Single choice from two or three options, as a segmented control with radio semantics. */
export function Segmented<T extends string>({
  labelledBy,
  value,
  onChange,
  options,
  className,
}: {
  labelledBy: string;
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string; icon?: LucideIcon }>;
  className?: string;
}) {
  const pill = useId();
  const reduce = useReducedMotion();
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className={cn("grid h-11 auto-cols-fr grid-flow-col rounded-xl bg-muted p-1", className)}
      onKeyDown={(e) => {
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const i = options.findIndex((o) => o.value === value);
        const next = (i + dir + options.length) % options.length;
        onChange(options[next].value);
        e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
      }}
    >
      {options.map(({ value: v, label, icon: Icon }) => {
        const selected = v === value;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => !selected && onChange(v)}
            className={cn(
              "relative flex min-w-0 items-center justify-center gap-1.5 rounded-[0.65rem] px-2.5 text-sm font-medium whitespace-nowrap outline-none transition-colors",
              "after:absolute after:inset-x-0 after:-inset-y-1 focus-visible:ring-3 focus-visible:ring-ring/50",
              selected ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {selected && (
              <motion.span
                layoutId={pill}
                className="absolute inset-0 rounded-[0.65rem] bg-primary shadow-card"
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 38 }}
                aria-hidden
              />
            )}
            {Icon && <Icon className="relative size-4 shrink-0" aria-hidden />}
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Minus, value, plus in one control. `name` completes the button names ("Increase target band"). */
export function Stepper({
  labelledBy,
  name,
  value,
  onChange,
  min,
  max,
  step,
  format = String,
}: {
  labelledBy: string;
  name: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step: number;
  format?: (n: number) => string;
}) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, Math.round(n / step) * step)));
  const btn =
    "relative grid h-full w-11 shrink-0 place-items-center text-muted-foreground outline-none transition-colors after:absolute after:inset-x-0 after:-inset-y-0.5 " +
    "hover:bg-muted hover:text-foreground focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-accent disabled:pointer-events-none disabled:opacity-35";
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className="inline-flex h-11 items-center rounded-xl border border-input bg-background dark:bg-input/30"
    >
      <button type="button" className={cn(btn, "rounded-l-[calc(var(--radius-xl)-1px)]")} onClick={() => set(value - step)} disabled={value <= min} aria-label={`Decrease ${name}`}>
        <Minus className="size-4" aria-hidden />
      </button>
      <output className="numeral min-w-12 px-1 text-center text-lg leading-none @lg:min-w-14">{format(value)}</output>
      <button type="button" className={cn(btn, "rounded-r-[calc(var(--radius-xl)-1px)]")} onClick={() => set(value + step)} disabled={value >= max} aria-label={`Increase ${name}`}>
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
