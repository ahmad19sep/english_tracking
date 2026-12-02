"use client";

import { useState } from "react";
import { Eye, RotateCcw, ThumbsUp, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { speakText } from "@/components/library/glossary-term";
import type { RecallCard } from "@/lib/domain/lessons";
import { cn } from "@/lib/utils";

/**
 * Active recall: the meaning first, the learner says or thinks of the phrase, then reveals it.
 * Honest self-marking, like a teacher asking "Do you remember...?".
 */
export function RecallCards({ cards, onDone, showLesson = false }: { cards: RecallCard[]; onDone: (known: number) => void; showLesson?: boolean }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [known, setKnown] = useState<boolean[]>([]);
  const card = cards[i];
  if (!card) return null;

  const mark = (k: boolean) => {
    const next = [...known, k];
    setKnown(next);
    setShown(false);
    if (i + 1 >= cards.length) onDone(next.filter(Boolean).length);
    else setI(i + 1);
  };

  return (
    <div className="mx-auto grid w-full max-w-xl gap-4">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="eyebrow">Remember the phrase</span>
          <span className="numeral text-sm text-muted-foreground tabular-nums">
            {i + 1} / {cards.length}
          </span>
        </div>
        <div className="mt-2 flex gap-1" aria-hidden>
          {cards.map((c, k) => (
            <span
              key={`${c.lesson}-${c.phrase}`}
              className={cn("h-1.5 flex-1 rounded-full", k < known.length ? (known[k] ? "bg-success" : "bg-grammar") : k === i ? "bg-flame" : "bg-foreground/10")}
            />
          ))}
        </div>
      </div>
      <div key={i} className="surface-raised rise p-5 sm:p-7">
        {showLesson && <p className="mb-2 text-xs font-medium text-flame-ink">From Lesson {card.lesson}</p>}
        <p className="eyebrow font-sans">Meaning</p>
        <p className="mt-1.5 font-serif text-[1.3rem] leading-relaxed">{card.meaning}</p>
        {!shown ? (
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Say the phrase out loud, or think of it. Then check.</p>
        ) : (
          <div className="rise mt-5 rounded-2xl border bg-muted/30 p-4" role="status">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xl leading-snug font-medium">{card.phrase}</p>
              <Button variant="outline" size="icon" className="tap -mt-1 shrink-0 rounded-full" onClick={() => speakText(card.phrase)} aria-label={`Hear "${card.phrase}"`}>
                <Volume2 />
              </Button>
            </div>
            <p className="mt-2 font-serif text-[16px] leading-relaxed text-muted-foreground">{card.example}</p>
          </div>
        )}
      </div>
      {!shown ? (
        <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => setShown(true)}>
          <Eye /> Show the phrase
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Button size="lg" variant="outline" className="tap h-14 rounded-2xl bg-card text-base" onClick={() => mark(false)}>
            <RotateCcw /> Not yet
          </Button>
          <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => mark(true)}>
            <ThumbsUp /> I knew it
          </Button>
        </div>
      )}
    </div>
  );
}
