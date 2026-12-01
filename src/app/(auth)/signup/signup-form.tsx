"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/form-bits";
import { signUp, type AuthState } from "../actions";

export function SignupForm() {
  const [state, action] = useActionState(signUp, {} as AuthState);
  return (
    <form action={action} className="grid gap-5">
      <Field label="Your name" name="name" autoComplete="given-name" required />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        hint="At least 8 characters."
      />
      <FormMessage error={state.error} message={state.message} />
      <SubmitButton>Create account</SubmitButton>
    </form>
  );
}
