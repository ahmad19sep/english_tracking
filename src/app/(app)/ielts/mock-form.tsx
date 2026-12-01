"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Stepper } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BAND_NOTE, listeningBand, overallBand, readingBand } from "@/lib/domain/ielts";
import { saveIeltsTest } from "./actions";

const bandOptions = Array.from({ length: 19 }, (_, i) => (18 - i) / 2);

export function MockForm({ today, module, writingBand, speakingBand }: { today: string; module: "academic" | "general"; writingBand: number | null; speakingBand: number | null }) {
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

  const sel = "tap h-11 w-full rounded-xl border bg-card px-3";
  return (
    <form
      className="grid gap-5 rounded-2xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveIeltsTest({ local_date: date, module: mod, listening_raw: l, reading_raw: r, writing_band: w, speaking_band: s });
          if (res.error) toast.error(res.error);
          else toast.success(`Saved. Overall band ${overall.toFixed(1)}.`);
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1.5 text-sm font-medium">
          Date
          <Input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="h-11 rounded-xl" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Module
          <select className={sel} value={mod} onChange={(e) => setMod(e.target.value as "academic")}>
            <option value="academic">Academic</option>
            <option value="general">General Training</option>
          </select>
        </label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium">Listening: correct answers out of 40 → band {lb.toFixed(1)}</p>
          <Stepper label="listening raw score" value={l} onChange={setL} min={0} max={40} step={1} size="md" />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Reading: correct answers out of 40 → band {rb.toFixed(1)}</p>
          <Stepper label="reading raw score" value={r} onChange={setR} min={0} max={40} step={1} size="md" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1.5 text-sm font-medium">
          Writing band
          <select className={sel} value={w} onChange={(e) => setW(Number(e.target.value))}>
            {bandOptions.map((b) => (
              <option key={b} value={b}>
                {b.toFixed(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Speaking band
          <select className={sel} value={s} onChange={(e) => setS(Number(e.target.value))}>
            {bandOptions.map((b) => (
              <option key={b} value={b}>
                {b.toFixed(1)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">Writing and Speaking come from your latest AI-checked mock, when there is one. Change them if your mock was checked elsewhere.</p>
      <div className="flex items-end justify-between rounded-xl bg-muted/50 px-4 py-3">
        <div>
          <p className="text-sm text-muted-foreground">Overall band</p>
          <p className="text-xs text-muted-foreground">{BAND_NOTE}</p>
        </div>
        <p className="numeral text-5xl">{overall.toFixed(1)}</p>
      </div>
      <Button type="submit" size="lg" className="tap h-12 rounded-xl" disabled={pending}>
        Save mock result
      </Button>
    </form>
  );
}
