import type { Tables } from "@/lib/supabase/database.types";

/** Placeholder for task types built in later phases. */
export function OtherTask({ task }: { task: Tables<"tasks"> }) {
  return (
    <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
      This task type ({task.task_type.replaceAll("_", " ")}) opens here soon. For now, tick it on Today when you finish.
    </p>
  );
}
