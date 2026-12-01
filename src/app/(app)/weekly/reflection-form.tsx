"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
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
    <div className="grid gap-3">
      <Textarea
        aria-label="Reflection"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="min-h-32 rounded-xl font-serif text-[16px] leading-7"
        placeholder="What went well? What was hard? What will you change next week?"
      />
      <p className="text-xs text-muted-foreground">{countWords(text)} words. This is writing practice too.</p>
      <Button
        className="tap h-12 rounded-xl"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await saveWeeklyReview({ weekStart, reflection: text, stats, focus });
            if (r.error) toast.error(r.error);
            else toast.success("Weekly review saved.");
          })
        }
      >
        Save review
      </Button>
    </div>
  );
}
