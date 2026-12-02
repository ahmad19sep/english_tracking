"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Eye, Repeat2, X } from "lucide-react";
import { reviewMistake } from "@/app/(app)/deck/actions";
import { setTaskDone } from "@/app/(app)/today/actions";
import { ProgressRing } from "@/components/progress-ring";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { looksSame } from "@/lib/domain/answers";
import { useStopwatch } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { ResultMark, SessionProgress, tintOf } from "./bits";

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
      <div className="flex flex-col items-center rounded-3xl border border-dashed bg-card/60 px-6 py-12 text-center">
        <span className="tint-icon size-14" style={tintOf("var(--grammar)")}>
          <Repeat2 className="size-6 text-grammar-ink" aria-hidden />
        </span>
        <p className="mt-4 font-medium">No mistakes to review.</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">Mistakes from your checks appear here the next day.</p>
        <Button className="tap mt-5 h-12 rounded-xl px-6" onClick={finish}>
          Done
        </Button>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="surface-raised rise mx-auto grid w-full max-w-xl justify-items-center gap-4 p-6 text-center sm:p-8">
        <ProgressRing value={score.right} max={cards.length} size={148} stroke={12} label={`${score.right} of ${cards.length} correct`}>
          <p>
            <span className="numeral block text-5xl leading-none font-medium">
              {score.right}/{cards.length}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">correct</span>
          </p>
        </ProgressRing>
        {score.fixed > 0 && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-sm font-medium text-success">
            <Check className="size-4" strokeWidth={3} aria-hidden /> {score.fixed} now fixed
          </p>
        )}
        <p className="max-w-md leading-relaxed text-muted-foreground">A mistake is fixed after 3 correct reviews in a row and 14 days without coming back.</p>
        <Button size="lg" className="tap h-14 w-full rounded-2xl text-base shadow-raised" onClick={finish}>
          {alreadyDone || !taskId ? "Back to Today" : "Finish review"}
        </Button>
      </div>
    );
  }

  const matches = revealed && looksSame(answer, card.right);
  return (
    <div className="mx-auto grid w-full max-w-xl gap-4">
      <SessionProgress
        label={
          <>
            {card.category.replaceAll("_", " ")}
            {card.fromYesterday && " · from yesterday"}
            {card.occurrences > 1 && ` · seen ${card.occurrences}×`}
          </>
        }
        value={i}
        total={cards.length}
        count={`${i + 1} / ${cards.length}`}
      />
      <div key={card.id} className="surface-raised rise p-5 sm:p-8">
        <p className="eyebrow flex items-center gap-2">
          <ResultMark ok={false} className="size-5" /> You wrote:
        </p>
        <p className="mt-3 font-serif text-[1.35rem] leading-relaxed underline decoration-destructive/50 decoration-wavy decoration-1 underline-offset-[6px]">{card.wrong}</p>
        <label className="mt-6 grid gap-2">
          <span className="text-sm font-medium">Write it correctly</span>
          <Textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={revealed}
            className="min-h-20 rounded-xl bg-muted/30 px-3.5 py-3 font-serif text-[17px] leading-relaxed disabled:bg-muted/30 disabled:opacity-100 md:text-[17px] dark:disabled:bg-input/30"
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), setRevealed(true))}
          />
        </label>
        {revealed && (
          <div className={cn("rise mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3.5", matches ? "border-success/30 bg-success/10" : "bg-muted/60")}>
            <ResultMark ok className="mt-0.5" />
            <div className="min-w-0">
              <p className="eyebrow">Correct form</p>
              <p className="mt-1 font-serif text-[1.2rem] leading-relaxed font-medium">{card.right}</p>
              {card.why && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{card.why}</p>}
              {answer.trim() && <p className={cn("mt-2 text-sm font-medium", matches && "text-success")}>{matches ? "That matches." : "Compare it with yours. Be honest."}</p>}
            </div>
          </div>
        )}
      </div>
      {!revealed ? (
        <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => setRevealed(true)}>
          <Eye /> Show answer
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <Button size="lg" variant="outline" className="tap h-14 rounded-2xl text-base" onClick={() => mark(false)}>
            <X /> Not yet
          </Button>
          <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => mark(true)}>
            <Check /> I got it right
          </Button>
        </div>
      )}
    </div>
  );
}
