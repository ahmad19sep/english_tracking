"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { KeyRound, Mail } from "lucide-react";
import { Field, FormMessage, SubmitButton } from "@/components/form-bits";
import { cn } from "@/lib/utils";
import { sendMagicLink, signInWithPassword, type AuthState } from "../actions";

const MODES = [
  { id: "password", label: "Password", icon: KeyRound },
  { id: "magic", label: "Email me a link", icon: Mail },
] as const;

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [pwState, pwAction] = useActionState(signInWithPassword, {} as AuthState);
  const [mlState, mlAction] = useActionState(sendMagicLink, {} as AuthState);
  const state = mode === "password" ? pwState : mlState;

  return (
    <div className="grid gap-6">
      <div role="tablist" aria-label="Sign-in method" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1 dark:bg-background/70">
        {MODES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={mode === id}
            onClick={() => setMode(id)}
            className={cn(
              "tap inline-flex items-center justify-center gap-2 rounded-xl px-1.5 text-sm font-medium whitespace-nowrap outline-none transition-[background-color,color,box-shadow]",
              "focus-visible:ring-3 focus-visible:ring-ring/50",
              mode === id ? "bg-card text-foreground shadow-card dark:bg-accent" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0 max-[419px]:hidden" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {linkError && !state.error && !state.message && (
        <FormMessage error="That link did not work here. If you were confirming your email, it is probably confirmed already: sign in with your password. Email links work best on the device where you asked for them." />
      )}

      <form action={mode === "password" ? pwAction : mlAction} className="grid gap-5" key={mode}>
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
        {mode === "password" ? (
          <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        ) : (
          <p className="-mt-1 text-sm leading-relaxed text-muted-foreground">
            We will send a one-time link. Open it on this device and you are in. No password needed.
          </p>
        )}
        <FormMessage error={state.error} message={state.message} />
        <SubmitButton>{mode === "password" ? "Sign in" : "Send magic link"}</SubmitButton>
        {mode === "password" && (
          <Link
            href="/forgot-password"
            className="tap -my-2 inline-flex items-center justify-self-center rounded-lg px-2 text-sm font-medium text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Forgot your password?
          </Link>
        )}
      </form>
    </div>
  );
}
