"use client";

import { ChevronDown, NotebookPen } from "lucide-react";
import { CheckFlow } from "@/components/check/check-flow";
import { Textarea } from "@/components/ui/textarea";
import { countWords } from "@/lib/domain/text";
import { useDraft } from "@/lib/hooks";
import { buildPrompt, type Provider } from "@/lib/prompts";
import { tintOf } from "./bits";

/** Client role-play: the external AI plays the client; the learner types END to get feedback. */
export function RoleplayTask({
  taskId,
  baseVars,
  defaultProvider,
}: {
  taskId: string;
  baseVars: Record<string, string | number | null>;
  defaultProvider: Provider;
}) {
  const [log, setLog, { clear }] = useDraft(`ascend:roleplay:${taskId}`);
  const badge = "numeral mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-client/15 text-sm font-medium text-client-ink";
  return (
    <div className="grid gap-4">
      <section className="surface p-4 sm:p-5">
        <p className="eyebrow">How it works</p>
        <ol className="mt-3 grid gap-3 text-[15px] leading-relaxed">
          <li className="flex items-start gap-3">
            <span className={badge} aria-hidden>
              1
            </span>
            <span>
              <span className="sr-only">1. </span>Tap <span className="font-medium">Start role-play</span>. The AI plays the client.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className={badge} aria-hidden>
              2
            </span>
            <span>
              <span className="sr-only">2. </span>Talk for 6 to 8 turns. Type, or use voice mode to speak.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className={badge} aria-hidden>
              3
            </span>
            <span>
              <span className="sr-only">3. </span>Type <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-sm font-medium">END</span>. Copy the feedback and paste it here.
            </span>
          </li>
        </ol>
      </section>
      <CheckFlow
        taskId={taskId}
        defaultProvider={defaultProvider}
        criteriaKeys={["clarity", "tone", "vocabulary", "grammar"]}
        canCheck
        checkLabel="Start role-play"
        buildPrompt={() => buildPrompt("roleplay_client", baseVars)}
        getSubmission={() => ({ kind: "roleplay", text: log.trim(), word_count: countWords(log) })}
        onSaved={clear}
      />
      <details className="surface group p-4 sm:p-5">
        <summary className="tap flex cursor-pointer list-none items-center gap-3 rounded-xl font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <span className="tint-icon size-9 shrink-0" style={tintOf("var(--client)")}>
            <NotebookPen className="size-4 text-client-ink" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">Keep your side of the chat (optional)</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Paste your own lines here. They go to your journal, and deck phrases you used get marked.</p>
        <Textarea
          aria-label="Your lines"
          value={log}
          onChange={(e) => setLog(e.target.value)}
          className="mt-3 min-h-32 rounded-xl bg-muted/30 px-3.5 py-3 text-base leading-relaxed md:text-base"
        />
      </details>
    </div>
  );
}
