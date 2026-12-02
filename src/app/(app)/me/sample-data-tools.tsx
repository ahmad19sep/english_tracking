"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FlaskConical, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clearSampleData, loadSampleData } from "./sample-actions";

/** Development only: fill 30 days of realistic rows so the charts can be seen and tested. */
export function SampleDataTools() {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<"load" | "clear" | null>(null);
  const spin = (which: "load" | "clear") => pending && busy === which && <Loader2 className="animate-spin" aria-hidden />;
  return (
    <div
      className="flex flex-col gap-3 px-4 py-3.5 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-6 @lg:px-5"
      style={{
        backgroundImage:
          "repeating-linear-gradient(135deg, color-mix(in oklch, var(--foreground) 4%, transparent) 0 8px, transparent 8px 16px)",
      }}
    >
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[15px] leading-snug font-medium">
          <FlaskConical className="size-4 shrink-0 text-muted-foreground" aria-hidden /> Sample data (development only)
        </p>
        <p className="mt-0.5 text-[13px] leading-snug text-pretty text-muted-foreground">
          Adds 30 days of made-up rows, marked as sample. Clear removes only those.
        </p>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 @lg:flex">
        <Button
          variant="outline"
          className="tap h-11 rounded-xl px-3.5"
          disabled={pending}
          onClick={() => {
            setBusy("load");
            start(async () => {
              const r = await loadSampleData();
              if (r.error) toast.error(r.error);
              else toast.success("Loaded 30 days of sample data.");
            });
          }}
        >
          {spin("load")}
          Load 30 days
        </Button>
        <Button
          variant="outline"
          className="tap h-11 rounded-xl px-3.5"
          disabled={pending}
          onClick={() => {
            setBusy("clear");
            start(async () => {
              const r = await clearSampleData();
              if (r.error) toast.error(r.error);
              else toast.success("Sample data cleared.");
            });
          }}
        >
          {spin("clear")}
          Clear
        </Button>
      </div>
    </div>
  );
}
