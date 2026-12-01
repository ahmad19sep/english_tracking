import type { Metadata } from "next";
import Link from "next/link";
import { LineChart as LineIcon } from "lucide-react";
import { ChartFrame, Heatmap, IeltsChart, SimpleBars, SubScoreChart, TrendChart, WeeklyStackedBars } from "@/components/charts/charts";
import { WpmChart } from "@/components/charts/charts";
import { EmptyState, PageHeader, PageShell, Section } from "@/components/page-header";
import { StreakFlame } from "@/components/streak-flame";
import { addDays, dayNumber, formatLocalDate, monthStart, weekStart } from "@/lib/domain/dates";
import { compareSubScores, heatmap, rollingSeries, weeklyMinutesByTrack } from "@/lib/domain/progress";
import { levelProgress, SCALE, SCALE_NOTE } from "@/lib/domain/scale";
import { STAGES } from "@/lib/domain/stages";
import { requireLearner } from "@/lib/server/auth";
import { coachReportText } from "@/lib/server/coach";
import { loadProgress } from "@/lib/server/progress";
import { cn, formatScore } from "@/lib/utils";
import { CoachReportButton, MoveUpButton } from "./client-bits";

export const metadata: Metadata = { title: "Progress" };

const RANGES = { "30": 30, "90": 90, all: null } as const;
const TRACK_OF_CHECK: Record<string, { label: string; color: string; keys: string[] }> = {
  writing: { label: "Writing", color: "var(--writing)", keys: ["task", "coherence", "vocabulary", "grammar"] },
  speaking: { label: "Speaking", color: "var(--speaking)", keys: ["fluency", "vocabulary", "grammar"] },
  client: { label: "Client English", color: "var(--client)", keys: ["clarity", "tone", "vocabulary", "grammar"] },
};
const TRACK_TO_CHART: Record<string, string> = { mistakes: "grammar", review: "other" };

