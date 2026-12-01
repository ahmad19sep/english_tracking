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
          className="rounded-sm underline decoration-vocabulary decoration-2 underline-offset-4 outline-none hover:bg-vocabulary/12 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {text}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 rounded-2xl p-4" align="start">
        <div className="flex items-start justify-between gap-2">
          <p className="font-heading text-lg leading-snug">{phrase}</p>
          <Button variant="ghost" size="icon" className="tap -mt-1 -mr-2 shrink-0" onClick={() => speakText(phrase)} aria-label={`Hear "${phrase}"`}>
            <Volume2 />
          </Button>
        </div>
        <p className="mt-1 text-sm">{meaning}</p>
        <Button
          size="sm"
          variant={added ? "secondary" : "outline"}
          className="tap mt-3 w-full rounded-xl"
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
      </PopoverContent>
    </Popover>
  );
}
