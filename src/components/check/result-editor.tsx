"use client";

import { useState } from "react";
import { ArrowRight, Minus, Plus, X } from "lucide-react";
import { Stepper } from "@/components/choice";
import { ResultMark } from "@/components/task/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MISTAKE_CATEGORIES, type MistakeCategory } from "@/content/schemas";
import type { ParsedUpgrade } from "@/lib/domain/result-parser";
import { scoreToBand, scoreToLevel } from "@/lib/domain/scale";

export type Draft = {
  overall: number;
  criteria: Record<string, number | null>;
  bands: Record<string, number>;
  ielts_band: number | null;
  cefr: string;
  focus_next: string;
  mistakes: Array<{ category: MistakeCategory; wrong: string; right: string; why: string }>;
  upgrades: ParsedUpgrade[];
  notes: string;
  raw_reply: string | null;
};

const LABELS: Record<string, string> = {
  task: "Task",
  coherence: "Coherence",
  vocabulary: "Vocabulary",
  grammar: "Grammar",
  fluency: "Fluency",
  clarity: "Clarity",
  tone: "Tone",
};

const SELECT = "tap h-11 w-full rounded-xl border bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

function SubScore({ k, value, onChange }: { k: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border bg-card py-0.5 pr-0.5 pl-3.5 shadow-card">
      <span className="text-sm font-medium">{LABELS[k] ?? k}</span>
      {value == null ? (
        <Button variant="ghost" size="sm" className="tap rounded-lg text-muted-foreground" onClick={() => onChange(6)}>
          <Plus aria-hidden /> Add
        </Button>
      ) : (
        <div className="flex items-center">
          <Button variant="ghost" size="icon" className="tap rounded-lg" aria-label={`Lower ${k}`} onClick={() => onChange(Math.max(0, value - 0.5))}>
            <Minus />
          </Button>
          <span className="numeral w-10 text-center text-lg font-medium tabular-nums">{value.toFixed(1)}</span>
          <Button variant="ghost" size="icon" className="tap rounded-lg" aria-label={`Raise ${k}`} onClick={() => onChange(Math.min(10, value + 0.5))}>
            <Plus />
          </Button>
        </div>
      )}
    </div>
  );
}

