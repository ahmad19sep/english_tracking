"use client";

import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Gauge,
  Globe,
  GraduationCap,
  Info,
  Loader2,
  type LucideIcon,
  MessagesSquare,
  Moon,
  Timer,
  UserRound,
} from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ChoiceList, Stepper } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WEEKDAYS } from "@/lib/domain/dates";
import { cn } from "@/lib/utils";
import { completeOnboarding, type OnboardingInput } from "./actions";

type Step = {
  key: string;
  /** Short name of the step: the small label above the question and the entry in the desktop step list. */
  kicker: string;
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  /** One honest line on what the answer is used for. */
  why: string;
  optional?: boolean;
  /** The accent step uses the accent track's hue; every other step uses the flame. */
  accent?: boolean;
};

const STEPS: Step[] = [
  {
    key: "name",
    kicker: "Your name",
    icon: UserRound,
    title: "What should we call you?",
    why: "Your Today screen greets you by name. A first name is enough.",
  },
  {
    key: "level",
    kicker: "Your level",
    icon: Gauge,
    title: "What is your level today?",
    subtitle: "Your first two tasks will check it.",
    why: "It sets your starting stage. Pick the closest one. Your first scores will show the real starting point.",
  },
  {
    key: "ielts",
    kicker: "IELTS goal",
    icon: GraduationCap,
    title: "Which IELTS test, and what band?",
    subtitle: "C2 is about Band 8.5 or higher.",
    why: "Your Task 1 writing follows the module you choose. Your target band is the line on your IELTS chart and the goal in your progress report.",
  },
  {
    key: "exam",
    kicker: "Exam date",
    icon: CalendarDays,
    title: "Do you have an exam date?",
    subtitle: "Optional. Skip it if you do not have one yet.",
    why: "The date goes into your progress report, so the advice you get can fit the time you have left.",
    optional: true,
  },
  {
    key: "minutes",
    kicker: "Daily minutes",
    icon: Timer,
    title: "How many minutes a day?",
    subtitle: "90 is a strong pace. You can change this any time.",
    why: "Each day's plan is built to fit this time. With less time you get fewer and shorter tasks.",
  },
  {
    key: "rest",
    kicker: "Rest day",
    icon: Moon,
    title: "Which day is your rest day?",
    subtitle: "A rest day never breaks your streak.",
    why: "One day a week has no new work, only a short look back at the week.",
  },
  {
    key: "accent",
    kicker: "Accent track",
    icon: AudioLines,
    title: "Add the American accent track?",
    subtitle: "IELTS marks clear speech, not accent. This track is extra.",
    why: "It decides if shadowing drills appear in your plan.",
    accent: true,
  },
  {
    key: "ai",
    kicker: "Your AI",
    icon: MessagesSquare,
    title: "Which AI do you use?",
    subtitle: "We copy a ready prompt and open it for you.",
    why: "There is no AI inside this app. Your work is checked in the AI you already use, and you paste the reply back.",
  },
  {
    key: "tz",
    kicker: "Time zone",
    icon: Globe,
    title: "Is this your time zone?",
    subtitle: "Your days and streak follow this clock.",
    why: "A new day, and a new plan, starts at midnight on this clock.",
  },
];

const LEVELS = [
  { value: "B1", hint: "I manage, but I often search for words." },
  { value: "B2", hint: "I work in English, with regular mistakes." },
  { value: "B2+", hint: "I am fluent, but not always precise." },
  { value: "C1", hint: "I am precise, with occasional slips." },
  { value: "C1+", hint: "Close to native in most situations." },
] as const;

/** Five rising bars, lit up to the level: a small picture of the climb. */
function LevelBars({ lit }: { lit: number }) {
  return (
    <span className="flex h-9 w-11 items-end justify-center gap-[3px] rounded-xl bg-muted px-2 py-2" aria-hidden>
      {[0, 1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={cn("w-1 rounded-full", n < lit ? "bg-flame" : "bg-foreground/15")}
          style={{ height: `${36 + n * 16}%` }}
        />
      ))}
    </span>
  );
}

