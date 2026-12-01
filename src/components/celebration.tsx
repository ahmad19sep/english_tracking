"use client";

import { motion, useReducedMotion } from "motion/react";

/** A short burst for a perfect day. Hidden from assistive tech; skipped with reduced motion. */
export function Burst() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  const colors = ["var(--flame)", "var(--writing)", "var(--speaking)", "var(--vocabulary)", "var(--listening)", "var(--grammar)"];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden>
      {Array.from({ length: 18 }).map((_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const dist = 70 + (i % 3) * 22;
        return (
          <motion.span
            key={i}
            className="absolute top-1/2 left-1/2 size-2 rounded-full"
            style={{ background: colors[i % colors.length] }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.9, ease: "easeOut", delay: 0.15 }}
          />
        );
      })}
    </div>
  );
}
