"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** The flame grows with the streak (capped at 30 days). Grey at 0. */
export function StreakFlame({ days, className }: { days: number; className?: string }) {
  const reduce = useReducedMotion();
  const scale = 0.75 + Math.min(days, 30) / 60; // 0.75 → 1.25
  const lit = days > 0;
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} aria-label={`Streak: ${days} ${days === 1 ? "day" : "days"}`}>
      <motion.svg
        viewBox="0 0 24 24"
        className={cn("size-6", lit ? "text-flame" : "text-muted-foreground/50")}
        initial={false}
        animate={{ scale }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 14 }}
        aria-hidden
      >
        <path
          fill="currentColor"
          d="M12.6 2.3c.3 2.7-.9 4.4-2.2 5.9-1.4 1.6-2.9 3.2-2.9 6.1 0 1.1.3 2.1.8 2.9-.9-.5-1.8-1.4-2.2-2.7C4.8 16 4.5 17.4 4.5 18.2 4.5 21 7.8 23 12 23s7.5-2 7.5-5.9c0-4.8-3.5-7.3-4.6-10.6-.4 1.3-1.1 2.3-2 2.9.6-2.6.3-5.1-.3-7.1Z"
        />
        {lit && <path fill="var(--card)" opacity=".55" d="M12 22c-1.9 0-3.4-1-3.4-2.9 0-1.8 1.3-2.9 2.3-4 .5 1.1 1.4 1.6 2.2 1.7-.3-1-.2-2 .3-2.8 1.1 1.4 2 2.6 2 4.4C15.4 20.9 14 22 12 22Z" />}
      </motion.svg>
      <span className="numeral text-xl font-medium tabular-nums">{days}</span>
    </span>
  );
}
