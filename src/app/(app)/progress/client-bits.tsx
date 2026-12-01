"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { ArrowUpRight, ClipboardCopy, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PROVIDERS, type Provider } from "@/lib/prompts";
import { confirmMoveUp } from "./actions";

export function MoveUpButton({ track, nextStage, nextName }: { track: "writing" | "speaking"; nextStage: number; nextName: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      className="tap rounded-xl bg-flame text-on-color hover:bg-flame/90"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Your ${track} meets the move-up rule. Move up to Stage ${nextStage} (${nextName})? Tasks get harder from tomorrow.`)) return;
        start(async () => {
          const r = await confirmMoveUp(track);
          if (r.error) toast.error(r.error);
          else toast.success(`${track === "writing" ? "Writing" : "Speaking"} is now Stage ${r.stage}.`);
        });
      }}
    >
      <TrendingUp /> Move up?
    </Button>
  );
}

/** Copies the plain-text coach report; optionally opens the learner's AI. */
export function CoachReportButton({ text, provider }: { text: string; provider: Provider }) {
  const copy = (open: boolean) => {
    const win = open ? window.open(PROVIDERS[provider].url, "_blank", "noopener") : null;
    navigator.clipboard?.writeText(text).then(
      () => toast.success(open ? "Copied. Paste it in the chat." : "Coach report copied."),
      () => {
        win?.close();
        toast.error("Copy blocked. Use Show report and copy it yourself.");
      },
    );
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button className="tap rounded-xl" onClick={() => copy(true)}>
        <ClipboardCopy /> Copy coach report <ArrowUpRight />
      </Button>
      <Button variant="outline" className="tap rounded-xl" onClick={() => copy(false)}>
        Copy only
      </Button>
      <details className="w-full">
        <summary className="tap flex cursor-pointer items-center text-sm text-muted-foreground">Show report</summary>
        <pre className="mt-2 max-h-80 overflow-auto rounded-xl bg-muted/50 p-3 text-xs whitespace-pre-wrap">{text}</pre>
      </details>
    </div>
  );
}
