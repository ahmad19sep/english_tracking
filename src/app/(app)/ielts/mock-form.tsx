"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { BookOpen, Check, ChevronDown, Headphones, type LucideIcon, Mic, PenLine } from "lucide-react";
import { Stepper } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BAND_NOTE, listeningBand, overallBand, readingBand } from "@/lib/domain/ielts";
import { cn } from "@/lib/utils";
import { saveIeltsTest } from "./actions";

const bandOptions = Array.from({ length: 19 }, (_, i) => (18 - i) / 2);

function SelectField({ label, value, onChange, children }: { label: string; value: string | number; onChange: (v: string) => void; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      <span className="relative block">
        <select
          className="tap h-12 w-full appearance-none rounded-xl border border-input bg-card pr-9 pl-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </span>
    </label>
  );
}

function RawScore({
  title,
  icon: Icon,
  tint,
  ink,
  band,
  children,
}: {
  title: string;
  icon: LucideIcon;
  tint: string;
  ink: string;
  band: number;
  children: React.ReactNode;
}) {
  return (
    <div className="tint p-3.5 shadow-none sm:p-4" style={{ "--tint": tint } as React.CSSProperties}>
      <div className="flex items-center justify-between gap-2">
        <p className={cn("flex items-center gap-2 text-sm font-semibold", ink)}>
          <Icon className="size-4" aria-hidden /> {title}
        </p>
        <p className="rounded-full bg-card px-2 py-1 text-xs leading-none font-medium whitespace-nowrap shadow-card">
          Band <span className="tabular-nums">{band.toFixed(1)}</span>
        </p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Correct answers out of 40</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export function MockForm({
  today,
  module,
  writingBand,
  speakingBand,
  target,
}: {
  today: string;
  module: "academic" | "general";
  writingBand: number | null;
  speakingBand: number | null;
  target?: number;
}) {
  const [date, setDate] = useState(today);
  const [mod, setMod] = useState(module);
  const [l, setL] = useState(30);
  const [r, setR] = useState(30);
  const [w, setW] = useState(writingBand ?? 6.5);
  const [s, setS] = useState(speakingBand ?? 6.5);
  const [pending, start] = useTransition();
  const lb = listeningBand(l);
  const rb = readingBand(r, mod);
  const overall = overallBand([lb, rb, w, s]);
  const gap = target == null ? null : Math.round((target - overall) * 10) / 10;

  const sections = [
    { label: "Listening", band: lb, bar: "bg-listening" },
    { label: "Reading", band: rb, bar: "bg-reading" },
    { label: "Writing", band: w, bar: "bg-writing" },
    { label: "Speaking", band: s, bar: "bg-speaking" },
  ];

  return (
    <form
      className="surface-raised overflow-hidden md:grid md:grid-cols-[minmax(0,1fr)_16rem]"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveIeltsTest({ local_date: date, module: mod, listening_raw: l, reading_raw: r, writing_band: w, speaking_band: s });
          if (res.error) toast.error(res.error);
          else toast.success(`Saved. Overall band ${overall.toFixed(1)}.`);
        });
      }}
    >
      <div className="grid content-start gap-5 p-4 sm:p-6">
        <div>
          <p className="eyebrow">New mock result</p>
          <p className="mt-1 text-sm text-muted-foreground">Enter your scores. The overall band updates as you go.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1.5 text-sm font-medium">
            Date
            <Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="h-12 rounded-xl bg-card font-normal dark:bg-card" />
          </label>
          <SelectField label="Module" value={mod} onChange={(v) => setMod(v as "academic")}>
            <option value="academic">Academic</option>
            <option value="general">General Training</option>
          </SelectField>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <RawScore title="Listening" icon={Headphones} tint="var(--listening)" ink="text-listening-ink" band={lb}>
            <Stepper label="listening raw score" value={l} onChange={setL} min={0} max={40} step={1} size="md" />
          </RawScore>
          <RawScore title="Reading" icon={BookOpen} tint="var(--reading)" ink="text-reading-ink" band={rb}>
            <Stepper label="reading raw score" value={r} onChange={setR} min={0} max={40} step={1} size="md" />
          </RawScore>
        </div>
        <div>
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Writing band" value={w} onChange={(v) => setW(Number(v))}>
              {bandOptions.map((b) => (
                <option key={b} value={b}>
                  {b.toFixed(1)}
                </option>
              ))}
            </SelectField>
            <SelectField label="Speaking band" value={s} onChange={(v) => setS(Number(v))}>
              {bandOptions.map((b) => (
                <option key={b} value={b}>
                  {b.toFixed(1)}
                </option>
              ))}
            </SelectField>
          </div>
          <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <span className="mt-0.5 flex shrink-0 gap-1" aria-hidden>
              <PenLine className="size-3.5" />
              <Mic className="size-3.5" />
            </span>
            Writing and Speaking come from your latest AI-checked mock, when there is one. Change them if your mock was checked elsewhere.
          </p>
        </div>
      </div>

      {/* The live result */}
      <div className="flex flex-col border-t bg-muted/40 p-4 sm:p-6 md:border-t-0 md:border-l">
        <div className="flex items-end justify-between gap-4 md:flex-col md:items-start md:gap-3">
          <div>
            <p className="eyebrow">Overall band</p>
            {gap != null && (
              <p className={cn("mt-1.5 flex items-center gap-1 text-xs font-medium", gap <= 0 ? "text-success" : "text-muted-foreground")}>
                {gap <= 0 ? (
                  <>
                    <Check className="size-3.5" strokeWidth={3} aria-hidden /> At your target
                  </>
                ) : (
                  `${gap.toFixed(1)} below your target of ${target!.toFixed(1)}`
                )}
              </p>
            )}
          </div>
          <output aria-live="polite" className="numeral block text-6xl leading-none font-medium md:text-7xl">
            {overall.toFixed(1)}
          </output>
        </div>
        <ul className="mt-5 grid gap-2.5">
          {sections.map((x) => (
            <li key={x.label} className="grid grid-cols-[4.75rem_minmax(0,1fr)_2rem] items-center gap-2 text-xs">
              <span className="text-muted-foreground">{x.label}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
                <span className={cn("block h-full rounded-full transition-[width] duration-300", x.bar)} style={{ width: `${(x.band / 9) * 100}%` }} />
              </span>
              <span className="text-right font-medium tabular-nums">{x.band.toFixed(1)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{BAND_NOTE}</p>
        <div className="mt-5 md:mt-auto md:pt-5">
          <Button type="submit" size="lg" className="tap h-12 w-full rounded-2xl text-[15px]" disabled={pending}>
            Save mock result
          </Button>
        </div>
      </div>
    </form>
  );
}
