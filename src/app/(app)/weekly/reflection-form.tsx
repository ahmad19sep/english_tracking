"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { countWords } from "@/lib/domain/text";
import { saveWeeklyReview } from "./actions";

export function ReflectionForm({
  weekStart,
  initial,
  stats,
  focus,
}: {
  weekStart: string;
  initial: string;
  stats: Record<string, unknown>;
  focus: Record<string, unknown>;
}) {
  const [text, setText] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <div className="surface overflow-hidden transition-shadow has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-ring/50">
      {/* A notebook page: ruled lines that scroll with the text. */}
      <Textarea
        aria-label="Reflection"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="ruled min-h-44 rounded-none border-0 border-t-8 border-transparent bg-transparent bg-clip-padding px-4 pt-0 pb-2 font-serif text-[17px] leading-8 [background-attachment:local] focus-visible:border-transparent focus-visible:ring-0 sm:px-5 md:text-[17px] dark:bg-transparent"
        placeholder="What went well? What was hard? What will you change next week?"
      />
      <div className="flex flex-col gap-3 border-t bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="px-1 text-xs text-muted-foreground sm:px-0">
          <span className="font-medium text-foreground tabular-nums">{countWords(text)}</span> words. This is writing practice too.
        </p>
        <Button
          className="tap h-12 rounded-2xl px-6 text-[15px]"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await saveWeeklyReview({ weekStart, reflection: text, stats, focus });
              if (r.error) toast.error(r.error);
              else toast.success("Weekly review saved.");
            })
          }
        >
          <Check /> Save review
        </Button>
      </div>
    </div>
  );
}
