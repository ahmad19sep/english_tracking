"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CopyButton({ text, label = "Copy", className, variant = "outline" }: { text: string; label?: string; className?: string; variant?: "outline" | "ghost" | "default" }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant={variant}
      size="sm"
      className={cn("tap rounded-lg", className)}
      onClick={() =>
        navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            toast.success("Copied.");
            setTimeout(() => setDone(false), 1500);
          },
          () => toast.error("Copy blocked. Select the text and copy it yourself."),
        )
      }
    >
      {done ? <Check /> : <Copy />} {label}
    </Button>
  );
}
