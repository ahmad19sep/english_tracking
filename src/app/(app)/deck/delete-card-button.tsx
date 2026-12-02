"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteCard } from "./actions";

export function DeleteCardButton({ id, phrase }: { id: string; phrase: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="tap size-11 shrink-0 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/15"
      disabled={pending}
      aria-label={`Delete "${phrase}"`}
      onClick={() => {
        if (!confirm(`Delete "${phrase}" from your deck?`)) return;
        start(async () => {
          const r = await deleteCard(id);
          if (r.error) toast.error(r.error);
        });
      }}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
    </Button>
  );
}
