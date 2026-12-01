"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clearSampleData, loadSampleData } from "./sample-actions";

/** Development only: fill 30 days of realistic rows so the charts can be seen and tested. */
export function SampleDataTools() {
  const [pending, start] = useTransition();
  return (
    <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex items-center gap-2 font-medium">
          <FlaskConical className="size-4" aria-hidden /> Sample data (development only)
        </p>
        <p className="text-sm text-muted-foreground">Adds 30 days of made-up rows, marked as sample. Clear removes only those.</p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="tap rounded-xl"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await loadSampleData();
              if (r.error) toast.error(r.error);
              else toast.success("Loaded 30 days of sample data.");
            })
          }
        >
          Load 30 days
        </Button>
        <Button
          variant="outline"
          className="tap rounded-xl"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await clearSampleData();
              if (r.error) toast.error(r.error);
              else toast.success("Sample data cleared.");
            })
          }
        >
          Clear
        </Button>
      </div>
    </div>
  );
}
