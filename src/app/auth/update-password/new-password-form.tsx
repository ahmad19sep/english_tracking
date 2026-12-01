"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton } from "@/components/form-bits";
import { updatePassword, type AuthState } from "@/app/(auth)/actions";

export function NewPasswordForm() {
  const [state, action] = useActionState(updatePassword, {} as AuthState);
  return (
    <form action={action} className="grid gap-5">
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        hint="At least 8 characters."
      />
      <FormMessage error={state.error} message={state.message} />
      <SubmitButton>Save password</SubmitButton>
    </form>
  );
}
