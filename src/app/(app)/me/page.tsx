import type { Metadata } from "next";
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
