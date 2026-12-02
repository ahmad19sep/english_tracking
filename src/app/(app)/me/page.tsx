import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, GraduationCap, NotebookText, Repeat2 } from "lucide-react";
import { PageShell } from "@/components/page-header";
import { dayNumber, diffDays, formatLocalDate } from "@/lib/domain/dates";
import { requireLearner } from "@/lib/server/auth";
import { getCurrentStages } from "@/lib/server/stages";
import { plural } from "@/lib/utils";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Me" };

const RECORDS = [
  { href: "/journal", label: "Journal", hint: "Day by day", icon: NotebookText },
  { href: "/mistakes", label: "Mistake Bank", hint: "Errors to fix", icon: Repeat2 },
  { href: "/weekly", label: "Weekly review", hint: "Week by week", icon: CalendarDays },
  { href: "/ielts", label: "IELTS mocks", hint: "Full test scores", icon: GraduationCap },
];

export default async function MePage() {
  const { supabase, userId, profile, email, today, startDate } = await requireLearner().then(async (l) => ({
    ...l,
    email: (await l.supabase.auth.getClaims()).data?.claims?.email as string | undefined,
  }));
  const stages = await getCurrentStages(supabase, userId);
  const sampleTools = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_ENABLE_SAMPLE_DATA === "true";

  const name = profile.display_name.trim() || "Me";
  const initial = (Array.from(name)[0] ?? "M").toUpperCase();
  const examIn = profile.exam_date ? diffDays(today, profile.exam_date) : null;
  const stats: Array<{ label: string; value: string; unit?: string }> = [
    { label: "Day", value: String(dayNumber(startDate, today)) },
    { label: "Level", value: profile.current_level },
    { label: "Target", value: Number(profile.ielts_target).toFixed(1) },
    { label: "Daily", value: String(profile.daily_minutes), unit: "min" },
  ];

  return (
    <PageShell wide>
      <div className="mx-auto grid max-w-3xl gap-6 xl:max-w-none xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-8">
        <div className="min-w-0 xl:sticky xl:top-10 xl:self-start">
          <header className="hero rise p-5 sm:p-6 xl:p-5">
            <div className="flex items-center gap-4">
              <span
                className="grid size-16 shrink-0 place-items-center rounded-2xl font-heading text-[2rem] leading-none font-medium text-on-color"
                style={{
                  background: "linear-gradient(150deg, color-mix(in oklch, var(--flame) 62%, var(--grammar)), var(--flame))",
                  boxShadow:
                    "inset 0 1px 0 oklch(1 0 0 / 0.4), inset 0 0 0 1px oklch(1 0 0 / 0.12), 0 10px 24px -8px color-mix(in oklch, var(--flame) 70%, transparent)",
                }}
                aria-hidden
              >
                {initial}
              </span>
              <div className="min-w-0">
                <p className="eyebrow">Your account</p>
                <h1 className="mt-1 line-clamp-2 text-[1.9rem] leading-[1.1] font-medium tracking-tight break-words">{name}</h1>
                {email && <p className="mt-1 truncate text-sm text-hero-muted">{email}</p>}
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-4 gap-2 border-t border-hero-foreground/12 pt-4">
              {stats.map((s) => (
                <div key={s.label} className="min-w-0">
                  <dt className="eyebrow">{s.label}</dt>
                  <dd className="numeral mt-1.5 text-2xl leading-none font-medium whitespace-nowrap">
                    {s.value}
                    {s.unit && <span className="ml-1 font-sans text-xs font-normal text-hero-muted">{s.unit}</span>}
                  </dd>
                </div>
              ))}
            </dl>

            <p className="mt-4 text-sm leading-snug text-hero-muted">
              Started {formatLocalDate(startDate, "MMMM d, yyyy")}.
              {examIn != null && examIn >= 0 && (
                <>
                  {" "}
                  <span className="font-medium text-hero-foreground">{examIn === 0 ? "Exam today." : `Exam in ${plural(examIn, "day")}.`}</span>
                </>
              )}
            </p>
          </header>

          <nav aria-labelledby="records-title" className="@container mt-5">
            <p id="records-title" className="eyebrow mb-2 px-1">
              Records
            </p>
            <ul className="stagger grid grid-cols-2 gap-2.5 @xl:grid-cols-4">
              {RECORDS.map(({ href, label, hint, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="surface lift group flex h-full flex-col p-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="flex items-start justify-between">
                      <span className="tint-icon size-10 rounded-[1rem]!">
                        <Icon className="size-5 text-flame-ink" aria-hidden />
                      </span>
                      <ArrowUpRight
                        className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden
                      />
                    </span>
                    <span className="mt-3 block text-[15px] leading-tight font-medium">{label}</span>
                    <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{hint}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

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
          email={email}
        />
      </div>
    </PageShell>
  );
}
