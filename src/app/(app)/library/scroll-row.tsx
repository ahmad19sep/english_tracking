"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * A chip row that scrolls sideways on small screens. It bleeds to the screen edge so a cut-off
 * chip hints at more, and it brings the active chip (`aria-current`) into view.
 */
export function ScrollRow({ children, className, activeKey }: { children: React.ReactNode; className?: string; activeKey?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = ref.current;
    const active = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    const left = active.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
    row.scrollLeft = Math.max(0, left - (row.clientWidth - active.offsetWidth) / 2);
  }, [activeKey]);
  return (
    <div ref={ref} className={cn("-mx-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden", className)}>
      {children}
    </div>
  );
}
