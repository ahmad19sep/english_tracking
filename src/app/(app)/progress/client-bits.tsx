"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { ArrowUpRight, ChevronDown, ClipboardCopy, Copy, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PROVIDERS, type Provider } from "@/lib/prompts";
import { confirmMoveUp } from "./actions";

export function MoveUpButton({ track, nextStage, nextName }: { track: "writing" | "speaking"; nextStage: number; nextName: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      className="tap h-11 rounded-xl bg-flame px-4 text-sm font-semibold text-on-color shadow-raised hover:bg-flame/90"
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
    <div className="grid gap-1">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className="tap h-12 rounded-2xl px-5 text-[15px]" onClick={() => copy(true)}>
          <ClipboardCopy /> Copy coach report <ArrowUpRight />
        </Button>
        <Button variant="outline" className="tap h-12 rounded-2xl bg-card px-5 text-[15px]" onClick={() => copy(false)}>
          <Copy /> Copy only
        </Button>
      </div>
      <details className="group/report">
        <summary className="tap inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          Show report
          <ChevronDown className="size-4 transition-transform group-open/report:rotate-180" aria-hidden />
        </summary>
        <pre
          tabIndex={0}
          className="mt-1 max-h-80 overflow-auto rounded-xl border bg-background/70 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {text}
        </pre>
      </details>
    </div>
  );
}
