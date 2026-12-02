"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Plus, Volume2 } from "lucide-react";
import { addNoticed } from "@/app/(app)/deck/actions";
import { learnWord } from "@/app/(app)/words/actions";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function speakText(text: string, rate = 0.95) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = rate;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

/** A tappable phrase in a text: meaning, pronunciation, and one tap into the deck. */
export function GlossaryTerm({
  text,
  phrase,
  meaning,
  vocabId,
  source,
}: {
  text: string;
  phrase: string;
  meaning: string;
  vocabId?: string;
  source: string;
}) {
  const [added, setAdded] = useState(false);
  const [pending, start] = useTransition();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="-mx-0.5 rounded-[5px] px-0.5 text-left underline decoration-vocabulary/70 decoration-[1.5px] underline-offset-[5px] outline-none transition-colors hover:bg-vocabulary/12 hover:decoration-vocabulary focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-vocabulary/18 data-[state=open]:decoration-vocabulary"
        >
          {text}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(20rem,calc(100vw-2rem))] gap-0 overflow-hidden rounded-2xl border p-0 font-sans text-base shadow-float ring-0" align="start" sideOffset={8} collisionPadding={16}>
        <div className="h-1 bg-vocabulary" aria-hidden />
        <div className="p-4">
          <p className="text-[0.68rem] leading-4 font-semibold tracking-[0.12em] text-vocabulary-ink uppercase">{added ? "In your deck" : "Phrase"}</p>
          <div className="mt-1 flex items-start justify-between gap-2">
            <p className="font-heading text-[1.3rem] leading-snug font-medium text-pretty">{phrase}</p>
            <Button variant="outline" size="icon" className="tap -mt-1 -mr-1 shrink-0 rounded-full" onClick={() => speakText(phrase)} aria-label={`Hear "${phrase}"`}>
              <Volume2 />
            </Button>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed text-pretty text-muted-foreground">{meaning}</p>
          <Button
            variant={added ? "secondary" : "default"}
            className="tap mt-4 h-11 w-full rounded-xl text-sm"
            disabled={added || pending}
            onClick={() =>
              start(async () => {
                const r = vocabId ? await learnWord(vocabId) : await addNoticed([phrase], source);
                if ("error" in r && r.error) toast.error(r.error);
                else {
                  setAdded(true);
                  toast.success("In your deck.");
                }
              })
            }
          >
            {added ? <Check /> : <Plus />} {added ? "In your deck" : "Add to my deck"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
