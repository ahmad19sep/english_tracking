"use client";

import { useFormStatus } from "react-dom";
import { CircleAlert, CircleCheck, Loader2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** A labeled text input. `icon` adds a quiet leading glyph inside the field. */
export function Field({
  label,
  hint,
  icon: Icon,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { label: string; hint?: string; icon?: LucideIcon }) {
  const id = props.id ?? props.name;
  const hintId = hint && id ? `${id}-hint` : undefined;
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
        )}
        <Input
          id={id}
          aria-describedby={hintId}
          className={cn(
            "h-13 rounded-xl border-input bg-card px-4 text-base shadow-card transition-shadow md:text-base dark:bg-card",
            "focus-visible:shadow-raised",
            Icon && "pl-11",
          )}
          {...props}
        />
      </div>
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SubmitButton({ children, className, ...props }: React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      className={cn("tap h-13 w-full rounded-2xl text-base shadow-raised", className)}
      {...props}
    >
      {pending && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  );
}

/** Form feedback. An icon carries the meaning with the color. */
export function FormMessage({ error, message }: { error?: string; message?: string }) {
  if (!error && !message) return null;
  const Icon = error ? CircleAlert : CircleCheck;
  return (
    <p
      role={error ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        error ? "border-destructive/30 bg-destructive/5 text-destructive" : "border-success/30 bg-success/5 text-success",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{error ?? message}</span>
    </p>
  );
}
