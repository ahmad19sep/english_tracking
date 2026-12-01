"use client";

import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ChoiceList, Stepper } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WEEKDAYS } from "@/lib/domain/dates";
import { cn } from "@/lib/utils";
import { completeOnboarding, type OnboardingInput } from "./actions";

type Step = { key: string; title: string; subtitle?: string; optional?: boolean };

const STEPS: Step[] = [
  { key: "name", title: "What should we call you?" },
  { key: "level", title: "What is your level today?", subtitle: "Your first two tasks will check it." },
  { key: "ielts", title: "Which IELTS test, and what band?", subtitle: "C2 is about Band 8.5 or higher." },
  { key: "exam", title: "Do you have an exam date?", subtitle: "Optional. Skip it if you do not have one yet.", optional: true },
  { key: "minutes", title: "How many minutes a day?", subtitle: "90 is a strong pace. You can change this any time." },
  { key: "rest", title: "Which day is your rest day?", subtitle: "A rest day never breaks your streak." },
  { key: "accent", title: "Add the American accent track?", subtitle: "IELTS marks clear speech, not accent. This track is extra." },
  { key: "ai", title: "Which AI do you use?", subtitle: "We copy a ready prompt and open it for you." },
  { key: "tz", title: "Is this your time zone?", subtitle: "Your days and streak follow this clock." },
];

function useTimeZones() {
  return useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    } catch {
      return ["UTC"];
    }
  }, []);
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
    <main className="paper-grain flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-lg items-center justify-between px-5 pt-6">
        <Wordmark />
        <span className="text-sm text-muted-foreground tabular-nums">
          {i + 1} of {STEPS.length}
        </span>
      </header>
      <div className="mx-auto mt-5 w-full max-w-lg px-5">
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full rounded-full bg-flame transition-[width] duration-500"
            style={{ width: `${((i + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      <section className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 pt-10 pb-4">
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div
            key={step.key}
            custom={dir}
            initial={reduce ? false : { opacity: 0, x: dir * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -24 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex-1"
          >
            <h1 className="text-3xl leading-tight font-medium">{step.title}</h1>
            {step.subtitle && <p className="mt-2 text-muted-foreground">{step.subtitle}</p>}
            <div className="mt-8">
              {step.key === "name" && (
                <Input
                  autoFocus
                  aria-label="Your name"
                  value={d.display_name}
                  maxLength={60}
                  onChange={(e) => setD({ ...d, display_name: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && canNext && go(1)}
                  className="h-14 rounded-2xl bg-card px-5 text-xl"
                  placeholder="Your first name"
                />
              )}
              {step.key === "level" && (
                <ChoiceList
                  label="Current level"
                  value={d.current_level}
                  onChange={(v) => setD({ ...d, current_level: v })}
                  options={[
                    { value: "B1", label: "B1", hint: "I manage, but I often search for words." },
                    { value: "B2", label: "B2", hint: "I work in English, with regular mistakes." },
                    { value: "B2+", label: "B2+", hint: "I am fluent, but not always precise." },
                    { value: "C1", label: "C1", hint: "I am precise, with occasional slips." },
                    { value: "C1+", label: "C1+", hint: "Close to native in most situations." },
                  ]}
                />
              )}
              {step.key === "ielts" && (
                <div className="grid gap-8">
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
                  <div>
                    <p className="mb-3 text-sm font-medium">Target band</p>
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
                <div className="grid gap-4">
                  <Input
                    type="date"
                    aria-label="Exam date"
                    value={d.exam_date ?? ""}
                    onChange={(e) => setD({ ...d, exam_date: e.target.value || null })}
                    className="h-14 rounded-2xl bg-card px-5 text-lg"
                  />
                  {d.exam_date && (
                    <Button variant="ghost" className="tap justify-self-start" onClick={() => setD({ ...d, exam_date: null })}>
                      Clear date
                    </Button>
                  )}
                </div>
              )}
              {step.key === "minutes" && (
                <div className="grid gap-6">
                  <Stepper
                    label="daily minutes"
                    value={d.daily_minutes}
                    onChange={(v) => setD({ ...d, daily_minutes: v })}
                    min={30}
                    max={150}
                    step={15}
                    format={(n) => `${n}`}
                  />
                  <p className="text-center text-sm text-muted-foreground">
                    minutes a day ≈ {Math.round((d.daily_minutes * 6) / 60)} hours a week
                  </p>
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
                  <select
                    aria-label="Time zone"
                    value={d.timezone}
                    onChange={(e) => setD({ ...d, timezone: e.target.value })}
                    className="h-14 w-full rounded-2xl border bg-card px-4 text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {(zones.includes(d.timezone) ? zones : [d.timezone, ...zones]).map((z) => (
                      <option key={z} value={z}>
                        {z.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                  <p className="text-sm text-muted-foreground">
                    Your local time now:{" "}
                    {new Intl.DateTimeFormat("en-US", { timeZone: d.timezone, timeStyle: "short", dateStyle: "medium" }).format(
                      new Date(),
                    )}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="safe-bottom sticky bottom-0 mt-8 flex gap-3 bg-gradient-to-t from-background via-background pt-4 pb-4">
          <Button
            variant="outline"
            size="lg"
            className={cn("tap h-14 rounded-2xl px-5", i === 0 && "invisible")}
            onClick={() => go(-1)}
            aria-label="Back"
          >
            <ArrowLeft />
          </Button>
          {last ? (
            <Button size="lg" className="tap h-14 flex-1 rounded-2xl text-base" onClick={finish} disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              Start day 1
            </Button>
          ) : (
            <Button size="lg" className="tap h-14 flex-1 rounded-2xl text-base" onClick={() => go(1)} disabled={!canNext}>
              {step.optional && !d.exam_date ? "Skip" : "Next"} <ArrowRight />
            </Button>
          )}
        </div>
      </section>
    </main>
  );
}
