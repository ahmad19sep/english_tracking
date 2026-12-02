"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addCustomCard } from "./actions";

const field = "h-12 rounded-xl bg-card dark:bg-card";

export function AddCardForm() {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  if (!open)
    return (
      <Button
        variant="outline"
        className="tap h-12 w-full rounded-2xl border-dashed border-foreground/25 bg-card/60 text-[15px] hover:border-foreground/40 hover:bg-card dark:border-foreground/25 dark:bg-card/60"
        onClick={() => setOpen(true)}
      >
        <Plus /> Add your own phrase
      </Button>
    );
  return (
    <form
      className="surface-raised rise grid gap-3 p-4 sm:p-5"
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
      <div>
        <p className="font-heading text-xl font-medium">Add a phrase</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Add the whole collocation, not a single word: &ldquo;meet a deadline&rdquo;, not &ldquo;deadline&rdquo;.</p>
      </div>
      <Input name="phrase" required minLength={2} autoFocus placeholder="Phrase" aria-label="Phrase" className={`${field} font-heading text-lg md:text-lg`} />
      <Input name="meaning" placeholder="Meaning in simple English" aria-label="Meaning" className={field} />
      <Input name="example" placeholder="Example sentence" aria-label="Example sentence" className={field} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input name="collocations" placeholder="Partners, comma separated (optional)" aria-label="Collocations" className={field} />
        <Input name="tags" placeholder="Tags, comma separated (optional)" aria-label="Tags" className={field} />
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="tap h-12 flex-1 rounded-2xl text-[15px]" disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden />}
          Add to deck
        </Button>
        <Button type="button" variant="ghost" className="tap h-12 rounded-2xl px-4 text-[15px]" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
