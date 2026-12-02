import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award, Check, ChevronLeft, ChevronRight, Crosshair, Lightbulb, Minus, Moon, Repeat2, SpellCheck } from "lucide-react";
import { GRAMMAR, TIPS } from "@/content";
import { PageShell, Section } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { addDays, formatLocalDate, isLocalDate, WEEKDAYS, weekIndex, weekStart, weekday } from "@/lib/domain/dates";
import { dayState, isActive, type DaySummary } from "@/lib/domain/streak";
import { bestPiece, nextWeekFocus, weakestSubScore, weeklyScores, type WeekCheck } from "@/lib/domain/weekly";
import { requireLearner } from "@/lib/server/auth";
import { coachReportText } from "@/lib/server/coach";
import { loadProgress } from "@/lib/server/progress";
import { trackOf } from "@/lib/tracks";
import { cn, formatScore, plural } from "@/lib/utils";
import { CoachCard, Delta } from "../progress/bits";
import { ReflectionForm } from "./reflection-form";

export const metadata: Metadata = { title: "Weekly review" };

const DAY_LABEL: Record<string, string> = {
  active: "active",
  rest: "rest day",
  missed: "missed",
  "today-open": "today, in progress",
  future: "not yet",
  "before-start": "before you started",
};

export default async function WeeklyPage({ searchParams }: PageProps<"/weekly">) {
  const sp = await searchParams;
  const { supabase, userId, profile, today } = await requireLearner();
  // Default: this week from Saturday on, or when today is the rest day; otherwise last week.
  const thisWeek = weekStart(today);
  const defaultWeek = weekday(today) === 6 || weekday(today) === 0 || weekday(today) === profile.rest_weekday ? thisWeek : addDays(thisWeek, -7);
  const ws = typeof sp.week === "string" && isLocalDate(sp.week) ? weekStart(sp.week) : defaultWeek;
  const we = addDays(ws, 6);
  const prevWs = addDays(ws, -7);

  const [{ data: tasks }, { data: checks }, { data: events }, { data: saved }, p] = await Promise.all([
    supabase.from("tasks").select("track, status, est_minutes, minutes_spent, local_date, is_bonus").eq("user_id", userId).gte("local_date", ws).lte("local_date", we),
    supabase
      .from("checks")
      .select("track, overall, criteria, task_id, local_date, tasks(title)")
      .eq("user_id", userId)
      .eq("is_first", true)
      .gte("local_date", prevWs)
      .lte("local_date", we),
    supabase.from("mistake_events").select("category, mistakes(wrong, right)").eq("user_id", userId).gte("local_date", ws).lte("local_date", we),
    supabase.from("weekly_reviews").select("reflection").eq("user_id", userId).eq("week_start", ws).maybeSingle(),
    loadProgress(supabase, userId, profile, today),
  ]);

  const toWeekCheck = (c: NonNullable<typeof checks>[number]): WeekCheck => ({
    track: c.track,
    overall: Number(c.overall),
    criteria: (c.criteria ?? {}) as Record<string, number>,
    task_id: c.task_id,
    title: (c.tasks as unknown as { title: string } | null)?.title ?? "Task",
  });
  const weekChecks = (checks ?? []).filter((c) => c.local_date >= ws).map(toWeekCheck);
  const prevChecks = (checks ?? []).filter((c) => c.local_date < ws).map(toWeekCheck);

  const days = (p.summaries as DaySummary[]).filter((d) => d.local_date >= ws && d.local_date <= we);
  const plannedDays = days.filter((d) => !d.is_rest_day).length;
  const activeDays = days.filter((d) => isActive(d)).length;

  const byTrack = new Map<string, { planned: number; done: number; skipped: number }>();
  for (const t of tasks ?? []) {
    if (t.is_bonus) continue;
    const r = byTrack.get(t.track) ?? { planned: 0, done: 0, skipped: 0 };
    r.planned += t.est_minutes;
    r.done += t.minutes_spent;
    if (t.status !== "done" && t.local_date < today) r.skipped++;
    byTrack.set(t.track, r);
  }
  const skipped = Object.fromEntries([...byTrack.entries()].map(([k, v]) => [trackOf(k).label.toLowerCase(), v.skipped]));

  const cats = new Map<string, { n: number; ex: Array<{ wrong: string; right: string }> }>();
  for (const e of events ?? []) {
    const c = cats.get(e.category) ?? { n: 0, ex: [] };
    c.n++;
    const m = e.mistakes as unknown as { wrong: string; right: string } | null;
    if (m && c.ex.length < 2 && !c.ex.some((x) => x.wrong === m.wrong && x.right === m.right)) c.ex.push(m);
    cats.set(e.category, c);
  }
  const topCats = [...cats.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 3);

  const vocabAdded = p.introduced.filter((c) => c.introduced_date >= ws && c.introduced_date <= we).length;
  const weekReviews = p.reviews.filter((r) => r.kind === "vocab" && r.local_date >= ws && r.local_date <= we);
  const accuracy = weekReviews.length ? Math.round((weekReviews.filter((r) => r.correct).length / weekReviews.length) * 100) : null;

  const scores = weeklyScores(weekChecks, prevChecks);
  const best = bestPiece(weekChecks);
  const weakest = weakestSubScore(weekChecks);
  const focus = nextWeekFocus({ weakest, topCategory: topCats[0]?.[0] ?? null, skipped, tips: TIPS, units: GRAMMAR, weekIndex: weekIndex(p.startDate, ws) });
  const report = await coachReportText(supabase, userId, profile, today, p);

  const stats = {
    activeDays,
    plannedDays,
    minutes: Object.fromEntries([...byTrack.entries()].map(([k, v]) => [k, { done: v.done, planned: v.planned }])),
    scores,
    best: best ? { task_id: best.task_id, title: best.title, overall: best.overall } : null,
    weakest,
    topCategories: topCats.map(([c, v]) => ({ category: c, count: v.n })),
    vocabAdded,
    reviewAccuracy: accuracy,
  };

  // The seven days of this week, for the strip at the top.
  const byDate = new Map((p.summaries as DaySummary[]).map((d) => [d.local_date, d]));
  const stateOpts = { today, startDate: p.startDate, restWeekday: profile.rest_weekday };
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(ws, i);
    return { date: d, state: dayState(d, byDate, stateOpts), minutes: byDate.get(d)?.minutes_done ?? 0 };
  });
  const totalMinutes = [...byTrack.values()].reduce((s, v) => s + v.done, 0);
  const totalPlanned = [...byTrack.values()].reduce((s, v) => s + v.planned, 0);
  const weekNumber = weekIndex(p.startDate, ws) + 1;
  const hasFocus = !!(focus.tip || focus.unitId || focus.nudge);

  return (
    <PageShell>
      <header>
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">
            {formatLocalDate(ws, "MMM d")} – {formatLocalDate(we, "MMM d, yyyy")}
          </p>
          <div className="flex shrink-0 gap-1.5">
            <Button asChild variant="outline" size="icon" className="tap size-11 rounded-xl bg-card shadow-card">
              <Link href={`/weekly?week=${prevWs}`} aria-label="Previous week">
                <ChevronLeft />
              </Link>
            </Button>
            {ws < thisWeek && (
              <Button asChild variant="outline" size="icon" className="tap size-11 rounded-xl bg-card shadow-card">
                <Link href={`/weekly?week=${addDays(ws, 7)}`} aria-label="Next week">
                  <ChevronRight />
                </Link>
              </Button>
            )}
          </div>
        </div>
        <h1 className="mt-1 text-[2rem] leading-[1.1] font-medium tracking-tight text-balance md:text-[2.6rem]">Weekly review</h1>
        <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {weekNumber > 0 && `Week ${weekNumber}. `}Built from this week&apos;s rows. 10 minutes: read, reflect, plan.
        </p>
      </header>

      {/* The week at a glance: seven days, then the four numbers. */}
      <section className="surface-raised rise mt-6 p-4 sm:p-6" aria-label="The week at a glance">
        <ol className="grid grid-cols-7 gap-1 sm:gap-2">
          {weekDays.map((d) => {
            const name = WEEKDAYS[weekday(d.date)];
            const st = d.state;
            return (
              <li key={d.date} className="grid justify-items-center gap-1.5" aria-label={`${name}: ${DAY_LABEL[st]}${d.minutes ? `, ${d.minutes} minutes` : ""}`}>
                <span className={cn("text-[11px] font-medium", d.date === today ? "text-foreground" : "text-muted-foreground")} aria-hidden>
                  {name.slice(0, 3)}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "grid size-9 place-items-center rounded-full text-muted-foreground sm:size-11",
                    st === "active" && "bg-flame text-on-color",
                    st === "today-open" && "ring-2 ring-flame ring-offset-2 ring-offset-card",
                    st === "rest" && "border border-dashed border-muted-foreground/50",
                    st === "missed" && "bg-muted",
                    (st === "future" || st === "before-start") && "bg-muted/50",
                  )}
                >
                  {st === "active" && <Check className="size-4 sm:size-5" strokeWidth={3} />}
                  {st === "rest" && <Moon className="size-4" />}
                  {st === "missed" && <Minus className="size-4" />}
                  {st === "today-open" && <span className="size-2 rounded-full bg-flame" />}
                </span>
                <span className="text-[11px] leading-none text-muted-foreground tabular-nums" aria-hidden>
                  {d.minutes > 0 ? `${d.minutes}m` : st === "rest" ? "rest" : "–"}
                </span>
              </li>
            );
          })}
        </ol>
        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 border-t pt-5 sm:grid-cols-4">
          <div>
            <dt className="eyebrow">Active days</dt>
            <dd className="numeral mt-1.5 text-[2rem] leading-none font-medium">
              {activeDays}
              <span className="text-lg text-muted-foreground">/{plannedDays || 6}</span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Minutes</dt>
            <dd className="numeral mt-1.5 text-[2rem] leading-none font-medium">
              {totalMinutes}
              {totalPlanned > 0 && <span className="text-lg text-muted-foreground">/{totalPlanned}</span>}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Phrases added</dt>
            <dd className="numeral mt-1.5 text-[2rem] leading-none font-medium">{vocabAdded}</dd>
          </div>
          <div>
            <dt className="eyebrow">Review accuracy</dt>
            <dd className="numeral mt-1.5 text-[2rem] leading-none font-medium">{accuracy == null ? "–" : `${accuracy}%`}</dd>
          </div>
        </dl>
      </section>

      <Section title="Minutes per track" description="Done against planned.">
        <ul className="surface grid gap-1 p-3 sm:p-4">
          {[...byTrack.entries()].map(([k, v]) => {
            const tr = trackOf(k);
            const Icon = tr.icon;
            const pct = Math.min(100, v.planned ? (v.done / v.planned) * 100 : 0);
            return (
              <li key={k} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", tr.soft)} aria-hidden>
                  <Icon className={cn("size-4", tr.text)} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{tr.label}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      <span className="font-medium text-foreground">{v.done}</span>/{v.planned} min
                    </span>
                  </div>
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <span className={cn("block h-full rounded-full", tr.bg)} style={{ width: `${pct}%` }} />
                  </span>
                </div>
              </li>
            );
          })}
          {byTrack.size === 0 && <li className="px-1 py-2 text-sm text-muted-foreground">No plans this week.</li>}
        </ul>
      </Section>

      <Section title="Scores" description="The average of this week's first checks.">
        <div className="grid gap-3 sm:grid-cols-3">
          {scores.map((s) => {
            const tr = trackOf(s.track);
            const Icon = tr.icon;
            return (
              <div key={s.track} className="tint p-4" style={{ "--tint": tr.cssVar } as React.CSSProperties}>
                <p className={cn("flex items-center gap-1.5 text-[13px] font-medium", tr.text)}>
                  <Icon className="size-4" aria-hidden /> {tr.label}
                </p>
                <div className="mt-3 flex items-end justify-between gap-2 sm:block">
                  <p className="numeral text-[2.5rem] leading-none font-medium">{formatScore(s.average)}</p>
                  <div className="text-right sm:mt-3 sm:text-left">
                    {s.change != null && <Delta value={s.change} suffix="vs last week" />}
                    <p className="mt-1.5 text-xs text-muted-foreground">{s.count === 0 ? "No checks this week" : plural(s.count, "check")}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {best ? (
            <Link href={`/task/${best.task_id}`} className="surface lift flex items-center gap-3.5 p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className="tint-icon size-11 shrink-0" aria-hidden>
                <Award className="size-5 text-flame-ink" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="eyebrow block">Best piece</span>
                <span className="mt-0.5 block leading-snug font-medium">{best.title}</span>
              </span>
              <span className="numeral text-2xl leading-none font-medium">{formatScore(best.overall)}</span>
            </Link>
          ) : (
            <div className="surface flex items-center gap-3.5 p-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground" aria-hidden>
                <Award className="size-5" />
              </span>
              <div>
                <p className="eyebrow">Best piece</p>
                <p className="mt-0.5 text-sm text-muted-foreground">No checks this week.</p>
              </div>
            </div>
          )}
          <div className="surface flex items-center gap-3.5 p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground" aria-hidden>
              <Crosshair className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Weakest sub-score</p>
              <p className="mt-0.5 leading-snug font-medium capitalize">{weakest ? weakest.key : "–"}</p>
            </div>
            {weakest && <p className="numeral text-2xl leading-none font-medium">{formatScore(weakest.mean)}</p>}
          </div>
        </div>
      </Section>

      <Section title="Top mistakes" description={topCats.length ? "The categories you met most this week." : undefined}>
        {topCats.length ? (
          <ul className="grid gap-3">
            {topCats.map(([c, v]) => (
              <li key={c} className="surface flex gap-4 p-4">
                <div className="w-12 shrink-0 text-center">
                  <p className="numeral text-[2rem] leading-none font-medium">{v.n}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{v.n === 1 ? "time" : "times"}</p>
                </div>
                <div className="min-w-0 flex-1 border-l pl-4">
                  <p className="font-medium capitalize">{c.replaceAll("_", " ")}</p>
                  {v.ex.map((e, i) => (
                    <p key={i} className="mt-1.5 text-sm leading-snug text-muted-foreground">
                      <span className="line-through decoration-destructive/60">{e.wrong}</span> <span aria-hidden>→</span> <span className="font-medium text-foreground">{e.right}</span>
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed bg-card/60 p-5 text-sm text-muted-foreground">No mistakes recorded this week.</p>
        )}
      </Section>

      {/* The one thing to take into next week. */}
      <section className="tint mt-8 p-5 sm:p-6" style={{ "--tint": "var(--flame)" } as React.CSSProperties} aria-labelledby="focus-title">
        <div className="flex items-start gap-4">
          <span className="tint-icon size-12 shrink-0" aria-hidden>
            <Lightbulb className="size-5 text-flame-ink" />
          </span>
          <div className="min-w-0">
            <h2 id="focus-title" className="text-[1.35rem] leading-tight font-medium tracking-tight">
              Next week&apos;s focus
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Chosen by rule from this week&apos;s numbers.</p>
          </div>
        </div>
        {focus.tip && <p className="mt-5 font-heading text-[1.2rem] leading-snug text-pretty">{focus.tip}</p>}
        {(focus.unitId || focus.nudge) && (
          <div className="mt-5 grid gap-3">
            {focus.unitId && (
              <Link
                href={`/library/grammar/${focus.unitId}`}
                className="lift flex items-center gap-3 rounded-xl border bg-card px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <SpellCheck className="size-5 shrink-0 text-grammar-ink" aria-hidden />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block text-xs text-muted-foreground">Grammar unit</span>
                  <span className="block font-medium">{focus.unitTitle}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            )}
            {focus.nudge && (
              <p className="flex items-start gap-3 text-sm leading-relaxed">
                <Repeat2 className="mt-0.5 size-5 shrink-0 text-flame-ink" aria-hidden />
                {focus.nudge}
              </p>
            )}
          </div>
        )}
        {!hasFocus && <p className="mt-4 text-sm text-muted-foreground">Not enough data yet.</p>}
      </section>

      <Section title="Your reflection" description="Three sentences: what went well, what was hard, what you will change.">
        <ReflectionForm weekStart={ws} initial={saved?.reflection ?? ""} stats={stats} focus={focus} />
      </Section>

      <CoachCard text={report} provider={profile.ai_provider as "chatgpt"} description="The same numbers as plain text. Paste it into ChatGPT or Claude and plan the week together." />
    </PageShell>
  );
}
