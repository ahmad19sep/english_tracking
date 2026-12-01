"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Plus, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { learnWord } from "./actions";

export function SpeakButton({ phrase }: { phrase: string }) {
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

  return (
    <Button type="button" variant="outline" size="lg" className="tap h-11 rounded-xl" onClick={speak}>
      <Volume2 aria-hidden /> Hear it
    </Button>
  );
}

export function LearnButton({ contentId, initialLearned }: { contentId: string; initialLearned: boolean }) {
  const [learned, setLearned] = useState(initialLearned);
  const [pending, start] = useTransition();

  if (learned) {
    return (
      <Button type="button" variant="outline" size="lg" className="h-11 rounded-xl" disabled>
        <Check aria-hidden /> In your deck
      </Button>
    );
  }

  return (
    <Button
      type="button"
      size="lg"
      className="tap h-11 rounded-xl"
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
}
