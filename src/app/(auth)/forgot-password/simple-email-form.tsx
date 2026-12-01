"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/form-bits";
import { requestPasswordReset, type AuthState } from "../actions";

export function SimpleEmailForm() {
  const [state, action] = useActionState(requestPasswordReset, {} as AuthState);
  return (
    <form action={action} className="grid gap-5">
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
      <FormMessage error={state.error} message={state.message} />
      <SubmitButton>Send reset link</SubmitButton>
    </form>
  );
}
