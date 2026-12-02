import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BatteryMedium,
  BookMarked,
  BookOpen,
  Check,
  ChevronRight,
  ClipboardCheck,
  ClipboardPaste,
  Clock,
  Copy,
  Database,
  Focus,
  Footprints,
  Headphones,
  Languages,
  Library,
  LineChart,
  type LucideIcon,
  MessageSquareText,
  Mic,
  Minus,
  Moon,
  PenLine,
  ShieldCheck,
  Signal,
  SpellCheck,
  Sun,
  UserRound,
  Wifi,
} from "lucide-react";
import { getVocab, GRAMMAR, LISTENING, PHRASES, READING, SENTENCES, SPEAKING, VOCAB, WRITING } from "@/content";
import { Wordmark } from "@/components/brand";
import { ProgressRing } from "@/components/progress-ring";
import { StreakFlame } from "@/components/streak-flame";
import { Button } from "@/components/ui/button";
import { APP_NAME, APP_TAGLINE } from "@/config/app";
import { MIN_CHECKS_IN_STAGE, MIN_DAYS_IN_STAGE, STAGES } from "@/lib/domain/stages";
import { trackOf } from "@/lib/tracks";
import { cn } from "@/lib/utils";
import { ExpiredLinkNotice } from "./_landing/expired-link-notice";

const tint = (v: string) => ({ "--tint": v }) as React.CSSProperties;
const num = (n: number) => n.toLocaleString("en-US");

/* ------------------------------------------------------------------ */
/* Product preview: a mini Today screen, built from the app's own markup. */
/* The numbers are one sample day, not statistics.                      */
/* ------------------------------------------------------------------ */

const PREVIEW_WEEK = ["active", "active", "active", "today", "future", "future", "future"] as const;
const WEEK_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

const PREVIEW_TASKS = [
  { track: "writing", label: "Opinion paragraph", title: "Car-free city centers", minutes: 25, focus: true, state: "done", score: "6.5" },
  { track: "speaking", label: "Long turn (Part 2)", title: "Good advice you received", minutes: 15, focus: true, state: "next", score: null },
  { track: "vocabulary", label: "Review + new phrases", title: "Vocabulary review and new phrases", minutes: 10, focus: false, state: "todo", score: null },
] as const;

const PREVIEW_TABS = [
  { label: "Today", icon: Sun, active: true },
  { label: "Progress", icon: LineChart, active: false },
  { label: "Deck", icon: BookMarked, active: false },
  { label: "Library", icon: Library, active: false },
  { label: "Me", icon: UserRound, active: false },
];

