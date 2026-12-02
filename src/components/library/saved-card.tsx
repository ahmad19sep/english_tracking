"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";

/** The end of a session: a check that lands, the numbers, and where to go next. */
export function SavedCard({
  title,
  line,
  tint,
  stats,
  children,
}: {
  title: string;
  line?: string;
  /** A track color, e.g. "var(--reading)". */
  tint: string;
  stats: Array<{ label: string; value: string; unit?: string }>;
  children?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="tint rise relative overflow-hidden rounded-3xl px-5 py-7 text-center shadow-raised sm:px-8" style={{ "--tint": tint } as React.CSSProperties}>
      <div className="relative mx-auto grid size-16 place-items-center">
        {!reduce && (
          <motion.span
            className="absolute inset-0 rounded-full bg-success/25"
            initial={{ scale: 0.6, opacity: 0.9 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut", delay: 0.1 }}
            aria-hidden
          />
        )}
        <motion.span
          className="relative grid size-16 place-items-center rounded-full bg-success text-card shadow-raised"
          initial={reduce ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 16 }}
        >
          <Check className="size-8" strokeWidth={3} aria-hidden />
        </motion.span>
      </div>
      <p className="mt-4 font-heading text-[1.6rem] leading-tight font-medium tracking-tight">{title}</p>
      {line && <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{line}</p>}
      {stats.length > 0 && (
        <dl className="mx-auto mt-5 flex max-w-md justify-center gap-2.5">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0 flex-1 rounded-2xl border bg-card/80 px-2 py-3">
              <dt className="eyebrow">{s.label}</dt>
              <dd className="numeral mt-1 text-2xl leading-none font-medium">
                {s.value}
                {s.unit && <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">{s.unit}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {children && <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">{children}</div>}
    </div>
  );
}
