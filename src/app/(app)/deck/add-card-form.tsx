"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addCustomCard } from "./actions";

export function AddCardForm() {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  if (!open)
    return (
      <Button variant="outline" className="tap w-full rounded-xl" onClick={() => setOpen(true)}>
        <Plus /> Add your own phrase
      </Button>
    );
  return (
    <form
      className="grid gap-3 rounded-2xl border bg-card p-4"
      action={(fd) =>
        start(async () => {
          const r = await addCustomCard({
            phrase: String(fd.get("phrase") ?? ""),
            meaning: String(fd.get("meaning") ?? ""),
            example: String(fd.get("example") ?? ""),
            collocations: String(fd.get("collocations") ?? ""),
            tags: String(fd.get("tags") ?? ""),
          });
          if (r.error) toast.error(r.error);
          else {
            toast.success("Added. You will learn it in your next vocabulary session.");
            setOpen(false);
          }
        })
      }
    >
      <p className="font-medium">Add a phrase</p>
      <p className="-mt-2 text-sm text-muted-foreground">Add the whole collocation, not a single word: &ldquo;meet a deadline&rdquo;, not &ldquo;deadline&rdquo;.</p>
      <Input name="phrase" required minLength={2} placeholder="Phrase" aria-label="Phrase" className="h-11 rounded-xl" />
      <Input name="meaning" placeholder="Meaning in simple English" aria-label="Meaning" className="h-11 rounded-xl" />
      <Input name="example" placeholder="Example sentence" aria-label="Example sentence" className="h-11 rounded-xl" />
      <Input name="collocations" placeholder="Partners, comma separated (optional)" aria-label="Collocations" className="h-11 rounded-xl" />
      <Input name="tags" placeholder="Tags, comma separated (optional)" aria-label="Tags" className="h-11 rounded-xl" />
      <div className="flex gap-2">
        <Button type="submit" className="tap flex-1 rounded-xl" disabled={pending}>
          Add to deck
        </Button>
        <Button type="button" variant="ghost" className="tap rounded-xl" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
