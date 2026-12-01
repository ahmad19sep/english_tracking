import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/server/auth";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = { title: "Set up" };

export default async function OnboardingPage() {
  const profile = await getProfile();
  if (profile.onboarding_done && profile.start_date) redirect("/today");
  return (
    <OnboardingFlow
      initial={{
        display_name: profile.display_name,
        current_level: (["B1", "B2", "B2+", "C1", "C1+"].includes(profile.current_level)
          ? profile.current_level
          : "B2") as "B2",
        ielts_module: profile.ielts_module as "academic" | "general",
        ielts_target: Number(profile.ielts_target),
        exam_date: profile.exam_date,
        daily_minutes: profile.daily_minutes,
        rest_weekday: profile.rest_weekday,
        accent_enabled: profile.accent_enabled,
        ai_provider: profile.ai_provider as "chatgpt" | "claude",
        timezone: profile.timezone,
      }}
    />
  );
}
