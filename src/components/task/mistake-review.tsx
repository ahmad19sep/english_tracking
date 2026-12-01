"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { reviewMistake } from "@/app/(app)/deck/actions";
import { setTaskDone } from "@/app/(app)/today/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { looksSame } from "@/lib/domain/answers";
import { useStopwatch } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export type MistakeCard = { id: string; category: string; wrong: string; right: string; why: string; occurrences: number; fromYesterday: boolean };

/** Flashcards made from his own mistakes: correct the sentence, then reveal. */
export function MistakeReview({ taskId, cards, alreadyDone }: { taskId: string | null; cards: MistakeCard[]; alreadyDone: boolean }) {
  const router = useRouter();
  const sw = useStopwatch();
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState({ right: 0, fixed: 0 });
  const [, start] = useTransition();
  const card = cards[i];

  const mark = (correct: boolean) => {
    if (!card) return;
    if (i === 0 && !sw.running) sw.start();
    start(async () => {
      const r = await reviewMistake(card.id, correct);
      if (r.error) toast.error(r.error);
      if (r.fixed) setScore((s) => ({ ...s, fixed: s.fixed + 1 }));
    });
    if (correct) setScore((s) => ({ ...s, right: s.right + 1 }));
    setAnswer("");
    setRevealed(false);
    setI((x) => x + 1);
  };

  const finish = () =>
    start(async () => {
      if (taskId && !alreadyDone) {
        const r = await setTaskDone(taskId, true, Math.max(1, Math.round(sw.elapsed / 60)));
        if (r.error) return void toast.error(r.error);
      }
      router.push("/today");
    });

  if (cards.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-6 text-center">
        <p className="font-medium">No mistakes to review.</p>
        <p className="mt-1 text-sm text-muted-foreground">Mistakes from your checks appear here the next day.</p>
        <Button className="tap mt-4 rounded-xl" onClick={finish}>
          Done
        </Button>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="grid gap-4 rounded-2xl border bg-card p-6 text-center">
        <p className="numeral text-5xl">
          {score.right}/{cards.length}
        </p>
        <p className="text-muted-foreground">
          correct{score.fixed > 0 ? ` · ${score.fixed} now fixed` : ""}. A mistake is fixed after 3 correct reviews in a row and 14 days
          without coming back.
        </p>
        <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={finish}>
          {alreadyDone || !taskId ? "Back to Today" : "Finish review"}
        </Button>
      </div>
    );
  }

  const matches = revealed && looksSame(answer, card.right);
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span className="capitalize">
          {card.category.replaceAll("_", " ")}
          {card.fromYesterday && " · from yesterday"}
          {card.occurrences > 1 && ` · seen ${card.occurrences}×`}
        </span>
        <span className="tabular-nums">
          {i + 1} / {cards.length}
        </span>
      </div>
      <div className="rounded-3xl border bg-card p-6">
        <p className="text-sm text-muted-foreground">You wrote:</p>
        <p className="mt-1 font-serif text-xl leading-relaxed">{card.wrong}</p>
        <label className="mt-5 grid gap-1.5">
          <span className="text-sm font-medium">Write it correctly</span>
          <Textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={revealed}
            className="min-h-16 rounded-xl text-base"
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), setRevealed(true))}
          />
        </label>
        {revealed && (
          <div className={cn("mt-4 rounded-xl px-4 py-3", matches ? "bg-success/10" : "bg-muted")}>
            <p className="font-medium">{card.right}</p>
            {card.why && <p className="mt-1 text-sm text-muted-foreground">{card.why}</p>}
            {answer.trim() && <p className="mt-2 text-sm">{matches ? "That matches." : "Compare it with yours. Be honest."}</p>}
          </div>
        )}
      </div>
      {!revealed ? (
        <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={() => setRevealed(true)}>
          Show answer
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" variant="outline" className="tap h-14 rounded-2xl" onClick={() => mark(false)}>
            <X /> Not yet
          </Button>
          <Button size="lg" className="tap h-14 rounded-2xl" onClick={() => mark(true)}>
            <Check /> I got it right
          </Button>
        </div>
      )}
    </div>
  );
}
