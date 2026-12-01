import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, GraduationCap, NotebookText, Repeat2 } from "lucide-react";
import { PageHeader, PageShell } from "@/components/page-header";
import { requireLearner } from "@/lib/server/auth";
import { getCurrentStages } from "@/lib/server/stages";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Me" };

export default async function MePage() {
  const { supabase, userId, profile, email } = await requireLearner().then(async (l) => ({
    ...l,
    email: (await l.supabase.auth.getClaims()).data?.claims?.email as string | undefined,
  }));
  const stages = await getCurrentStages(supabase, userId);
  const sampleTools = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ENABLE_SAMPLE_DATA === "true";

  return (
    <PageShell>
      <PageHeader eyebrow={email} title={profile.display_name || "Me"} subtitle="Your plan, targets and data." />
      <nav aria-label="Records" className="mt-6 grid grid-cols-2 gap-2 md:hidden">
        {[
          { href: "/journal", label: "Journal", icon: NotebookText },
          { href: "/mistakes", label: "Mistake Bank", icon: Repeat2 },
          { href: "/weekly", label: "Weekly review", icon: CalendarDays },
          { href: "/ielts", label: "IELTS mocks", icon: GraduationCap },
        ].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="tap flex items-center gap-2 rounded-2xl border bg-card px-3 py-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Icon className="size-4 text-muted-foreground" aria-hidden /> <span className="flex-1">{label}</span>
            <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </nav>
      <SettingsForm
        profile={{
          display_name: profile.display_name,
          ielts_module: profile.ielts_module as "academic" | "general",
          ielts_target: Number(profile.ielts_target),
          exam_date: profile.exam_date,
          daily_minutes: profile.daily_minutes,
          rest_weekday: profile.rest_weekday,
          accent_enabled: profile.accent_enabled,
          ai_provider: profile.ai_provider as "chatgpt" | "claude",
          new_items_per_day: profile.new_items_per_day,
          journey_hours_target: profile.journey_hours_target,
          theme: profile.theme as "light" | "dark" | "system",
          timezone: profile.timezone,
        }}
        stages={{ writing: stages.writing.stage, speaking: stages.speaking.stage }}
        sampleTools={sampleTools}
      />
    </PageShell>
  );
}
