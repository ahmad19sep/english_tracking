"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/form-bits";
import { cn } from "@/lib/utils";
import { sendMagicLink, signInWithPassword, type AuthState } from "../actions";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [pwState, pwAction] = useActionState(signInWithPassword, {} as AuthState);
  const [mlState, mlAction] = useActionState(sendMagicLink, {} as AuthState);
  const state = mode === "password" ? pwState : mlState;

  return (
    <div className="grid gap-6">
      <div role="tablist" aria-label="Sign-in method" className="grid grid-cols-2 rounded-xl bg-muted p-1">
        {(["password", "magic"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "tap rounded-lg text-sm font-medium transition-colors",
              mode === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {m === "password" ? "Password" : "Email me a link"}
          </button>
        ))}
      </div>

      {linkError && !state.error && !state.message && (
        <FormMessage error="That link did not work here. If you were confirming your email, it is probably confirmed already: sign in with your password. Email links work best on the device where you asked for them." />
      )}

      <form action={mode === "password" ? pwAction : mlAction} className="grid gap-5" key={mode}>
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
        {mode === "password" && (
          <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        )}
        <FormMessage error={state.error} message={state.message} />
        <SubmitButton>{mode === "password" ? "Sign in" : "Send magic link"}</SubmitButton>
        {mode === "password" && (
          <Link
            href="/forgot-password"
            className="justify-self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Forgot your password?
          </Link>
        )}
      </form>
    </div>
  );
}
