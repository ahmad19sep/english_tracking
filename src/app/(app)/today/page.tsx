import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, ArrowRight, BookOpen, BookOpenText, GraduationCap, Headphones, MessageSquareQuote, Moon, Send, Sparkles } from "lucide-react";
import { LESSON_REFS, PHRASES } from "@/content";
import { FOCUS_LABEL } from "@/lib/domain/lessons";
import { courseState } from "@/lib/server/lessons";
import { PageShell } from "@/components/page-header";
import { ProgressRing } from "@/components/progress-ring";
import { StreakFlame } from "@/components/streak-flame";
import { Burst } from "@/components/celebration";
import { Button } from "@/components/ui/button";
import { addDays, formatLocalDate } from "@/lib/domain/dates";
import { currentStreak, isPerfect } from "@/lib/domain/streak";
import { requireLearner } from "@/lib/server/auth";
import { getInsight } from "@/lib/server/insights";
import { buildPlan, ensurePlan } from "@/lib/server/plan";
import { getDaySummaries } from "@/lib/server/progress";
import { trackOf } from "@/lib/tracks";
import { cn, plural } from "@/lib/utils";
import { startRealWorkCheck } from "./actions";
import { TaskList, type TaskView } from "./task-list";
import { WeekStrip } from "./week-strip";

export const metadata: Metadata = { title: "Today" };

const EXPLORE = [
  { href: "/course", label: "Course map", icon: GraduationCap },
  { href: "/words", label: "Words & phrases", icon: BookOpenText },
  { href: "/read", label: "Read an article", icon: BookOpen },
  { href: "/listen", label: "Listen to a dialogue", icon: Headphones },
];

export default async function TodayPage() {
  const { supabase, userId, profile, today, startDate } = await requireLearner();
  const { plan, tasks } = await ensurePlan(supabase, userId, profile, today);

  const [summaries, { data: watch }] = await Promise.all([
    getDaySummaries(supabase, userId),
    supabase
      .from("mistakes")
      .select("wrong, right, category, occurrences")
      .eq("user_id", userId)
      .eq("state", "active")
      .order("last_seen", { ascending: false })
      .order("occurrences", { ascending: false })
      .limit(1),
  ]);
  const streak = currentStreak(summaries, { today, startDate, restWeekday: profile.rest_weekday });

  const planned = tasks.filter((t) => !t.is_bonus);
  const doneCount = planned.filter((t) => t.status === "done").length;
  const minutesDone = tasks.reduce((s, t) => s + (t.status === "done" ? t.minutes_spent : 0), 0);
  const left = planned.length - doneCount;
  const perfect = isPerfect(summaries.find((d) => d.local_date === today));
  const allDone = planned.length > 0 && left === 0;

  const phrases = [...PHRASES].sort((a, b) => (a.id < b.id ? -1 : 1));
  const phrase = phrases[(plan.day_number - 1) % phrases.length];

  // Plans saved before the course existed have no lesson: offer the next one here.
  const showLessonCard = !plan.is_rest_day && LESSON_REFS.length > 0 && !tasks.some((t) => t.track === "lesson");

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

  // The greeting follows the learner's clock, not the server's.
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: profile.timezone }).format(new Date()));
  const greeting = hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = profile.display_name.trim().split(/\s+/)[0];
  const watchMistake = plan.is_rest_day ? null : watch?.[0];

  return (
    <PageShell wide>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:gap-8">
        <div className="min-w-0">
          <header className="hero p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="eyebrow">{formatLocalDate(today, "EEEE, MMMM d")}</p>
                <h1 className="mt-2 text-5xl leading-none font-medium tracking-tight sm:text-6xl">
                  Day <span className="numeral">{plan.day_number}</span>
                </h1>
                <p className="mt-3 text-[17px] leading-snug text-hero-foreground/90">
                  {greeting}
                  {firstName ? `, ${firstName}` : ""}. <span className="font-medium text-hero-foreground">{statusLine}</span>
                </p>
              </div>
              <div className="relative shrink-0">
                <ProgressRing
                  value={minutesDone}
                  max={plan.planned_minutes}
                  size={104}
                  stroke={10}
                  trackClassName="stroke-hero-foreground/15"
                  label={`${minutesDone} of ${plan.planned_minutes} minutes done`}
                >
                  <span>
                    <span className="numeral block text-[1.7rem] leading-none font-medium">{minutesDone}</span>
                    <span className="text-[11px] text-hero-muted">of {plan.planned_minutes} min</span>
                  </span>
                </ProgressRing>
                {perfect && <Burst />}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <WeekStrip days={summaries} today={today} startDate={startDate} restWeekday={profile.rest_weekday} />
              <dl className="flex gap-6">
                <div>
                  <dt className="eyebrow">Streak</dt>
                  <dd className="mt-1">
                    <StreakFlame days={streak} />
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow">Tasks</dt>
                  <dd className="numeral mt-1 text-xl font-medium">
                    {doneCount}
                    <span className="text-hero-muted">/{planned.length}</span>
                  </dd>
                </div>
              </dl>
            </div>
          </header>

          <div className="flex flex-col gap-x-3 sm:flex-row">
            {watchMistake && (
              <Link
                href="/mistakes"
                style={{ "--tint": "var(--grammar)" } as React.CSSProperties}
                className="tint lift mt-4 flex min-w-0 flex-1 items-start gap-3 px-4 py-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-grammar-ink" aria-hidden />
                <span className="min-w-0 text-sm">
                  <span className="block font-medium">Watch out today</span>
                  <span className="block text-muted-foreground">
                    <span className="line-through decoration-destructive/60">{watchMistake.wrong}</span> →{" "}
                    <span className="font-medium text-foreground">{watchMistake.right}</span>
                    {watchMistake.occurrences > 1 && <> · seen {watchMistake.occurrences} times</>}
                  </span>
                </span>
              </Link>
            )}
            <Suspense fallback={null}>
              <InsightCard message={getInsight(supabase, userId, profile, today, plan)} />
            </Suspense>
          </div>

          {showLessonCard && (
            <Suspense fallback={null}>
              <NextLessonCard state={courseState(supabase, userId)} />
            </Suspense>
          )}

          <div className="mt-6">
            <TaskList tasks={views} onTheGo={profile.on_the_go} />
          </div>

          {allDone && (
            <div className="surface relative mt-6 overflow-hidden p-5">
              <div className="flex items-center gap-3">
                <Moon className="size-5 text-muted-foreground" aria-hidden />
                <p className="font-medium">{plan.is_rest_day ? "Rest well." : "Done for today. Tomorrow looks like this:"}</p>
              </div>
              <Suspense fallback={null}>
                <TomorrowTasks plan={buildPlan(supabase, userId, profile, addDays(today, 1))} />
              </Suspense>
            </div>
          )}
        </div>

        <aside className="stagger grid content-start gap-4">
          <div className="tint p-5" style={{ "--tint": "var(--client)" } as React.CSSProperties}>
            <div className="flex items-center gap-2 text-sm font-medium text-client-ink">
              <MessageSquareQuote className="size-4" aria-hidden /> Phrase for clients
            </div>
            <p className="mt-3 font-heading text-[1.35rem] leading-snug">&ldquo;{phrase.phrase}&rdquo;</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{phrase.example}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              {phrase.situation[0].toUpperCase() + phrase.situation.slice(1).replaceAll("-", " ")} · {phrase.tone}
            </p>
          </div>

          <form action={startRealWorkCheck} className="surface p-5">
            <p className="font-medium">About to send a client message?</p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Check it first. You get a send-ready version and a bonus score.</p>
            <Button type="submit" variant="outline" className="tap mt-4 w-full rounded-xl">
              <Send /> Check a real message
            </Button>
          </form>

          <nav aria-label="Extra practice" className="surface p-2">
            <p className="eyebrow px-3 pt-2.5 pb-1">Extra practice</p>
            {EXPLORE.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="tap flex items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Icon className="size-[18px] text-muted-foreground" aria-hidden />
                <span className="flex-1">{label}</span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
              </Link>
            ))}
          </nav>
        </aside>
      </div>
    </PageShell>
  );
}

