import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react";
import { GRAMMAR, TIPS } from "@/content";
import { PageHeader, PageShell, Section } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { addDays, formatLocalDate, isLocalDate, weekIndex, weekStart, weekday } from "@/lib/domain/dates";
import { isActive, type DaySummary } from "@/lib/domain/streak";
import { bestPiece, nextWeekFocus, weakestSubScore, weeklyScores, type WeekCheck } from "@/lib/domain/weekly";
import { requireLearner } from "@/lib/server/auth";
import { coachReportText } from "@/lib/server/coach";
import { loadProgress } from "@/lib/server/progress";
import { trackOf } from "@/lib/tracks";
import { formatScore } from "@/lib/utils";
import { CoachReportButton } from "../progress/client-bits";
import { ReflectionForm } from "./reflection-form";

export const metadata: Metadata = { title: "Weekly review" };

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
    if (m && c.ex.length < 2) c.ex.push(m);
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

  return (
    <PageShell>
      <PageHeader
        eyebrow={`${formatLocalDate(ws, "MMM d")} – ${formatLocalDate(we, "MMM d, yyyy")}`}
        title="Weekly review"
        subtitle="Built from this week's rows. 10 minutes: read, reflect, plan."
        actions={
          <div className="flex gap-1">
            <Button asChild variant="outline" size="icon" className="tap rounded-xl">
              <Link href={`/weekly?week=${prevWs}`} aria-label="Previous week">
                <ChevronLeft />
              </Link>
            </Button>
            {ws < thisWeek && (
              <Button asChild variant="outline" size="icon" className="tap rounded-xl">
                <Link href={`/weekly?week=${addDays(ws, 7)}`} aria-label="Next week">
                  <ChevronRight />
                </Link>
              </Button>
            )}
          </div>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Active days</p>
          <p className="numeral text-3xl">
            {activeDays}
            <span className="text-lg text-muted-foreground">/{plannedDays || 6}</span>
          </p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Minutes</p>
          <p className="numeral text-3xl">{[...byTrack.values()].reduce((s, v) => s + v.done, 0)}</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Phrases added</p>
          <p className="numeral text-3xl">{vocabAdded}</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Review accuracy</p>
          <p className="numeral text-3xl">{accuracy == null ? "–" : `${accuracy}%`}</p>
        </div>
      </div>

      <Section title="Minutes per track" description="Done against planned.">
        <ul className="grid gap-2 rounded-2xl border bg-card p-4">
          {[...byTrack.entries()].map(([k, v]) => {
            const tr = trackOf(k);
            return (
              <li key={k} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-sm">
                <span>{tr.label}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className={`block h-full rounded-full ${tr.bg}`} style={{ width: `${Math.min(100, v.planned ? (v.done / v.planned) * 100 : 0)}%` }} />
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {v.done}/{v.planned}
                </span>
              </li>
            );
          })}
          {byTrack.size === 0 && <li className="text-sm text-muted-foreground">No plans this week.</li>}
        </ul>
      </Section>

      <Section title="Scores">
        <div className="grid gap-2 sm:grid-cols-3">
          {scores.map((s) => (
            <div key={s.track} className="rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">{trackOf(s.track).label}</p>
              <p className="numeral text-3xl">{formatScore(s.average)}</p>
              <p className="text-xs text-muted-foreground">
                {s.count} checks
                {s.change != null && ` · ${s.change >= 0 ? "+" : ""}${s.change.toFixed(1)} vs last week`}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div className="rounded-2xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">Best piece</p>
            {best ? (
              <Link href={`/task/${best.task_id}`} className="mt-1 block font-medium underline-offset-4 hover:underline">
                {best.title} · {formatScore(best.overall)}
              </Link>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">No checks this week.</p>
            )}
          </div>
          <div className="rounded-2xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">Weakest sub-score</p>
            <p className="mt-1 font-medium capitalize">{weakest ? `${weakest.key} · ${formatScore(weakest.mean)}` : "–"}</p>
          </div>
        </div>
      </Section>

      <Section title="Top mistakes">
        {topCats.length ? (
          <ul className="grid gap-2">
            {topCats.map(([c, v]) => (
              <li key={c} className="rounded-2xl border bg-card p-4 text-sm">
                <p className="font-medium capitalize">
                  {c.replaceAll("_", " ")} · {v.n}×
                </p>
                {v.ex.map((e, i) => (
                  <p key={i} className="mt-1 text-muted-foreground">
                    <span className="line-through">{e.wrong}</span> → <span className="text-foreground">{e.right}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">No mistakes recorded this week.</p>
        )}
      </Section>

      <Section title="Next week's focus" description="Chosen by rule from this week's numbers.">
        <div className="grid gap-2 rounded-2xl border bg-card p-4 text-sm">
          {focus.tip && (
            <p className="flex gap-2">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-flame-ink" aria-hidden />
              {focus.tip}
            </p>
          )}
          {focus.unitId && (
            <p>
              Grammar unit:{" "}
              <Link href={`/library/grammar/${focus.unitId}`} className="font-medium underline underline-offset-4">
                {focus.unitTitle}
              </Link>
            </p>
          )}
          {focus.nudge && <p>{focus.nudge}</p>}
          {!focus.tip && !focus.unitId && !focus.nudge && <p className="text-muted-foreground">Not enough data yet.</p>}
        </div>
      </Section>

      <Section title="Your reflection" description="Three sentences: what went well, what was hard, what you will change.">
        <ReflectionForm weekStart={ws} initial={saved?.reflection ?? ""} stats={stats} focus={focus} />
      </Section>

      <Section title="Coach report">
        <div className="rounded-2xl border bg-card p-4">
          <CoachReportButton text={report} provider={profile.ai_provider as "chatgpt"} />
        </div>
      </Section>
    </PageShell>
  );
}
