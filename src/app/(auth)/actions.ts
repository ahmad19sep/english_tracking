"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getOrigin } from "@/lib/server/auth";
import { safeNext } from "@/lib/safe-next";

export type AuthState = { error?: string; message?: string; email?: string };

const Email = z.email("Enter a valid email address.");
const Password = z.string().min(8, "Use at least 8 characters.");


export async function signInWithPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const parsed = z.object({ email: Email, password: z.string().min(1, "Enter your password.") }).safeParse({
    email,
    password: form.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Wrong email or password. Try again, or use a magic link.", email };
  redirect(safeNext(form.get("next")));
}

export async function sendMagicLink(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const parsed = Email.safeParse(email);
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };
  const supabase = await createClient();
  const origin = await getOrigin();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}` },
  });
  if (error) return { error: "We could not send the link. Wait a minute and try again.", email };
  return { message: "Check your email. Open the link on this device to sign in.", email };
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const parsed = z
    .object({ name: z.string().trim().min(1, "Enter your name.").max(60), email: Email, password: Password })
    .safeParse({ name: form.get("name"), email, password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };
  const supabase = await createClient();
  const origin = await getOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.name },
      emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
    },
  });
  if (error) {
    if (/registered|exists/i.test(error.message)) return { error: "This email already has an account. Sign in instead.", email };
    return { error: error.message, email };
  }
  // With email confirmation on, Supabase hides existing accounts: it returns a user with no identities.
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return { error: "This email already has an account. Sign in instead, or reset your password.", email };
  }
  if (data.session) redirect("/onboarding");
  return { message: "Almost done. Check your email and open the link on this device to confirm your account.", email };
}

export async function requestPasswordReset(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const parsed = Email.safeParse(email);
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };
  const supabase = await createClient();
  const origin = await getOrigin();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/auth/update-password`,
  });
  // Same message either way, so nobody can test which emails have accounts.
  return { message: "If this email has an account, a reset link is on its way.", email };
}

export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = Password.safeParse(form.get("password"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { error: "Your reset link has expired. Ask for a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) return { error: error.message };
  redirect("/today");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