async function InsightCard({ message }: { message: Promise<string | null> }) {
  const insight = await message;
  if (!insight) return null;
  return (
    <div className="surface mt-4 flex min-w-0 flex-1 items-start gap-3 px-4 py-3.5">
      <Sparkles className="mt-0.5 size-5 shrink-0 text-flame-ink" aria-hidden />
      <p className="text-sm leading-relaxed">{insight}</p>
    </div>
  );
}

async function NextLessonCard({ state }: { state: ReturnType<typeof courseState> }) {
  const { next } = await state;
  if (!next) return null;
  return (
    <Link
      href={`/course/${next.id}`}
      style={{ "--tint": "var(--flame)" } as React.CSSProperties}
      className="tint lift mt-6 flex items-center gap-4 p-4 shadow-raised outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5"
    >
      <span className="tint-icon size-12 shrink-0">
        <GraduationCap className="size-[22px] text-flame-ink" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold tracking-wide text-flame-ink uppercase">
          Today&apos;s lesson · Lesson {next.number} · {FOCUS_LABEL[next.focus]}
        </span>
        <span className="mt-0.5 block text-[17px] leading-snug font-medium">{next.title}</span>
        <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{next.objective}</span>
      </span>
      <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground sm:inline-flex" aria-hidden>
        Start <ArrowRight className="size-4" />
      </span>
    </Link>
  );
}

async function TomorrowTasks({ plan }: { plan: ReturnType<typeof buildPlan> }) {
  const { output } = await plan;
  if (output.tasks.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {output.tasks.map((task) => {
        const tr = trackOf(task.track);
        return (
          <li key={task.sort_order} className={cn("rounded-full px-3 py-1 text-xs font-medium", tr.soft, tr.text)}>
            {String(task.meta.label ?? task.title)}
          </li>
        );
      })}
    </ul>
  );
}
