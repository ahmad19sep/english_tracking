import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "../auth-shell";
import { SimpleEmailForm } from "./simple-email-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password."
      subtitle="We will email you a link to choose a new one."
      footer={
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          Back to sign in
        </Link>
      }
    >
      <SimpleEmailForm />
    </AuthShell>
  );
}