function useTimeZones() {
  return useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    } catch {
      return ["UTC"];
    }
  }, []);
}

/** The answer already given for a step, shown in the desktop step list. */
function answerFor(key: string, d: OnboardingInput): string {
  switch (key) {
    case "name":
      return d.display_name.trim();
    case "level":
      return d.current_level;
    case "ielts":
      return `${d.ielts_module === "academic" ? "Academic" : "General"} · ${d.ielts_target.toFixed(1)}`;
    case "exam":
      return d.exam_date ?? "No date yet";
    case "minutes":
      return `${d.daily_minutes} min`;
    case "rest":
      return WEEKDAYS[d.rest_weekday];
    case "accent":
      return d.accent_enabled ? "On" : "Off";
    case "ai":
      return d.ai_provider === "chatgpt" ? "ChatGPT" : "Claude";
    default:
      return "";
  }
}

export function OnboardingFlow({ initial }: { initial: OnboardingInput }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [d, setD] = useState<OnboardingInput>(() => {
    // Detect the zone in the browser. The time zone step is never the first one shown, so this cannot cause a hydration mismatch.
    const detected = typeof window !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : null;
    return { ...initial, timezone: initial.timezone && initial.timezone !== "UTC" ? initial.timezone : (detected ?? "UTC") };
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const reduce = useReducedMotion();
  const zones = useTimeZones();

  const step = STEPS[i];
  const StepIcon = step.icon;
  const last = i === STEPS.length - 1;
  const canNext = step.key !== "name" || d.display_name.trim().length > 0;

  const go = (delta: number) => {
    setDir(delta);
    setI((x) => Math.min(STEPS.length - 1, Math.max(0, x + delta)));
  };

  const finish = () => {
    setError(null);
    start(async () => {
      const res = await completeOnboarding(d);
      if (res?.error) setError(res.error);
    });
  };

  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[23rem_minmax(0,1fr)] lg:gap-4 lg:p-4 xl:grid-cols-[26rem_minmax(0,1fr)]">
      {/* Desktop: the ink panel keeps the whole setup in view. */}
      <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] lg:block">
        <div className="hero flex h-full flex-col p-9 xl:p-10">
        <Wordmark tone="hero" />
        <p className="mt-10 font-heading text-[2rem] leading-[1.1] font-medium tracking-tight text-balance">
          Two minutes now. A clear plan every day after.
        </p>
        <ol className="mt-8 grid gap-0.5" aria-label="Setup steps">
          {STEPS.map((s, n) => {
            const done = n < i;
            const current = n === i;
            return (
              <li
                key={s.key}
                aria-current={current ? "step" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-xl px-2.5 text-sm transition-colors",
                  current && "bg-hero-foreground/10 font-medium",
                  !current && !done && "text-hero-muted",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums",
                    done && "bg-flame text-on-color",
                    current && "ring-2 ring-flame",
                    !done && !current && "bg-hero-foreground/10",
                  )}
                >
                  {done ? <Check className="size-3.5" strokeWidth={3} /> : n + 1}
                </span>
                <span className="flex-1 truncate">{s.kicker}</span>
                {done && <span className="max-w-[45%] truncate text-hero-muted">{answerFor(s.key, d)}</span>}
              </li>
            );
          })}
        </ol>
        <p className="mt-auto pt-6 text-sm leading-relaxed text-hero-muted">You can change every answer later in Me.</p>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col lg:min-h-0">
        <header className="mx-auto w-full max-w-xl px-5 pt-5 lg:pt-8">
          <div className="flex items-center justify-between gap-4">
            <Wordmark className="lg:hidden" />
            <p className="eyebrow hidden lg:block">Set up your plan</p>
            <span className="rounded-full border bg-card px-3 py-1 text-sm font-medium text-muted-foreground tabular-nums shadow-card">
              {i + 1} of {STEPS.length}
            </span>
          </div>
          <div className="mt-4 flex gap-1.5" aria-hidden>
            {STEPS.map((s, n) => (
              <span
                key={s.key}
                className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", n <= i ? "bg-flame" : "bg-foreground/10")}
              />
            ))}
          </div>
        </header>

        <section className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-7 lg:flex-none lg:pt-12">
          <div className="flex-1 lg:min-h-[31rem]">
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={step.key}
                custom={dir}
                initial={reduce ? false : { opacity: 0, x: dir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -24 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                style={step.accent ? ({ "--tint": "var(--accent-track)" } as React.CSSProperties) : undefined}
              >
                <div className="flex items-center gap-3.5">
                  <span className="tint-icon size-12 shrink-0">
                    <StepIcon className={cn("size-[22px]", step.accent ? "text-accent-track-ink" : "text-flame-ink")} aria-hidden />
                  </span>
                  <p className="eyebrow">{step.kicker}</p>
                </div>
                <h1 className="mt-5 text-[2rem] leading-[1.12] font-medium tracking-tight text-balance sm:text-[2.4rem]">{step.title}</h1>
                {step.subtitle && <p className="mt-2.5 text-[17px] leading-relaxed text-pretty text-muted-foreground">{step.subtitle}</p>}

                <div className="mt-7">
                  {step.key === "name" && (
                    <Input
                      autoFocus
                      aria-label="Your name"
                      value={d.display_name}
                      maxLength={60}
                      onChange={(e) => setD({ ...d, display_name: e.target.value })}
                      onKeyDown={(e) => e.key === "Enter" && canNext && go(1)}
                      className="h-16 rounded-2xl border-input bg-card px-5 font-heading text-2xl shadow-card md:text-2xl dark:bg-card"
                      placeholder="Your first name"
                      autoComplete="given-name"
                    />
                  )}
                  {step.key === "level" && (
                    <ChoiceList
                      label="Current level"
                      value={d.current_level}
                      onChange={(v) => setD({ ...d, current_level: v })}
                      options={LEVELS.map((l, n) => ({ value: l.value, label: l.value, hint: l.hint, leading: <LevelBars lit={n + 1} /> }))}
                    />
                  )}
                  {step.key === "ielts" && (
                    <div className="grid gap-6">
                      <ChoiceList
                        label="IELTS module"
                        columns={2}
                        value={d.ielts_module}
                        onChange={(v) => setD({ ...d, ielts_module: v })}
                        options={[
                          { value: "academic", label: "Academic", hint: "Charts in Task 1" },
                          { value: "general", label: "General Training", hint: "Letters in Task 1" },
                        ]}
                      />
                      <div className="surface px-4 pt-4 pb-5 sm:px-6">
                        <p className="eyebrow mb-3 text-center">Target band</p>
                        <Stepper
                          label="target band"
                          value={d.ielts_target}
                          onChange={(v) => setD({ ...d, ielts_target: v })}
                          min={6}
                          max={9}
                          step={0.5}
                          format={(n) => n.toFixed(1)}
                        />
                      </div>
                    </div>
                  )}
                  {step.key === "exam" && (
                    <div className="grid gap-3">
                      <Input
                        type="date"
                        aria-label="Exam date"
                        value={d.exam_date ?? ""}
                        onChange={(e) => setD({ ...d, exam_date: e.target.value || null })}
                        className="h-16 rounded-2xl border-input bg-card px-5 text-lg shadow-card md:text-lg dark:bg-card"
                      />
                      {d.exam_date && (
                        <Button variant="ghost" className="tap justify-self-start rounded-xl px-3" onClick={() => setD({ ...d, exam_date: null })}>
                          Clear date
                        </Button>
                      )}
                    </div>
                  )}
                  {step.key === "minutes" && (
                    <div className="surface px-4 pt-6 pb-5 sm:px-6">
                      <Stepper
                        label="daily minutes"
                        value={d.daily_minutes}
                        onChange={(v) => setD({ ...d, daily_minutes: v })}
                        min={30}
                        max={150}
                        step={15}
                        format={(n) => `${n}`}
                      />
                      <p className="mt-3 text-center text-sm text-muted-foreground">
                        minutes a day ≈ {Math.round((d.daily_minutes * 6) / 60)} hours a week
                      </p>
                      <div className="meter mt-5" aria-hidden>
                        <div style={{ width: `${((d.daily_minutes - 30) / 120) * 92 + 8}%` }} />
                      </div>
                      <div className="mt-1.5 flex justify-between text-xs text-muted-foreground tabular-nums" aria-hidden>
                        <span>30</span>
                        <span>90</span>
                        <span>150</span>
                      </div>
                    </div>
                  )}
                  {step.key === "rest" && (
                    <ChoiceList
                      label="Rest day"
                      columns={2}
                      value={d.rest_weekday}
                      onChange={(v) => setD({ ...d, rest_weekday: v })}
                      options={[1, 2, 3, 4, 5, 6, 0].map((w) => ({ value: w, label: WEEKDAYS[w] }))}
                    />
                  )}
                  {step.key === "accent" && (
                    <ChoiceList
                      label="Accent track"
                      value={d.accent_enabled ? "on" : "off"}
                      onChange={(v) => setD({ ...d, accent_enabled: v === "on" })}
                      options={[
                        { value: "on", label: "Yes, add it", hint: "10 minutes of shadowing replaces some listening." },
                        { value: "off", label: "Not now", hint: "You can switch it on later in Me." },
                      ]}
                    />
                  )}
                  {step.key === "ai" && (
                    <ChoiceList
                      label="Preferred AI"
                      columns={2}
                      value={d.ai_provider}
                      onChange={(v) => setD({ ...d, ai_provider: v })}
                      options={[
                        { value: "chatgpt", label: "ChatGPT" },
                        { value: "claude", label: "Claude" },
                      ]}
                    />
                  )}
                  {step.key === "tz" && (
                    <div className="grid gap-3">
                      <div className="relative">
                        <select
                          aria-label="Time zone"
                          value={d.timezone}
                          onChange={(e) => setD({ ...d, timezone: e.target.value })}
                          className="h-16 w-full appearance-none rounded-2xl border border-input bg-card pr-12 pl-5 text-lg shadow-card outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                        >
                          {(zones.includes(d.timezone) ? zones : [d.timezone, ...zones]).map((z) => (
                            <option key={z} value={z}>
                              {z.replaceAll("_", " ")}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                      </div>
                      <p className="surface flex items-center gap-3 px-4 py-3.5 text-sm text-muted-foreground">
                        <Clock className="size-5 shrink-0 text-flame-ink" aria-hidden />
                        <span>
                          Your local time now:{" "}
                          <span className="font-medium text-foreground">
                            {new Intl.DateTimeFormat("en-US", { timeZone: d.timezone, timeStyle: "short", dateStyle: "medium" }).format(new Date())}
                          </span>
                        </span>
                      </p>
                    </div>
                  )}
                </div>

                <p className="mt-6 flex items-start gap-2.5 rounded-2xl bg-muted/70 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <span className="font-medium text-foreground">Why we ask.</span> {step.why}
                  </span>
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="safe-bottom sticky bottom-0 z-10 -mx-5 mt-6 flex gap-3 bg-gradient-to-t from-background from-70% to-transparent px-5 pt-6 pb-4 lg:static lg:mx-0 lg:bg-none lg:px-0 lg:pt-2 lg:pb-10">
            <Button
              variant="outline"
              size="lg"
              className={cn("tap size-14 rounded-2xl bg-card shadow-card dark:bg-card", i === 0 && "invisible")}
              onClick={() => go(-1)}
              aria-label="Back"
            >
              <ArrowLeft className="size-5" />
            </Button>
            {last ? (
              <Button size="lg" className="tap h-14 flex-1 rounded-2xl text-base shadow-raised" onClick={finish} disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : null}
                Start day 1
              </Button>
            ) : (
              <Button size="lg" className="tap h-14 flex-1 rounded-2xl text-base shadow-raised" onClick={() => go(1)} disabled={!canNext}>
                {step.optional && !d.exam_date ? "Skip" : "Next"} <ArrowRight />
              </Button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
