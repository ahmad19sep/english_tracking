import type { Metadata } from "next";
import { AuthShell } from "@/app/(auth)/auth-shell";
import { NewPasswordForm } from "./new-password-form";

export const metadata: Metadata = { title: "New password" };

export default function UpdatePasswordPage() {
  return (
    <AuthShell title="Choose a new password." subtitle="Then we will take you to today's plan.">
      <NewPasswordForm />
    </AuthShell>
  );
}
