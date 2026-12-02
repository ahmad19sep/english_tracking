"use client";

import { createContext, useContext, useState, useTransition } from "react";
import { Check, Loader2, Plus, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { learnWord } from "./actions";

/** Says the phrase in American English. `compact` is a round icon button for use beside the IPA. */
export function SpeakButton({ phrase, compact = false, className }: { phrase: string; compact?: boolean; className?: string }) {
  const speak = () => {
    if (!("speechSynthesis" in window)) {
      toast.error("Speech is not available in this browser.");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  if (compact) {
    return (
      <Button
        type="button"
        variant="outline"
        aria-label="Hear it"
        className={cn("size-11 shrink-0 rounded-full bg-card shadow-card [&_svg:not([class*='size-'])]:size-5", className)}
        onClick={speak}
      >
        <Volume2 aria-hidden />
      </Button>
    );
  }

  return (
    <Button type="button" variant="outline" size="lg" className={cn("tap h-12 rounded-2xl bg-card px-4 text-[15px] shadow-card", className)} onClick={speak}>
      <Volume2 aria-hidden /> Hear it
    </Button>
  );
}

const LearnContext = createContext<{ learned: boolean; setLearned: (value: boolean) => void } | null>(null);

/** Shares one "in your deck" state between the Learn buttons of an entry page. */
export function LearnProvider({ initialLearned, children }: { initialLearned: boolean; children: React.ReactNode }) {
  const [learned, setLearned] = useState(initialLearned);
  return <LearnContext value={{ learned, setLearned }}>{children}</LearnContext>;
}

/**
 * Adds the item to the deck.
 *
 * On an entry page (inside `LearnProvider`) it is placed twice and exactly one shows at a time:
 * `slot="entry"` sits in the entry header (always on desktop; on phones once the item is in the deck),
 * `slot="floating"` sticks above the tab bar on phones until the item is learned, so the main action
 * stays within thumb reach. Put the floating one last inside the page shell.
 */
export function LearnButton({ contentId, initialLearned = false, slot }: { contentId: string; initialLearned?: boolean; slot?: "entry" | "floating" }) {
  const shared = useContext(LearnContext);
  const [own, setOwn] = useState(initialLearned);
  const learned = shared ? shared.learned : own;
  const setLearned = shared ? shared.setLearned : setOwn;
  const [pending, start] = useTransition();
  const floating = slot === "floating";

  if (learned) {
    if (floating) return null;
    return (
      <Button type="button" variant="outline" size="lg" className="h-12 rounded-2xl border-success/40 bg-success/10 px-4 text-[15px] disabled:opacity-100 dark:border-success/40 dark:bg-success/10" disabled>
        <Check className="text-success" aria-hidden /> In your deck
      </Button>
    );
  }

  const button = (
    <Button
      type="button"
      size="lg"
      className={cn("tap h-12 rounded-2xl px-5 text-[15px]", floating && "h-14 w-full text-base shadow-float")}
      disabled={pending}
      onClick={() => {
        start(async () => {
          const result = await learnWord(contentId);
          if (result.error) {
            toast.error(result.error);
            return;
          }
          setLearned(true);
          toast.success(result.alreadyInDeck ? "This item is already in your deck." : "Added to your deck and ready to study.");
        });
      }}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
      {pending ? "Adding…" : "Learn now"}
    </Button>
  );

  if (floating) return <div className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 mt-8 md:hidden">{button}</div>;
  if (slot === "entry") return <div className="max-md:hidden">{button}</div>;
  return button;
}
