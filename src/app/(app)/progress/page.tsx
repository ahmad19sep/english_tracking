import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, ChevronDown, Flame, LineChart as LineIcon, Mountain, Ruler, Trophy } from "lucide-react";
import { ChartFrame, Heatmap, IeltsChart, SimpleBars, SubScoreChart, TrendChart, WeeklyStackedBars, WpmChart } from "@/components/charts/charts";
import { EmptyState, PageHeader, PageShell, Section } from "@/components/page-header";
import { addDays, dayNumber, formatLocalDate, monthStart, weekStart } from "@/lib/domain/dates";
import { compareSubScores, heatmap, rollingSeries, weeklyMinutesByTrack } from "@/lib/domain/progress";
import { SCALE, SCALE_NOTE } from "@/lib/domain/scale";
import { STAGES } from "@/lib/domain/stages";
import { requireLearner } from "@/lib/server/auth";
import { coachReportText } from "@/lib/server/coach";
import { loadProgress } from "@/lib/server/progress";
import { trackOf } from "@/lib/tracks";
import { cn, formatScore, plural } from "@/lib/utils";
import { Ascent } from "./ascent";
import { CoachCard, Delta, StatTile } from "./bits";
import { MoveUpButton } from "./client-bits";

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
      className={cn(
        "tap inline-flex items-center rounded-full border px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
        rangeKey === k ? "border-primary bg-primary text-primary-foreground" : "bg-card shadow-card hover:border-foreground/30",
      )}
    >
      {label}
    </Link>
  );

  // Consistency, counted from the first day of the journey.
  const sinceStart = heat.filter((c) => c.date >= p.startDate);
  const practiced = sinceStart.filter((c) => c.minutes > 0);
  const avgMinutes = practiced.length ? Math.round(practiced.reduce((s, c) => s + c.minutes, 0) / practiced.length) : null;
  const longestDay = practiced.reduce<(typeof practiced)[number] | null>((a, c) => (!a || c.minutes > a.minutes ? c : a), null);

  const deck = (["new", "learning", "review", "mature"] as const).map((s, i) => ({
    key: s,
    label: s[0].toUpperCase() + s.slice(1),
    count: p.vocabCounts[s] ?? 0,
    // What each state means in the scheduler (src/lib/domain/srs.ts).
    hint: ["not started yet", "first steps", "on a spaced schedule", "next review 3+ weeks away"][i],
    color: `color-mix(in oklch, var(--vocabulary) ${[30, 54, 78, 100][i]}%, transparent)`,
  }));
  const deckTotal = deck.reduce((s, d) => s + d.count, 0);
  const activeMistakes = p.mistakes.length - fixed;
  const journeyPct = Math.min(100, (p.hours / profile.journey_hours_target) * 100);

  return (
    <PageShell wide>
      {/* The one hero of this screen: where you stand on the climb. */}
      <header className="hero p-5 sm:p-7 lg:p-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-end lg:gap-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="eyebrow font-sans">Progress</h1>
              <span className="eyebrow" aria-hidden>
                ·
              </span>
              <p className="eyebrow">Day {dayNumber(p.startDate, today)}</p>
            </div>
            <p className="mt-6 text-[15px] font-medium text-hero-muted">Evidence level</p>
            <div className="mt-2 flex items-end gap-5">
              <p className="font-heading text-[5.5rem] leading-[0.82] font-medium tracking-tight sm:text-[6.5rem]">{ev?.level ?? "–"}</p>
              {ev && (
                <dl className="grid gap-2 border-l border-hero-foreground/15 pb-0.5 pl-5">
                  <div>
                    <dt className="eyebrow">Score</dt>
                    <dd className="numeral text-2xl leading-tight font-medium">
                      {formatScore(ev.score)}
                      <span className="font-sans text-sm font-normal text-hero-muted"> / 10</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="eyebrow">IELTS</dt>
                    <dd className="numeral text-2xl leading-tight font-medium">≈ {ev.band}</dd>
                  </div>
                </dl>
              )}
            </div>
            <p className="mt-5 max-w-md text-[13px] leading-relaxed text-hero-muted">
              Mean of your Writing and Speaking rolling scores. IELTS bands: {SCALE_NOTE.toLowerCase()}
              {!ev && " Finish a writing or speaking check to see it."}
            </p>
          </div>
          <Ascent score={ev?.score ?? null} />
        </div>

        <div className="mt-6 grid gap-3 border-t border-hero-foreground/10 pt-5 sm:grid-cols-2">
          {(["writing", "speaking"] as const).map((t) => {
            const st = p.currentStage[t].stage;
            const mu = p.moveUp[t];
            const tr = trackOf(t);
            const Icon = tr.icon;
            const canMove = mu.eligible && st < 4;
            const base = st > 1 ? (STAGES[(st - 1) as 1].moveUpAt ?? 5) : 5;
            const goal = mu.threshold ?? STAGES[st].holdAt ?? 9;
            const fill = mu.average == null ? 0 : Math.min(100, Math.max(0, ((mu.average - base) / (goal - base)) * 100));
            return (
              <div key={t} className="rounded-2xl bg-hero-foreground/[0.07] p-4 ring-1 ring-hero-foreground/10 ring-inset">
                <div className="flex items-center gap-3">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-on-color", tr.bg)} aria-hidden>
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] leading-tight font-semibold capitalize">{t}</p>
                    <p className="mt-0.5 text-[13px] text-hero-muted">
                      Stage {st} · {STAGES[st].name}
                    </p>
                  </div>
                  {canMove ? (
                    <MoveUpButton track={t} nextStage={st + 1} nextName={STAGES[(st + 1) as 2].name} />
                  ) : (
                    <div className="text-right">
                      <p className="numeral text-2xl leading-none font-medium">{formatScore(mu.average)}</p>
                      <p className="mt-1 text-[11px] text-hero-muted">last 10</p>
                    </div>
                  )}
                </div>
                <div className="meter mt-3.5 h-1.5" aria-hidden>
                  <div style={{ width: `${fill}%` }} />
                </div>
                <p className="mt-2.5 text-xs leading-snug text-hero-muted">
                  {canMove
                    ? `Your last 10 average is ${formatScore(mu.average)}. You meet the move-up rule.`
                    : st === 4
                      ? "Top stage: hold 9.0."
                      : mu.missing[0]}
                </p>
              </div>
            );
          })}
        </div>
      </header>

      <div className="stagger mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Streak" icon={Flame} accent hint={p.streak.current === 1 ? "active day in a row" : "active days in a row"}>
          {p.streak.current}
        </StatTile>
        <StatTile label="Best streak" icon={Trophy} hint={p.streak.longest === 1 ? "day, your longest run" : "days, your longest run"}>
          {p.streak.longest}
        </StatTile>
        <StatTile label="This month" icon={CalendarCheck} hint={p.activeThisMonth === 1 ? "active day" : "active days"}>
          {p.activeThisMonth}
        </StatTile>
        <StatTile label="Journey" icon={Mountain} hint={`of ${profile.journey_hours_target} hours`}>
          {p.hours}
          <span className="ml-1 font-sans text-base font-normal text-muted-foreground">h</span>
        </StatTile>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm text-muted-foreground">Trends and speaking speed show:</p>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Time range">
          {range("30", "30 days")}
          {range("90", "90 days")}
          {range("all", "All time")}
        </div>
      </div>

      <Section className="mt-5" title="Score trends" description="Each dot is a first check. The line is your rolling score (last 10).">
        <div className="grid gap-4 lg:grid-cols-3">
          {(["writing", "speaking", "client"] as const).map((t) => {
            const all = p.checks.filter((c) => c.track === t);
            const series = rollingSeries(all).filter((x) => x.date >= from);
            const st = p.currentStage[t === "client" ? "writing" : t];
            const changes = p.stageHistory
              .filter((s) => s.track === (t === "client" ? "writing" : t) && s.reason !== "start" && s.since_date >= from)
              .map((s) => ({ date: s.since_date, label: `S${s.stage}` }));
            const cur = p.rolling[t];
            const prev = p.rollingPrev[t];
            return (
              <ChartFrame
                key={t}
                title={TRACK_OF_CHECK[t].label}
                accent={TRACK_OF_CHECK[t].color}
                description={cur != null ? `Rolling ${formatScore(cur)} · ${all.length} checks` : undefined}
                aside={
                  cur != null && prev != null ? (
                    <>
                      <Delta value={cur - prev} />
                      <span className="mt-1 block text-[11px] text-muted-foreground">vs the 10 before</span>
                    </>
                  ) : undefined
                }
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
                accent={TRACK_OF_CHECK[t].color}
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
        <ChartFrame title="Minutes per day" description="Last 16 weeks. Missed days stay visible.">
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_14rem] md:items-center lg:gap-8">
            <Heatmap cells={heat} />
            <dl className="grid grid-cols-3 gap-3 border-t pt-4 md:grid-cols-1 md:gap-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
              <div className="flex flex-col justify-between">
                <dt className="text-xs leading-snug text-muted-foreground">Days with practice</dt>
                <dd className="numeral mt-1 text-2xl leading-none font-medium">
                  {practiced.length}
                  <span className="font-sans text-sm font-normal text-muted-foreground"> of {sinceStart.length}</span>
                </dd>
              </div>
              <div className="flex flex-col justify-between">
                <dt className="text-xs leading-snug text-muted-foreground">Average on those days</dt>
                <dd className="numeral mt-1 text-2xl leading-none font-medium">
                  {avgMinutes ?? "–"}
                  {avgMinutes != null && <span className="font-sans text-sm font-normal text-muted-foreground"> min</span>}
                </dd>
              </div>
              <div className="flex flex-col justify-between">
                <dt className="text-xs leading-snug text-muted-foreground">Longest day</dt>
                <dd className="numeral mt-1 text-2xl leading-none font-medium">
                  {longestDay?.minutes ?? "–"}
                  {longestDay && <span className="font-sans text-sm font-normal text-muted-foreground"> min</span>}
                </dd>
              </div>
            </dl>
          </div>
        </ChartFrame>
      </Section>

      <Section title="Time">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <ChartFrame
            title="Minutes per week by track"
            description="The last 12 weeks."
            table={{ headers: ["Week", "Minutes"], rows: weekly.map((w) => [w.week as string, Object.entries(w).filter(([k]) => k !== "week").reduce((s, [, v]) => s + Number(v), 0)]) }}
          >
            <WeeklyStackedBars data={weekly} />
          </ChartFrame>
          <div className="tint flex flex-col p-5" style={{ "--tint": "var(--flame)" } as React.CSSProperties}>
            <p className="flex items-center gap-2 text-sm font-medium text-flame-ink">
              <Mountain className="size-4" aria-hidden /> Journey
            </p>
            <p className="mt-4">
              <span className="numeral text-5xl leading-none font-medium">{p.hours}</span>
              <span className="text-muted-foreground"> of {profile.journey_hours_target} hours</span>
            </p>
            <div className="meter mt-4" aria-hidden>
              <div style={{ width: `${journeyPct}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{journeyPct < 10 ? journeyPct.toFixed(1) : Math.round(journeyPct)}% of the way</p>
            <dl className="mt-5 grid gap-3 border-t pt-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Pace (last 14 days)</dt>
                <dd className="font-medium tabular-nums">{p.hoursPerWeek} h/week</dd>
              </div>
              {p.finish && p.finish.weeks > 0 && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted-foreground">Hours left</dt>
                  <dd className="font-medium tabular-nums">{p.finish.remaining} h</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Finish, at this pace</dt>
                <dd className="text-right font-medium">{p.finish ? (p.finish.weeks === 0 ? "Reached" : formatLocalDate(p.finish.date, "MMM yyyy")) : "Log time to see it"}</dd>
              </div>
            </dl>
            <p className="mt-auto pt-4 text-xs leading-relaxed text-muted-foreground">A projection, not a promise. Cambridge estimates about 600 guided hours from B2 to C2.</p>
          </div>
        </div>
      </Section>

      <Section title="Vocabulary">
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="surface flex flex-col p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="flex items-center gap-2 text-[15px] leading-snug font-semibold tracking-tight">
                <span aria-hidden className="size-2.5 rounded-full bg-vocabulary" />
                Your deck
              </p>
              <p className="text-[13px] text-muted-foreground">{plural(deckTotal, "item")}</p>
            </div>
            <div className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              {deck
                .filter((d) => d.count > 0)
                .map((d) => (
                  <span key={d.key} className="min-w-1.5" style={{ flexGrow: d.count, flexBasis: 0, background: d.color }} />
                ))}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
              {deck.map((d) => (
                <div key={d.key}>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: d.color }} />
                    {d.label}
                  </dt>
                  <dd className="mt-1">
                    <p className="numeral text-[1.75rem] leading-none font-medium">{d.count}</p>
                    <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{d.hint}</p>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-auto pt-5">
              <div className="flex items-center justify-between gap-3 border-t pt-4">
                <p className="text-sm text-muted-foreground">Review accuracy (30 days)</p>
                <p className="numeral text-[1.75rem] leading-none font-medium">{accuracy == null ? "–" : `${accuracy}%`}</p>
              </div>
            </div>
          </div>
          <ChartFrame title="Items learned per week" accent="var(--vocabulary)" description="New words and phrases you started, last 8 weeks." table={{ headers: ["Week", "Items"], rows: learned.map((l) => [l.name, l.items]) }}>
            <SimpleBars data={learned} dataKey="items" name="Items learned" color="var(--vocabulary)" />
          </ChartFrame>
        </div>
      </Section>

      <Section
        title="Mistakes"
        description={`${fixed} fixed so far.`}
        action={
          <Link
            href="/mistakes"
            className="tap inline-flex shrink-0 items-center gap-1.5 rounded-lg text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Mistake Bank <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      >
        <ChartFrame
          title="Top categories"
          accent="var(--grammar)"
          description="This month against last month."
          aside={
            <dl className="flex gap-5 text-left">
              <div>
                <dt className="text-[11px] text-muted-foreground">Active</dt>
                <dd className="numeral text-2xl leading-none font-medium">{activeMistakes}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">Fixed</dt>
                <dd className="numeral text-2xl leading-none font-medium">{fixed}</dd>
              </div>
            </dl>
          }
          empty={topCats.length === 0 ? "No mistakes recorded yet." : null}
          table={{ headers: ["Category", "This month", "Last month"], rows: topCats.map((c) => [c.name, c.now, c.before]) }}
        >
          <SimpleBars data={topCats} dataKey="now" name="This month" color="var(--grammar)" horizontal compareKey="before" compareName="Last month" />
        </ChartFrame>
      </Section>

      <div className="grid gap-x-4 lg:grid-cols-2">
        <Section title="Speaking speed" className="flex flex-col">
          <ChartFrame
            title="Words per minute"
            accent="var(--speaking)"
            description="Relaxed native speech is about 140–170."
            className="flex-1"
            empty={p.speech.length === 0 ? "Record a speaking task to see your speed." : null}
            table={{ headers: ["Date", "WPM"], rows: p.speech.map((s) => [s.date, s.wpm]) }}
          >
            <WpmChart data={p.speech.filter((s) => s.date >= from)} />
          </ChartFrame>
        </Section>
        <Section title="IELTS" className="flex flex-col">
          <ChartFrame
            title="Band per section"
            description={`From your mock log. Target: band ${Number(profile.ielts_target).toFixed(1)}.`}
            className="flex-1"
            empty={mocks.length === 0 ? "Log a mock in the IELTS mock log." : null}
            table={{ headers: ["Date", "L", "R", "W", "S"], rows: mocks.map((m) => [m.date, m.listening, m.reading, m.writing, m.speaking]) }}
          >
            <IeltsChart data={mocks} target={Number(profile.ielts_target)} />
          </ChartFrame>
        </Section>
      </div>

      <CoachCard text={report} provider={profile.ai_provider as "chatgpt"} description="A plain-text summary of these numbers. Paste it into ChatGPT or Claude to plan next week." />

      <details className="surface group/scale mt-6 px-4 sm:px-5">
        <summary className="tap flex cursor-pointer list-none items-center gap-2.5 rounded-lg py-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <Ruler className="size-4 text-muted-foreground" aria-hidden />
          <span className="flex-1">The score scale</span>
          <ChevronDown className="size-4 text-muted-foreground transition-transform group-open/scale:rotate-180" aria-hidden />
        </summary>
        <table className="mb-4 w-full text-sm">
          <caption className="mb-2 text-left text-xs text-muted-foreground">{SCALE_NOTE}</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className="px-2 py-1.5 font-medium">
                Score
              </th>
              <th scope="col" className="px-2 py-1.5 font-medium">
                Level
              </th>
              <th scope="col" className="px-2 py-1.5 font-medium">
                Approximate IELTS band
              </th>
            </tr>
          </thead>
          <tbody>
            {SCALE.map((r, i) => {
              const mine = ev?.level === r.level;
              return (
                <tr key={r.level} className={cn("border-t", mine && "bg-flame/10 font-medium")}>
                  <td className="px-2 py-2 tabular-nums">
                    {r.min.toFixed(1)}–{i === 0 ? "10" : (SCALE[i - 1].min - 0.1).toFixed(1)}
                  </td>
                  <td className="px-2">
                    {r.label}
                    {mine && <span className="ml-2 rounded-full bg-flame px-2 py-0.5 text-[11px] font-semibold text-on-color">You</span>}
                  </td>
                  <td className="px-2">{r.ielts}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </PageShell>
  );
}
