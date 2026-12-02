import { Hourglass } from "lucide-react";
import type { Tables } from "@/lib/supabase/database.types";

/** Placeholder for task types built in later phases. */
export function OtherTask({ task }: { task: Tables<"tasks"> }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed bg-card/60 px-6 py-12 text-center">
      <span className="tint-icon size-14">
        <Hourglass className="size-6 text-flame-ink" aria-hidden />
      </span>
      <p className="mt-4 max-w-sm leading-relaxed text-muted-foreground">
        This task type ({task.task_type.replaceAll("_", " ")}) opens here soon. For now, tick it on Today when you finish.
      </p>
    </div>
  );
}
