import Link from "next/link";
import type { Metadata } from "next";
import { safeNext } from "@/lib/safe-next";
import { AuthShell } from "../auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  return (
    <AuthShell
      title="Welcome back."
      subtitle="Sign in to see today's plan."
      footer={
        <>
          New here?{" "}
          <Link href="/signup" className="font-medium text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm next={next} linkError={sp.error === "link"} />
    </AuthShell>
  );
}
