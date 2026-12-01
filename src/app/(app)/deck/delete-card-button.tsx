"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteCard } from "./actions";

export function DeleteCardButton({ id, phrase }: { id: string; phrase: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      className="tap shrink-0 text-muted-foreground"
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
      <Trash2 />
    </Button>
  );
}
