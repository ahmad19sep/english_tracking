"use client";

import { useState } from "react";
import { CheckFlow } from "@/components/check/check-flow";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { countWords } from "@/lib/domain/text";
import { useDraft } from "@/lib/hooks";
import { buildPrompt, type Provider } from "@/lib/prompts";

/** Check a real client message before sending it. Logged as a bonus task. */
export function RealWorkTask({
  taskId,
  baseVars,
  defaultProvider,
}: {
  taskId: string;
  baseVars: Record<string, string | number | null>;
  defaultProvider: Provider;
}) {
  const [text, setText, { clear }] = useDraft(`ascend:realwork:${taskId}`);
  const [context, setContext] = useState("");
  const words = countWords(text);
  return (
    <div className="grid gap-4">
      <label className="grid gap-2">
        <span className="text-sm font-medium">Who is it for, and what do you want?</span>
        <Input
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder="e.g. A new client in Germany. I need to delay the launch by one week."
          className="h-12 rounded-xl bg-card"
        />
      </label>
      <label className="grid gap-2">
        <span className="text-sm font-medium">Your message</span>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          className="min-h-56 rounded-2xl bg-card text-base"
          placeholder="Paste or write the message you are about to send."
        />
      </label>
      <p className="-mt-2 text-xs text-muted-foreground">{words} words · Saved on this device. Remove private details before you copy.</p>
      <CheckFlow
        taskId={taskId}
        defaultProvider={defaultProvider}
        criteriaKeys={["clarity", "tone", "vocabulary", "grammar"]}
        canCheck={words >= 5}
        disabledReason="Add the message first."
        buildPrompt={() => buildPrompt("real_work_check", { ...baseVars, context: context.trim() || "not given", learner_text: text.trim() })}
        getSubmission={() => ({ kind: "real_work", text: text.trim(), word_count: words })}
        onSaved={clear}
      />
    </div>
  );
}
