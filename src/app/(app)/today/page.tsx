import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, MessageSquareQuote, Moon, Send, Sparkles } from "lucide-react";
import { PHRASES } from "@/content";
import { PageShell } from "@/components/page-header";
import { ProgressRing } from "@/components/progress-ring";
import { StreakFlame } from "@/components/streak-flame";
import { Burst } from "@/components/celebration";
import { Button } from "@/components/ui/button";
import { addDays, formatLocalDate } from "@/lib/domain/dates";
import { currentStreak, isPerfect, type DaySummary } from "@/lib/domain/streak";
import { requireLearner } from "@/lib/server/auth";
import { getInsight } from "@/lib/server/insights";
import { buildPlan, ensurePlan } from "@/lib/server/plan";
import { trackOf } from "@/lib/tracks";
import { cn, plural } from "@/lib/utils";
import { startRealWorkCheck } from "./actions";
import { TaskList, type TaskView } from "./task-list";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const { supabase, userId, profile, today, startDate } = await requireLearner();
  const { plan, tasks } = await ensurePlan(supabase, userId, profile, today);

  const [{ data: days }, { data: watch }] = await Promise.all([
    supabase.from("v_day_summary").select("*").eq("user_id", userId).gte("local_date", startDate).lte("local_date", today),
    supabase
      .from("mistakes")
      .select("wrong, right, category, occurrences")
      .eq("user_id", userId)
      .eq("state", "active")
      .order("last_seen", { ascending: false })
      .order("occurrences", { ascending: false })
      .limit(1),
  ]);
  const summaries = (days ?? []) as unknown as DaySummary[];
  const streak = currentStreak(summaries, { today, startDate, restWeekday: profile.rest_weekday });

  const planned = tasks.filter((t) => !t.is_bonus);
  const doneCount = planned.filter((t) => t.status === "done").length;
  const minutesDone = tasks.reduce((s, t) => s + (t.status === "done" ? t.minutes_spent : 0), 0);
  const left = planned.length - doneCount;
  const perfect = isPerfect(summaries.find((d) => d.local_date === today));
  const allDone = planned.length > 0 && left === 0;

  const phrases = [...PHRASES].sort((a, b) => (a.id < b.id ? -1 : 1));
  const phrase = phrases[(plan.day_number - 1) % phrases.length];
  const insight = await getInsight(supabase, userId, profile, today);

  let tomorrow: { label: string; track: string }[] = [];
  if (allDone) {
    const { output } = await buildPlan(supabase, userId, profile, addDays(today, 1));
    tomorrow = output.tasks.map((t) => ({ label: String(t.meta.label ?? t.title), track: t.track }));
  }

  const views: TaskView[] = tasks.map((t) => ({
    id: t.id,
    track: t.track,
    task_type: t.task_type,
    title: t.title,
    label: String((t.meta as { label?: string })?.label ?? trackOf(t.track).label),
    context: t.context as "anywhere" | "focus",
    est_minutes: t.est_minutes,
    status: t.status as TaskView["status"],
    score: t.score == null ? null : Number(t.score),
    is_bonus: t.is_bonus,
  }));

  const statusLine = plan.is_rest_day
    ? "Rest day. A short look back, then rest."
    : allDone
      ? "Every task is done."
      : `${plural(left, "task")} left.`;

  return (
    <PageShell wide>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:gap-10">
        <div className="min-w-0">
          <header className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground">{formatLocalDate(today, "EEEE, MMMM d")}</p>
              <h1 className="mt-1 text-4xl leading-none font-medium md:text-5xl">
                Day <span className="numeral">{plan.day_number}</span>
              </h1>
              <p className="mt-3 text-lg">{statusLine}</p>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-2">
              <div className="relative">
                <ProgressRing value={minutesDone} max={plan.planned_minutes} size={96} stroke={9} label={`${minutesDone} of ${plan.planned_minutes} minutes done`}>
                  <span>
                    <span className="numeral block text-2xl leading-none font-medium">{minutesDone}</span>
                    <span className="text-xs text-muted-foreground">of {plan.planned_minutes} min</span>
                  </span>
                </ProgressRing>
                {perfect && <Burst />}
              </div>
              <StreakFlame days={streak} />
            </div>
          </header>

          {watch?.[0] && !plan.is_rest_day && (
            <Link
              href="/mistakes"
              className="mt-6 flex items-start gap-3 rounded-2xl border border-grammar/40 bg-grammar/10 px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-grammar-ink" aria-hidden />
              <span className="min-w-0 text-sm">
                <span className="block font-medium">Watch out today</span>
                <span className="block text-muted-foreground">
                  <span className="line-through decoration-destructive/60">{watch[0].wrong}</span> →{" "}
                  <span className="font-medium text-foreground">{watch[0].right}</span>
                  {watch[0].occurrences > 1 && <> · seen {watch[0].occurrences} times</>}
                </span>
              </span>
            </Link>
          )}

          {insight && (
            <div className="mt-4 flex items-start gap-3 rounded-2xl border bg-card px-4 py-3">
              <Sparkles className="mt-0.5 size-5 shrink-0 text-flame-ink" aria-hidden />
              <p className="text-sm">{insight}</p>
            </div>
          )}

          <div className="mt-6">
            <TaskList tasks={views} onTheGo={profile.on_the_go} />
          </div>

          {allDone && (
            <div className="relative mt-6 overflow-hidden rounded-2xl border bg-card p-5">
              <div className="flex items-center gap-3">
                <Moon className="size-5 text-muted-foreground" aria-hidden />
                <p className="font-medium">{plan.is_rest_day ? "Rest well." : "Done for today. Tomorrow looks like this:"}</p>
              </div>
              {tomorrow.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {tomorrow.map((t, i) => {
                    const tr = trackOf(t.track);
                    return (
                      <li key={i} className={cn("rounded-full px-3 py-1 text-xs font-medium", tr.soft, tr.text)}>
                        {t.label}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        <aside className="grid content-start gap-4">
          <div className="rounded-2xl border bg-card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-client-ink">
              <MessageSquareQuote className="size-4" aria-hidden /> Phrase for clients
            </div>
            <p className="mt-3 font-heading text-xl leading-snug">&ldquo;{phrase.phrase}&rdquo;</p>
            <p className="mt-2 text-sm text-muted-foreground">{phrase.example}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              {phrase.situation[0].toUpperCase() + phrase.situation.slice(1).replaceAll("-", " ")} · {phrase.tone}
            </p>
          </div>

          <form action={startRealWorkCheck} className="rounded-2xl border bg-card p-5">
            <p className="font-medium">About to send a client message?</p>
            <p className="mt-1 text-sm text-muted-foreground">Check it first. You get a send-ready version and a bonus score.</p>
            <Button type="submit" variant="outline" className="tap mt-4 w-full rounded-xl">
              <Send /> Check a real message
            </Button>
          </form>
        </aside>
      </div>
    </PageShell>
  );
}
