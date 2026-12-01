"use client";

import { CheckFlow } from "@/components/check/check-flow";
import { Textarea } from "@/components/ui/textarea";
import { countWords } from "@/lib/domain/text";
import { useDraft } from "@/lib/hooks";
import { buildPrompt, type Provider } from "@/lib/prompts";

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
  return (
    <div className="grid gap-4">
      <ol className="grid gap-2 rounded-2xl border bg-card p-4 text-sm">
        <li>
          <span className="font-medium">1.</span> Tap <span className="font-medium">Start role-play</span>. The AI plays the client.
        </li>
        <li>
          <span className="font-medium">2.</span> Talk for 6 to 8 turns. Type, or use voice mode to speak.
        </li>
        <li>
          <span className="font-medium">3.</span> Type <span className="font-mono font-medium">END</span>. Copy the feedback and paste it here.
        </li>
      </ol>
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
      <details className="rounded-2xl border bg-card p-4">
        <summary className="tap flex cursor-pointer items-center font-medium">Keep your side of the chat (optional)</summary>
        <p className="mt-2 text-sm text-muted-foreground">Paste your own lines here. They go to your journal, and deck phrases you used get marked.</p>
        <Textarea aria-label="Your lines" value={log} onChange={(e) => setLog(e.target.value)} className="mt-3 min-h-32 rounded-xl" />
      </details>
    </div>
  );
}