function PhonePreview() {
  return (
    <div className="relative mx-auto w-[calc(350px*var(--s)+20px)] select-none [--s:0.8] sm:[--s:0.86] lg:[--s:0.9]">
      {/* Body of the phone */}
      <div className="rounded-[2.9rem] bg-[oklch(0.2_0.03_268)] p-[10px] shadow-float ring-1 ring-black/10 dark:bg-[oklch(0.33_0.03_268)] dark:ring-white/10">
        <div className="relative overflow-hidden rounded-[2.3rem] bg-background" style={{ height: "calc(784px * var(--s))" }}>
          <div className="h-[784px] w-[350px] origin-top-left" style={{ transform: "scale(var(--s))" }}>
            {/* Status bar */}
            <div className="relative flex h-11 items-end justify-between px-7 pb-2 text-[13px] font-semibold tabular-nums">
              <span>9:41</span>
              <span className="absolute top-2.5 left-1/2 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-[oklch(0.2_0.03_268)] dark:bg-black" />
              <span className="flex items-center gap-1.5">
                <Signal className="size-3.5" />
                <Wifi className="size-3.5" />
                <BatteryMedium className="size-[18px]" />
              </span>
            </div>

            <div className="px-3.5 pt-1">
              {/* The ink hero */}
              <div className="hero p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="eyebrow">Thursday, May 14</p>
                    <p className="mt-2 font-heading text-5xl leading-none font-medium tracking-tight">
                      Day <span className="numeral">37</span>
                    </p>
                    <p className="mt-3 text-[15px] leading-snug text-hero-foreground/90">
                      Good morning, Lina. <span className="font-medium whitespace-nowrap text-hero-foreground">3 tasks left.</span>
                    </p>
                  </div>
                  <ProgressRing value={60} max={90} size={92} stroke={9} trackClassName="stroke-hero-foreground/15" label="60 of 90 minutes done" className="shrink-0">
                    <span>
                      <span className="numeral block text-2xl leading-none font-medium">60</span>
                      <span className="text-[10px] text-hero-muted">of 90 min</span>
                    </span>
                  </ProgressRing>
                </div>
                <div className="mt-5 flex flex-wrap items-end justify-between gap-x-5 gap-y-4">
                  <div className="flex gap-1.5">
                    {PREVIEW_WEEK.map((st, i) => (
                      <span key={i} className="grid justify-items-center gap-1.5">
                        <span className={cn("text-[11px] font-medium", st === "today" ? "text-hero-foreground" : "text-hero-muted")}>{WEEK_LETTERS[i]}</span>
                        <span
                          className={cn(
                            "grid size-8 place-items-center rounded-full",
                            (st === "active" || st === "today") && "bg-flame text-on-color",
                            st === "today" && "ring-2 ring-flame/50 ring-offset-2 ring-offset-hero",
                            st === "future" && "bg-hero-foreground/[0.06]",
                          )}
                        >
                          {st !== "future" && <Check className="size-4" strokeWidth={3} />}
                        </span>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-6">
                    <div>
                      <p className="eyebrow">Streak</p>
                      <div className="mt-1">
                        <StreakFlame days={12} />
                      </div>
                    </div>
                    <div>
                      <p className="eyebrow">Tasks</p>
                      <p className="numeral mt-1 text-xl font-medium">
                        3<span className="text-hero-muted">/6</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* The plan */}
              <div className="mt-5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-heading text-[1.3rem] leading-tight font-medium tracking-tight">Your plan</p>
                  <p className="text-sm text-muted-foreground">About 30 minutes left.</p>
                </div>
                <span className="flex h-10 items-center gap-2 rounded-full border bg-card pr-1.5 pl-3.5 text-sm font-medium shadow-card">
                  <Footprints className="size-4" />
                  On the go
                  <span className="flex h-5 w-9 items-center rounded-full bg-input px-0.5">
                    <span className="size-4 rounded-full bg-card shadow-card" />
                  </span>
                </span>
              </div>

              <div className="mt-3 grid gap-3">
                {PREVIEW_TASKS.map((t) => {
                  const tr = trackOf(t.track);
                  const Icon = tr.icon;
                  const done = t.state === "done";
                  const next = t.state === "next";
                  return (
                    <div
                      key={t.title}
                      style={tint(tr.cssVar)}
                      className={cn("relative flex items-stretch overflow-hidden", next ? "tint shadow-raised" : "surface", done && "bg-card/60 shadow-none")}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5 p-3.5">
                        <span className={cn("tint-icon size-12 shrink-0", done && "opacity-50")}>
                          <Icon className={cn("size-[22px]", tr.text)} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold tracking-wide uppercase", tr.text)}>
                            {next && (
                              <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] tracking-wider whitespace-nowrap text-primary-foreground">Up next</span>
                            )}
                            <span className="truncate">{t.label}</span>
                          </span>
                          <span className={cn("mt-0.5 line-clamp-2 block text-[17px] leading-snug font-medium", done && "text-muted-foreground line-through decoration-1")}>
                            {t.title}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="size-3" />
                              {t.minutes} min
                            </span>
                            <span className="inline-flex items-center gap-1">
                              {t.focus ? <Focus className="size-3" /> : <Footprints className="size-3" />}
                              {t.focus ? "Focus" : "Anywhere"}
                            </span>
                          </span>
                        </span>
                        {t.score ? (
                          <span className="numeral shrink-0 rounded-xl bg-primary px-3 py-1.5 text-lg font-medium text-primary-foreground">{t.score}</span>
                        ) : (
                          t.focus && <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                        )}
                      </div>
                      {!t.focus && (
                        <span className="grid w-16 shrink-0 place-items-center border-l">
                          <span className="size-8 rounded-full border-2 border-foreground/25" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Floating tab bar */}
            <div className="absolute inset-x-3 bottom-3 grid grid-cols-5 rounded-[1.75rem] border bg-card/90 p-1.5 shadow-float backdrop-blur-xl">
              {PREVIEW_TABS.map(({ label, icon: Icon, active }) => (
                <span
                  key={label}
                  className={cn(
                    "flex h-14 flex-col items-center justify-center gap-0.5 rounded-[1.25rem] text-[11px] font-medium",
                    active ? "bg-primary text-primary-foreground shadow-raised" : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-[19px]" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section data                                                         */
/* ------------------------------------------------------------------ */

const PLAN_ROWS = [
  { track: "writing", minutes: 25 },
  { track: "speaking", minutes: 15 },
  { track: "vocabulary", minutes: 10 },
  { track: "listening", minutes: 20 },
  { track: "reading", minutes: 15 },
] as const;

const HONEST_WEEK = ["active", "active", "missed", "active", "active", "active", "rest"] as const;

function SectionHead({ eyebrow, title, body, className }: { eyebrow: string; title: React.ReactNode; body: string; className?: string }) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-2 text-[2rem] leading-[1.1] font-medium tracking-tight text-balance md:text-[2.75rem]">{title}</h2>
      <p className="mt-3 text-[17px] leading-relaxed text-pretty text-muted-foreground">{body}</p>
    </div>
  );
}

function StepCard({ n, title, body, children }: { n: number; title: string; body: string; children: React.ReactNode }) {
  return (
    <li className="surface flex flex-col p-5 sm:p-6">
      <span className="numeral grid size-10 place-items-center rounded-full bg-primary text-lg font-medium text-primary-foreground" aria-hidden>
        {n}
      </span>
      <h3 className="mt-4 text-[1.4rem] leading-tight font-medium tracking-tight text-balance">
        <span className="sr-only">Step {n}: </span>
        {title}
      </h3>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
      <div className="mt-auto pt-6" aria-hidden>
        {children}
      </div>
    </li>
  );
}

function StatTile({
  value,
  label,
  note,
  samples,
  icon: Icon,
  hue,
  ink,
  className,
}: {
  value: number;
  label: string;
  /** One plain line on what each item is. */
  note: string;
  /** Real titles from the content, shown beside the number on wide tiles. */
  samples?: string[];
  icon: LucideIcon;
  hue: string;
  ink: string;
  className?: string;
}) {
  return (
    <li className={cn("surface flex gap-6 p-4 sm:p-5", className)} style={tint(hue)}>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="tint-icon size-10">
          <Icon className={cn("size-5", ink)} aria-hidden />
        </span>
        {/* Phones: numbers line up under the icons. Wide screens: the text sits on the bottom edge of the taller tiles. */}
        <p className="numeral mt-5 text-[2.5rem] leading-none font-medium tracking-tight lg:mt-auto lg:pt-5 lg:text-5xl">{num(value)}</p>
        <p className="mt-1.5 text-[15px] leading-snug font-medium">{label}</p>
        <p className="mt-1 text-[13px] leading-snug text-muted-foreground lg:min-h-[2lh]">{note}</p>
      </div>
      {samples && samples.length > 0 && (
        <div className="hidden w-1/2 shrink-0 flex-col justify-center gap-2 lg:flex" aria-hidden>
          <p className="eyebrow">For example</p>
          {samples.map((t) => (
            <p key={t} className="flex items-center gap-2.5 rounded-xl border bg-background/60 px-3 py-2 text-[13px] leading-snug xl:text-sm">
              <span className="size-1.5 shrink-0 rounded-full" style={{ background: hue }} />
              <span className="truncate">{t}</span>
            </p>
          ))}
        </div>
      )}
    </li>
  );
}

/** Up to three real titles from a content list: the preferred ones when they exist, otherwise the first three. */
function sampleTitles(items: ReadonlyArray<{ title: string }>, preferred: string[]) {
  const found = preferred.filter((t) => items.some((i) => i.title === t));
  return (found.length === 3 ? found : items.slice(0, 3).map((i) => i.title)).slice(0, 3);
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

export default function Home() {
  const featured = getVocab("v-a-001") ?? VOCAB[0];
  const stage = STAGES[1];
  const moveUpAt = stage.moveUpAt ?? 6.5;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 md:px-8">
          <Link href="/" className="tap inline-flex items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Wordmark />
          </Link>
          <nav aria-label="On this page" className="hidden items-center gap-1 text-sm font-medium text-muted-foreground md:flex">
            {[
              ["#how", "How a day works"],
              ["#inside", "What is inside"],
              ["#honest", "Honest progress"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="tap inline-flex items-center rounded-xl px-3 outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-1.5">
            <Button asChild variant="ghost" className="tap rounded-xl px-3 text-sm sm:px-3.5">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild className="tap rounded-xl px-3.5 text-sm sm:px-4">
              <Link href="/signup">Start free</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Supabase sends people here when an email link is too old. */}
        <ExpiredLinkNotice />

        {/* ---------------- Hero ---------------- */}
        <section className="overflow-x-clip">
          <div className="mx-auto grid max-w-6xl items-center gap-x-10 gap-y-12 px-5 pt-10 pb-16 md:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16 lg:pb-24">
            <div className="stagger min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-semibold tracking-wide shadow-card">
                <span className="size-1.5 rounded-full bg-flame" aria-hidden />
                B2 to C2 · IELTS 8–9
              </p>
              <h1 className="mt-6 text-[2.85rem] leading-[1.03] font-medium tracking-tight sm:text-6xl lg:text-[3.25rem] xl:text-[3.75rem]">
                <span className="block">Ninety minutes a&nbsp;day.</span>
                <span className="block">
                  <em className="text-flame-ink">Real</em> progress.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl">
                {APP_NAME} sets your English work for the day. You do it, an AI you already use checks it, and every score is saved.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="tap h-14 rounded-2xl px-7 text-base shadow-raised">
                  <Link href="/signup">
                    Start free <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="tap h-14 rounded-2xl bg-card px-7 text-base shadow-card dark:bg-card">
                  <Link href="/login">I have an account</Link>
                </Button>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {["Setup takes 2 minutes", "No AI inside the app", "Export or delete your data any time"].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-success" strokeWidth={2.5} aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            {/* Product preview */}
            <div className="relative min-w-0">
              <div
                aria-hidden
                className="absolute top-1/2 left-1/2 -z-10 size-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  backgroundImage:
                    "radial-gradient(closest-side, color-mix(in oklch, var(--flame) 20%, transparent), transparent 72%), repeating-radial-gradient(circle at 50% 50%, transparent 0 30px, color-mix(in oklch, var(--foreground) 6%, transparent) 30px 31px)",
                  maskImage: "radial-gradient(closest-side, black 35%, transparent 100%)",
                }}
              />
              <div
                role="img"
                aria-label={`A sample Today screen in ${APP_NAME}: Day 37, 60 of 90 minutes done, a 12-day streak, and the tasks for the day.`}
                className="rise relative mx-auto w-fit xl:mr-auto xl:ml-8"
              >
                <div className="max-lg:max-h-[31rem] max-lg:overflow-hidden max-lg:[mask-image:linear-gradient(to_bottom,black_78%,transparent)]">
                  <PhonePreview />
                </div>

                {/* Two real cards from the app, floating beside the phone on wide screens */}
                <div className="surface-raised absolute top-[19%] -right-[10.5rem] hidden w-48 items-center gap-3 p-3 xl:flex">
                  <span className="numeral grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-lg font-medium text-primary-foreground">6.5</span>
                  <span className="min-w-0 text-sm leading-snug">
                    <span className="block font-medium">Score saved</span>
                    <span className="block text-muted-foreground">Writing · B2+</span>
                  </span>
                </div>
                <div className="tint absolute bottom-[24%] -left-[13.5rem] hidden w-60 items-start gap-3 px-4 py-3.5 xl:flex" style={{ ...tint("var(--grammar)"), boxShadow: "var(--elev-2)" }}>
                  <AlertTriangle className="mt-0.5 size-5 shrink-0 text-grammar-ink" />
                  <span className="min-w-0 text-sm">
                    <span className="block font-medium">Watch out today</span>
                    <span className="block text-muted-foreground">
                      <span className="line-through decoration-destructive/60">in the nature</span> → <span className="font-medium text-foreground">in nature</span>
                    </span>
                  </span>
                </div>
              </div>
              <p className="mt-4 text-center text-xs text-muted-foreground xl:pr-24">A sample day. Yours is built from your level and your minutes.</p>
            </div>
          </div>
        </section>

        {/* ---------------- How a day works ---------------- */}
        <section id="how" className="scroll-mt-16 border-t border-border/60 bg-card/40">
          <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
            <SectionHead
              eyebrow="How a day works"
              title={
                <>
                  <span className="block">Three steps.</span>
                  <span className="block">The same three, every day.</span>
                </>
              }
              body="You never have to decide what to study. Open the app and start the first task."
            />
            <ol className="mt-10 grid gap-4 lg:grid-cols-3">
              <StepCard
                n={1}
                title="The app sets your tasks"
                body="Each day you get a short list: what to write, say, review, hear and read. It is sized to the minutes you chose."
              >
                <div className="grid gap-1.5">
                  {PLAN_ROWS.map((r) => {
                    const tr = trackOf(r.track);
                    const Icon = tr.icon;
                    return (
                      <div key={r.track} className="flex items-center gap-3 rounded-xl bg-muted/60 px-2.5 py-2" style={tint(tr.cssVar)}>
                        <span className="tint-icon size-8">
                          <Icon className={cn("size-4", tr.text)} />
                        </span>
                        <span className="flex-1 text-sm font-medium">{tr.label}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">{r.minutes} min</span>
                      </div>
                    );
                  })}
                </div>
              </StepCard>

              <StepCard
                n={2}
                title="You do the work"
                body="Write on a clean page. Speak against a timer and get a transcript. Review words until they stay."
              >
                <div className="overflow-hidden rounded-xl border bg-card shadow-card">
                  <div className="flex items-center justify-between border-b px-3.5 py-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-writing-ink uppercase">
                      <PenLine className="size-3.5" /> Opinion paragraph
                    </span>
                    <span className="tabular-nums">64 words</span>
                  </div>
                  <p className="ruled px-3.5 pb-2 font-serif text-[15px]">
                    A city center without cars is quieter and safer. Shops may worry at first, but people who walk tend to stay longer
                    <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-flame" />
                  </p>
                </div>
                <div className="mt-2 flex items-center gap-3 rounded-xl border bg-card px-3.5 py-2.5 shadow-card">
                  <span className="grid size-8 place-items-center rounded-full bg-speaking/15">
                    <Mic className="size-4 text-speaking-ink" />
                  </span>
                  <span className="flex h-6 flex-1 items-center gap-[3px]">
                    {[30, 55, 80, 45, 95, 60, 35, 70, 90, 50, 30, 65, 85, 40, 55, 75, 35, 60].map((h, i) => (
                      <span key={i} className="w-[3px] flex-1 rounded-full bg-speaking/70" style={{ height: `${h}%` }} />
                    ))}
                  </span>
                  <span className="numeral text-sm font-medium tabular-nums">1:42</span>
                </div>
              </StepCard>

              <StepCard
                n={3}
                title="An AI you already use checks it"
                body="Copy a ready prompt into ChatGPT or Claude. Paste the reply back. Your score and your mistakes are saved."
              >
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border bg-card px-2 py-2.5 shadow-card">
                    <Copy className="size-3.5 text-muted-foreground" /> Copy prompt
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                  <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border bg-card px-2 py-2.5 shadow-card">
                    <ClipboardPaste className="size-3.5 text-muted-foreground" /> Paste reply
                  </span>
                </div>
                <div className="mt-2 rounded-xl border bg-card p-3.5 shadow-card">
                  <div className="flex items-center gap-3">
                    <span className="numeral grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-lg font-medium text-primary-foreground">6.5</span>
                    <span className="min-w-0 text-sm leading-snug">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Check className="size-4 text-success" strokeWidth={3} /> Saved to today
                      </span>
                      <span className="block text-muted-foreground">2 mistakes added to your Mistake Bank</span>
                    </span>
                  </div>
                  <div className="mt-3 grid gap-1.5 border-t pt-3 text-xs">
                    {[
                      ["Fluency", 60],
                      ["Vocabulary", 65],
                      ["Grammar", 55],
                    ].map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-2">
                        <span className="text-muted-foreground">{k}</span>
                        <div className="meter" style={{ height: "0.375rem" }}>
                          <div style={{ width: `${v}%` }} />
                        </div>
                        <span className="text-right font-medium tabular-nums">{(Number(v) / 10).toFixed(1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </StepCard>
            </ol>
          </div>
        </section>

        {/* ---------------- What is inside ---------------- */}
        <section id="inside" className="scroll-mt-16 border-t border-border/60">
          <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
            <SectionHead
              eyebrow="What is inside"
              title="The material is already written."
              body="No hunting for good texts or lists. Everything below is in the app, ordered from B2 up to C2."
            />
            <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <li className="tint col-span-2 flex flex-col p-5 sm:p-7 lg:row-span-2" style={tint("var(--vocabulary)")}>
                <div className="flex items-center gap-3">
                  <span className="tint-icon size-12">
                    <Languages className="size-[22px] text-vocabulary-ink" aria-hidden />
                  </span>
                  <p className="eyebrow">Vocabulary</p>
                </div>
                <p className="numeral mt-5 text-7xl leading-none font-medium tracking-tight sm:text-[5.5rem]">{num(VOCAB.length + PHRASES.length)}</p>
                <p className="mt-2 text-lg font-medium">words and phrases</p>
                <p className="mt-1 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
                  Core words, phrasal verbs, idioms, IELTS topic words and phrases for client work. Each one comes with examples.
                </p>
                {featured && (
                  <div className="mt-auto pt-6" aria-hidden>
                    <div className="rounded-2xl border bg-card p-4 shadow-card">
                      <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="font-heading text-[1.35rem] leading-tight font-medium">{featured.phrase}</span>
                        <span className="text-sm text-muted-foreground">{featured.ipa}</span>
                      </p>
                      <p className="mt-0.5 text-xs font-semibold tracking-wide text-vocabulary-ink uppercase">{featured.pos}</p>
                      <p className="mt-2 text-sm leading-relaxed">{featured.meaning}</p>
                      <p className="mt-1.5 font-serif text-sm leading-relaxed text-muted-foreground italic">&ldquo;{featured.examples[0]}&rdquo;</p>
                    </div>
                  </div>
                )}
              </li>
              <StatTile
                value={READING.length}
                label="articles to read"
                note="Each has a glossary and five questions."
                icon={BookOpen}
                hue="var(--reading)"
                ink="text-reading-ink"
              />
              <StatTile
                value={LISTENING.length}
                label="listening pieces"
                note="Dialogues and talks, played in the app."
                icon={Headphones}
                hue="var(--listening)"
                ink="text-listening-ink"
              />
              <StatTile
                value={SENTENCES.length}
                label="sentence patterns"
                note="For opinions, emails, meetings and calls."
                icon={MessageSquareText}
                hue="var(--client)"
                ink="text-client-ink"
              />
              <StatTile
                value={GRAMMAR.length}
                label="grammar units"
                note="Ten practice items in each unit."
                icon={SpellCheck}
                hue="var(--grammar)"
                ink="text-grammar-ink"
              />
              <StatTile
                value={WRITING.length}
                label="writing tasks"
                note="Opinion pieces, client emails, IELTS Task 1 and Task 2."
                samples={sampleTitles(WRITING, ["A four-day working week", "Car-free city centers", "Renting or buying a home"])}
                icon={PenLine}
                hue="var(--writing)"
                ink="text-writing-ink"
                className="lg:col-span-2"
              />
              <StatTile
                value={SPEAKING.length}
                label="speaking tasks"
                note="IELTS Parts 1, 2 and 3, retelling and full mock tests."
                samples={sampleTitles(SPEAKING, ["Learning languages", "Coffee and tea", "A decision you changed"])}
                icon={Mic}
                hue="var(--speaking)"
                ink="text-speaking-ink"
                className="lg:col-span-2"
              />
            </ul>
          </div>
        </section>

        {/* ---------------- Honest progress ---------------- */}
        <section id="honest" className="scroll-mt-16 border-t border-border/60 bg-card/40">
          <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
            <SectionHead
              eyebrow="The promise"
              title="Progress you can trust."
              body={`${APP_NAME} does not flatter you. It keeps the record straight, so a good week means something.`}
            />
            <ul className="mt-10 grid gap-4 lg:grid-cols-3">
              <li className="surface flex flex-col p-5 sm:p-6">
                <h3 className="text-[1.4rem] leading-tight font-medium tracking-tight">One fixed 0–10 scale</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                  10 means C2 mastery, today and in a year. A 6.5 in March means the same as a 6.5 in October.
                </p>
                <div className="mt-auto pt-8" aria-hidden>
                  <div className="relative">
                    <span className="numeral absolute -top-7 left-[65%] -translate-x-1/2 rounded-lg bg-primary px-2 py-0.5 text-sm font-medium text-primary-foreground">6.5</span>
                    <div className="meter" style={{ height: "0.625rem" }}>
                      <div style={{ width: "65%" }} />
                    </div>
                    <div className="relative mt-2 h-9 text-xs text-muted-foreground tabular-nums">
                      {[
                        [0, "0", ""],
                        [50, "5", "B2"],
                        [70, "7", "C1"],
                        [90, "9", "C2"],
                      ].map(([left, n, level]) => (
                        <span key={n} className="absolute top-0 grid -translate-x-1/2 justify-items-center first:translate-x-0" style={{ left: `${left}%` }}>
                          <span>{n}</span>
                          <span className="font-semibold text-foreground">{level}</span>
                        </span>
                      ))}
                      <span className="absolute top-0 right-0">10</span>
                    </div>
                  </div>
                </div>
              </li>

              <li className="surface flex flex-col p-5 sm:p-6">
                <h3 className="text-[1.4rem] leading-tight font-medium tracking-tight">Missed days stay visible</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                  A skipped day shows as a gap in your week and it stays there. A planned rest day never breaks your streak.
                </p>
                <div className="mt-auto pt-8" aria-hidden>
                  <div className="flex justify-between">
                    {HONEST_WEEK.map((st, i) => (
                      <span key={i} className="grid justify-items-center gap-1.5">
                        <span className="text-[11px] font-medium text-muted-foreground">{WEEK_LETTERS[i]}</span>
                        <span
                          className={cn(
                            "grid size-9 place-items-center rounded-full text-muted-foreground",
                            st === "active" && "bg-flame text-on-color",
                            st === "missed" && "bg-foreground/10",
                            st === "rest" && "border border-dashed border-muted-foreground/70",
                          )}
                        >
                          {st === "active" && <Check className="size-4" strokeWidth={3} />}
                          {st === "missed" && <Minus className="size-4" />}
                          {st === "rest" && <Moon className="size-3.5" />}
                        </span>
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Minus className="size-3.5" /> Wednesday: missed
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Moon className="size-3.5" /> Sunday: rest
                    </span>
                  </p>
                </div>
              </li>

              <li className="surface flex flex-col p-5 sm:p-6">
                <h3 className="text-[1.4rem] leading-tight font-medium tracking-tight">Your level rises only on evidence</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                  One good day is not enough. You move up a stage when your checked work shows it, again and again.
                </p>
                <div className="mt-auto pt-8" aria-hidden>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">Stage 1 · {stage.name}</span>
                    <span className="text-muted-foreground">
                      {stage.from} → {stage.to}
                    </span>
                  </div>
                  <ul className="mt-3 grid gap-2 text-sm">
                    {[
                      [true, `${MIN_CHECKS_IN_STAGE} checked tasks in the stage`],
                      [true, `${MIN_DAYS_IN_STAGE} days in the stage`],
                      [false, `Average of your last 10 scores reaches ${moveUpAt}`],
                    ].map(([ok, text]) => (
                      <li key={String(text)} className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-full",
                            ok ? "bg-success text-card" : "border-2 border-foreground/25",
                          )}
                        >
                          {ok && <Check className="size-3" strokeWidth={3.5} />}
                        </span>
                        <span className={cn(!ok && "text-muted-foreground")}>{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            </ul>
          </div>
        </section>

        {/* ---------------- Privacy ---------------- */}
        <section aria-labelledby="privacy-title" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
            <h2 id="privacy-title" className="sr-only">
              Privacy
            </h2>
            <ul className="grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  title: "No AI inside the app",
                  body: `${APP_NAME} does not read or grade your work. You choose the AI, you copy the prompt, and you paste the reply.`,
                },
                {
                  icon: ClipboardCheck,
                  title: "You see every score first",
                  body: "The reply is turned into a score and a list of mistakes. You can correct them before anything is saved.",
                },
                {
                  icon: Database,
                  title: "Your data stays yours",
                  body: "Your work is private to your account. You can export it or delete it at any time.",
                },
              ].map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-4">
                  <span className="tint-icon size-11 shrink-0" style={tint("var(--primary)")}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">{title}</span>
                    <span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------------- Final call ---------------- */}
        <section className="mx-auto max-w-6xl px-5 pb-16 md:px-8 md:pb-24">
          <div className="hero px-6 py-12 text-center sm:px-10 md:py-16">
            <p className="eyebrow">Day 1</p>
            <h2 className="mx-auto mt-3 max-w-2xl text-[2.25rem] leading-[1.06] font-medium tracking-tight text-balance md:text-[3.25rem]">
              Start with two short tasks that show your real level.
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[17px] leading-relaxed text-hero-foreground/90">
              Setup takes 2 minutes. Then the first day&rsquo;s plan is ready.
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="tap h-14 rounded-2xl bg-flame px-8 text-base text-on-color hover:bg-flame/90">
                <Link href="/signup">
                  Start free <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="tap h-14 rounded-2xl border border-hero-foreground/25 px-8 text-base text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground dark:hover:bg-hero-foreground/10"
              >
                <Link href="/login">I have an account</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Wordmark className="text-foreground" />
            <span>{APP_TAGLINE}</span>
          </div>
          <nav aria-label="Account" className="-mx-2 flex items-center">
            <Link href="/login" className="tap inline-flex items-center rounded-lg px-2 font-medium outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
              Sign in
            </Link>
            <Link href="/signup" className="tap inline-flex items-center rounded-lg px-2 font-medium outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
              Create account
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