export function ResultEditor({
  draft,
  onChange,
  full,
  criteriaKeys,
}: {
  draft: Draft;
  onChange: (d: Draft) => void;
  full: boolean;
  criteriaKeys: string[];
}) {
  const [showSubs, setShowSubs] = useState(full);
  const set = (patch: Partial<Draft>) => onChange({ ...draft, ...patch });
  const keys = [...new Set([...criteriaKeys, ...Object.keys(draft.criteria)])];

  return (
    <div className="grid gap-5">
      <div className="tint px-4 pt-4 pb-3.5 sm:px-5" style={{ "--tint": "var(--flame)" } as React.CSSProperties}>
        <p className="eyebrow mb-3 text-center">Overall score · {scoreToLevel(draft.overall)}</p>
        <Stepper label="overall score" value={draft.overall} onChange={(v) => set({ overall: v })} min={0} max={10} step={0.5} format={(n) => n.toFixed(1)} />
        <div className="meter mt-4" aria-hidden>
          <div style={{ width: `${Math.min(100, draft.overall * 10)}%` }} />
        </div>
        <div className="numeral mt-1.5 flex justify-between text-[11px] text-muted-foreground">
          <span aria-hidden>0</span>
          <span>about IELTS {scoreToBand(draft.overall)}</span>
          <span aria-hidden>10</span>
        </div>
      </div>

      {showSubs ? (
        <div>
          <p className="eyebrow mb-2">Sub-scores</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {keys.map((k) => (
              <SubScore key={k} k={k} value={draft.criteria[k] ?? null} onChange={(v) => set({ criteria: { ...draft.criteria, [k]: v } })} />
            ))}
          </div>
        </div>
      ) : (
        <Button variant="ghost" className="tap justify-self-start rounded-xl text-muted-foreground" onClick={() => setShowSubs(true)}>
          <Plus /> Add sub-scores (optional)
        </Button>
      )}

      {full && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="grid gap-1.5 text-sm">
              <span className="eyebrow">IELTS band</span>
              <select className={SELECT} value={draft.ielts_band ?? ""} onChange={(e) => set({ ielts_band: e.target.value ? Number(e.target.value) : null })}>
                <option value="">–</option>
                {Array.from({ length: 19 }, (_, i) => i / 2).reverse().map((b) => (
                  <option key={b} value={b}>
                    {b.toFixed(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-sm">
              <span className="eyebrow">CEFR</span>
              <select className={SELECT} value={draft.cefr} onChange={(e) => set({ cefr: e.target.value })}>
                <option value="">–</option>
                {["A2", "B1", "B2", "B2+", "C1", "C1+", "C2"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Mistakes ({draft.mistakes.length}) · they go to your Mistake Bank</p>
            <ul className="grid gap-2.5">
              {draft.mistakes.map((m, i) => (
                <li key={i} className="overflow-hidden rounded-2xl border bg-card shadow-card">
                  <div className="flex items-center gap-1 border-b bg-muted/50 py-0.5 pr-0.5 pl-2">
                    <select
                      aria-label="Category"
                      className="tap h-10 min-w-0 flex-1 rounded-lg bg-transparent px-1.5 text-sm font-medium capitalize outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      value={m.category}
                      onChange={(e) => {
                        const next = [...draft.mistakes];
                        next[i] = { ...m, category: e.target.value as MistakeCategory };
                        set({ mistakes: next });
                      }}
                    >
                      {MISTAKE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="tap rounded-lg text-muted-foreground"
                      aria-label="Remove mistake"
                      onClick={() => set({ mistakes: draft.mistakes.filter((_, j) => j !== i) })}
                    >
                      <X />
                    </Button>
                  </div>
                  <div className="grid gap-2 p-3">
                    <div className="flex items-center gap-2.5">
                      <ResultMark ok={false} />
                      <Input
                        aria-label="What I wrote"
                        value={m.wrong}
                        className="h-11 rounded-xl text-sm text-muted-foreground"
                        onChange={(e) => {
                          const next = [...draft.mistakes];
                          next[i] = { ...m, wrong: e.target.value };
                          set({ mistakes: next });
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-2.5">
                      <ResultMark ok />
                      <Input
                        aria-label="Correct form"
                        value={m.right}
                        className="h-11 rounded-xl text-sm font-medium"
                        onChange={(e) => {
                          const next = [...draft.mistakes];
                          next[i] = { ...m, right: e.target.value };
                          set({ mistakes: next });
                        }}
                      />
                    </div>
                    {m.why && <p className="pl-[2.125rem] text-xs leading-relaxed text-muted-foreground">{m.why}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {draft.upgrades.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium">Upgrades ({draft.upgrades.length}) · add them to your deck after you save</p>
              <ul className="grid gap-1.5">
                {draft.upgrades.map((u, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl bg-vocabulary/10 px-3.5 py-2.5 text-sm">
                    <span className="text-muted-foreground line-through">{u.from}</span>
                    <ArrowRight className="size-3.5 shrink-0 text-vocabulary-ink" aria-hidden />
                    <span className="font-medium">{u.to}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">Focus next time</span>
            <Textarea value={draft.focus_next} onChange={(e) => set({ focus_next: e.target.value })} className="min-h-16 rounded-xl px-3.5 py-2.5" />
          </label>
        </>
      )}

      {!full && (
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Notes (optional)</span>
          <Textarea
            value={draft.notes}
            onChange={(e) => set({ notes: e.target.value })}
            className="min-h-16 rounded-xl px-3.5 py-2.5"
            placeholder="What did the AI say to work on?"
          />
        </label>
      )}
    </div>
  );
}