export default async function ProgressPage({ searchParams }: PageProps<"/progress">) {
  const sp = await searchParams;
  const rangeKey = (typeof sp.range === "string" && sp.range in RANGES ? sp.range : "90") as keyof typeof RANGES;
  const { supabase, userId, profile, today } = await requireLearner();
  const p = await loadProgress(supabase, userId, profile, today);
  const report = await coachReportText(supabase, userId, profile, today, p);
  const days = RANGES[rangeKey];
  const from = days ? addDays(today, -(days - 1)) : p.startDate;

  if (p.summaries.length === 0) {
    return (
      <PageShell>
        <PageHeader title="Progress" />
        <div className="mt-8">
          <EmptyState icon={LineIcon} title="No data yet" body="Finish today's tasks. Every score and minute you log shows up here." />
        </div>
      </PageShell>
    );
  }

  const ev = p.evidence;
  const weekly = weeklyMinutesByTrack(
    p.minutesRows.map((r) => ({ ...r, track: TRACK_TO_CHART[r.track] ?? r.track })),
    today,
    12,
  );
  const heat = heatmap(p.minutesByDate, addDays(weekStart(today), -7 * 15), today, profile.daily_minutes);

  // Vocabulary: items introduced per week, review accuracy.
  const learnedWeeks = Array.from({ length: 8 }, (_, i) => addDays(weekStart(today), -7 * (7 - i)));
  const learned = learnedWeeks.map((w) => ({
    name: formatLocalDate(w, "MMM d"),
    items: p.introduced.filter((c) => c.introduced_date >= w && c.introduced_date <= addDays(w, 6)).length,
  }));
  const vocabReviews30 = p.reviews.filter((r) => r.kind === "vocab" && r.local_date >= addDays(today, -29));
  const accuracy = vocabReviews30.length ? Math.round((vocabReviews30.filter((r) => r.correct).length / vocabReviews30.length) * 100) : null;

  // Mistakes: this month vs last month.
  const ms = monthStart(today);
  const lastMs = monthStart(addDays(ms, -1));
  const catCount = (fromD: string, toD: string) => {
    const m = new Map<string, number>();
    for (const e of p.mistakeEvents) if (e.local_date >= fromD && e.local_date < toD) m.set(e.category, (m.get(e.category) ?? 0) + 1);
    return m;
  };
  const thisMonth = catCount(ms, addDays(today, 1));
  const lastMonth = catCount(lastMs, ms);
  const topCats = [...new Set([...thisMonth.keys(), ...lastMonth.keys()])]
    .sort((a, b) => (thisMonth.get(b) ?? 0) - (thisMonth.get(a) ?? 0))
    .slice(0, 6)
    .map((c) => ({ name: c.replaceAll("_", " "), now: thisMonth.get(c) ?? 0, before: lastMonth.get(c) ?? 0 }));
  const fixed = p.mistakes.filter((m) => m.state === "fixed").length;

  const mocks = p.mocks.map((m) => ({
    date: m.local_date,
    listening: Number(m.listening_band),
    reading: Number(m.reading_band),
    writing: Number(m.writing_band),
    speaking: Number(m.speaking_band),
  }));
  const range = (k: keyof typeof RANGES, label: string) => (
    <Link
      key={k}
      href={`/progress?range=${k}`}
      scroll={false}
      aria-current={rangeKey === k ? "true" : undefined}
      className={cn("tap inline-flex items-center rounded-full border px-4 text-sm", rangeKey === k ? "border-primary bg-primary text-primary-foreground" : "bg-card")}
    >
      {label}
    </Link>
  );

  return (
    <PageShell wide>
      <PageHeader title="Progress" subtitle={`Day ${dayNumber(p.startDate, today)}. Every number comes from your saved tasks and scores.`} />

      {/* Level card */}
      <section className="mt-6 grid gap-4 rounded-3xl border bg-card p-5 md:grid-cols-[1fr_auto] md:p-6">
        <div>
          <p className="text-sm text-muted-foreground">Evidence level</p>
          <p className="mt-1 flex items-baseline gap-3">
            <span className="font-heading text-5xl font-medium">{ev?.level ?? "–"}</span>
            {ev && <span className="numeral text-2xl text-muted-foreground">{formatScore(ev.score)} · IELTS ≈ {ev.band}</span>}
          </p>
          <div className="mt-4" aria-label={`Position between B2 and C2: ${Math.round(levelProgress(ev?.score ?? null) * 100)}%`}>
            <div className="relative h-3 rounded-full bg-muted">
              <div className="absolute inset-y-0 left-0 rounded-full bg-flame" style={{ width: `${levelProgress(ev?.score ?? null) * 100}%` }} />
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
              {["B2", "B2+", "C1", "C1+", "C2"].map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Mean of your Writing and Speaking rolling scores. IELTS bands: {SCALE_NOTE.toLowerCase()}
            {!ev && " Finish a writing or speaking check to see it."}
          </p>
        </div>
        <div className="grid content-start gap-2 md:w-72">
          {(["writing", "speaking"] as const).map((t) => {
            const st = p.currentStage[t].stage;
            const mu = p.moveUp[t];
            return (
              <div key={t} className="rounded-2xl bg-muted/50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium capitalize">{t}</p>
                  <p className="text-sm">
                    Stage {st} · {STAGES[st].name}
                  </p>
                </div>
                {mu.eligible && st < 4 ? (
                  <div className="mt-2">
                    <MoveUpButton track={t} nextStage={st + 1} nextName={STAGES[(st + 1) as 2].name} />
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">{st === 4 ? "Top stage: hold 9.0." : mu.missing[0]}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Time range">
        {range("30", "30 days")}
        {range("90", "90 days")}
        {range("all", "All time")}
      </div>

      <Section title="Score trends" description="Each dot is a first check. The line is your rolling score (last 10).">
        <div className="grid gap-4 lg:grid-cols-3">
          {(["writing", "speaking", "client"] as const).map((t) => {
            const all = p.checks.filter((c) => c.track === t);
            const series = rollingSeries(all).filter((x) => x.date >= from);
            const st = p.currentStage[t === "client" ? "writing" : t];
            const changes = p.stageHistory
              .filter((s) => s.track === (t === "client" ? "writing" : t) && s.reason !== "start" && s.since_date >= from)
              .map((s) => ({ date: s.since_date, label: `S${s.stage}` }));
            return (
              <ChartFrame
                key={t}
                title={TRACK_OF_CHECK[t].label}
                description={p.rolling[t] != null ? `Rolling ${formatScore(p.rolling[t])} · ${all.length} checks` : undefined}
                empty={series.length === 0 ? "No checks in this range yet." : null}
                table={{ headers: ["Date", "Score", "Rolling"], rows: series.map((s) => [s.date, s.overall.toFixed(1), s.rolling.toFixed(2)]) }}
              >
                <TrendChart points={series} color={TRACK_OF_CHECK[t].color} stageChanges={changes} threshold={t === "client" ? null : STAGES[st.stage].moveUpAt} />
              </ChartFrame>
            );
          })}
        </div>
      </Section>

      <Section title="Sub-scores" description="Last 30 days against the 30 before. ● marks your weakest.">
        <div className="grid gap-4 md:grid-cols-2">
          {(["writing", "speaking"] as const).map((t) => {
            const c = compareSubScores(p.checks.filter((x) => x.track === t), TRACK_OF_CHECK[t].keys, today);
            return (
              <ChartFrame
                key={t}
                title={TRACK_OF_CHECK[t].label}
                description={c.weakest ? `Weakest: ${c.weakest}` : undefined}
                empty={c.rows.every((r) => r.current == null && r.previous == null) ? "Sub-scores appear after your first checks." : null}
                table={{ headers: ["Criterion", "Last 30 days", "30 before"], rows: c.rows.map((r) => [r.key, r.current?.toFixed(1) ?? "–", r.previous?.toFixed(1) ?? "–"]) }}
              >
                <SubScoreChart rows={c.rows} weakest={c.weakest} color={TRACK_OF_CHECK[t].color} />
              </ChartFrame>
            );
          })}
        </div>
      </Section>

      <Section title="Consistency">
        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <ChartFrame title="Minutes per day" description="Last 16 weeks. Missed days stay visible.">
            <Heatmap cells={heat} />
          </ChartFrame>
          <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Current streak</p>
              <StreakFlame days={p.streak.current} className="mt-1" />
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Longest streak</p>
              <p className="numeral mt-1 text-xl">{p.streak.longest} days</p>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Active days this month</p>
              <p className="numeral mt-1 text-xl">{p.activeThisMonth}</p>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Time">
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <ChartFrame
            title="Minutes per week by track"
            table={{ headers: ["Week", "Minutes"], rows: weekly.map((w) => [w.week as string, Object.entries(w).filter(([k]) => k !== "week").reduce((s, [, v]) => s + Number(v), 0)]) }}
          >
            <WeeklyStackedBars data={weekly} />
          </ChartFrame>
          <div className="rounded-2xl border bg-card p-5">
            <p className="font-medium">Journey</p>
            <p className="mt-2">
              <span className="numeral text-4xl">{p.hours}</span>
              <span className="text-muted-foreground"> of {profile.journey_hours_target} hours</span>
            </p>
            <div className="mt-3 h-3 rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-flame" style={{ width: `${Math.min(100, (p.hours / profile.journey_hours_target) * 100)}%` }} />
            </div>
            <dl className="mt-4 grid gap-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Pace (last 14 days)</dt>
                <dd className="font-medium tabular-nums">{p.hoursPerWeek} h/week</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Finish, at this pace</dt>
                <dd className="text-right font-medium">{p.finish ? (p.finish.weeks === 0 ? "Reached" : formatLocalDate(p.finish.date, "MMM yyyy")) : "Log time to see it"}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">A projection, not a promise. Cambridge estimates about 600 guided hours from B2 to C2.</p>
          </div>
        </div>
      </Section>

      <Section title="Vocabulary">
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <div className="grid grid-cols-2 gap-2">
            {(["new", "learning", "review", "mature"] as const).map((s) => (
              <div key={s} className="rounded-2xl border bg-card p-4">
                <p className="text-xs text-muted-foreground capitalize">{s}</p>
                <p className="numeral text-3xl">{p.vocabCounts[s] ?? 0}</p>
              </div>
            ))}
            <div className="col-span-2 rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Review accuracy (30 days)</p>
              <p className="numeral text-3xl">{accuracy == null ? "–" : `${accuracy}%`}</p>
            </div>
          </div>
          <ChartFrame title="Items learned per week" table={{ headers: ["Week", "Items"], rows: learned.map((l) => [l.name, l.items]) }}>
            <SimpleBars data={learned} dataKey="items" name="Items learned" color="var(--vocabulary)" />
          </ChartFrame>
        </div>
      </Section>

      <Section title="Mistakes" description={`${fixed} fixed so far.`}>
        <ChartFrame
          title="Top categories: this month vs last month"
          empty={topCats.length === 0 ? "No mistakes recorded yet." : null}
          table={{ headers: ["Category", "This month", "Last month"], rows: topCats.map((c) => [c.name, c.now, c.before]) }}
        >
          <SimpleBars data={topCats} dataKey="now" name="This month" color="var(--grammar)" horizontal compareKey="before" compareName="Last month" />
        </ChartFrame>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Speaking speed">
          <ChartFrame
            title="Words per minute"
            description="Relaxed native speech is about 140–170."
            empty={p.speech.length === 0 ? "Record a speaking task to see your speed." : null}
            table={{ headers: ["Date", "WPM"], rows: p.speech.map((s) => [s.date, s.wpm]) }}
          >
            <WpmChart data={p.speech.filter((s) => s.date >= from)} />
          </ChartFrame>
        </Section>
        <Section title="IELTS">
          <ChartFrame
            title="Band per section"
            empty={mocks.length === 0 ? "Log a mock in the IELTS mock log." : null}
            table={{ headers: ["Date", "L", "R", "W", "S"], rows: mocks.map((m) => [m.date, m.listening, m.reading, m.writing, m.speaking]) }}
          >
            <IeltsChart data={mocks} target={Number(profile.ielts_target)} />
          </ChartFrame>
        </Section>
      </div>

      <Section title="Coach report" description="A plain-text summary of these numbers. Paste it into ChatGPT or Claude to plan next week.">
        <div className="rounded-2xl border bg-card p-4">
          <CoachReportButton text={report} provider={profile.ai_provider as "chatgpt"} />
        </div>
      </Section>

      <details className="mt-8 rounded-2xl border bg-card p-4">
        <summary className="tap flex cursor-pointer items-center text-sm font-medium">The score scale</summary>
        <table className="mt-3 w-full text-sm">
          <caption className="mb-2 text-left text-xs text-muted-foreground">{SCALE_NOTE}</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th className="py-1 font-medium">Score</th>
              <th className="py-1 font-medium">Level</th>
              <th className="py-1 font-medium">Approximate IELTS band</th>
            </tr>
          </thead>
          <tbody>
            {SCALE.map((r, i) => (
              <tr key={r.level} className="border-t">
                <td className="py-1.5 tabular-nums">
                  {r.min.toFixed(1)}–{i === 0 ? "10" : (SCALE[i - 1].min - 0.1).toFixed(1)}
                </td>
                <td>{r.label}</td>
                <td>{r.ielts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </PageShell>
  );
}
