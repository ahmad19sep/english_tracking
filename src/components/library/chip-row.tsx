"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * A row of filter chips that scrolls sideways on small screens.
 * The chip marked with aria-current is brought into view, so the active filter is never hidden off screen.
 */
export function ChipRow({
  label,
  activeKey,
  wrapOnDesktop = false,
  list = false,
  children,
}: {
  /** Accessible name for the group, e.g. "Stage". Leave out when a labelled parent (a nav) already names it. */
  label?: string;
  /** Changes when the active chip changes. */
  activeKey: string | null;
  wrapOnDesktop?: boolean;
  /** Render the row as a list; the children are then list items. */
  list?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const Row = list ? "ul" : "div";
  useEffect(() => {
    const row = ref.current;
    const active = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !active) return;
    row.scrollLeft = Math.max(0, active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2);
  }, [activeKey]);
  return (
    <div
      ref={ref}
      role={label ? "group" : undefined}
      aria-label={label}
      className="relative -mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <Row className={cn("flex w-max gap-2 pr-4 sm:pr-0", wrapOnDesktop && "sm:w-auto sm:flex-wrap")}>{children}</Row>
    </div>
  );
}
