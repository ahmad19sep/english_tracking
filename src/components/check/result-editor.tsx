"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Stepper } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MISTAKE_CATEGORIES, type MistakeCategory } from "@/content/schemas";
import type { ParsedUpgrade } from "@/lib/domain/result-parser";
import { scoreToLevel } from "@/lib/domain/scale";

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

function SubScore({ k, value, onChange }: { k: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2">
      <span className="text-sm font-medium">{LABELS[k] ?? k}</span>
      {value == null ? (
        <Button variant="ghost" size="sm" className="tap" onClick={() => onChange(6)}>
          Add
        </Button>
      ) : (
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="tap rounded-lg" aria-label={`Lower ${k}`} onClick={() => onChange(Math.max(0, value - 0.5))}>
            −
          </Button>
          <span className="numeral w-10 text-center text-lg tabular-nums">{value.toFixed(1)}</span>
          <Button variant="outline" size="icon" className="tap rounded-lg" aria-label={`Raise ${k}`} onClick={() => onChange(Math.min(10, value + 0.5))}>
            +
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
    <div className="grid gap-4">
      <div className="rounded-2xl border bg-muted/30 p-4">
        <p className="mb-2 text-center text-sm text-muted-foreground">Overall score · {scoreToLevel(draft.overall)}</p>
        <Stepper label="overall score" value={draft.overall} onChange={(v) => set({ overall: v })} min={0} max={10} step={0.5} format={(n) => n.toFixed(1)} />
      </div>

      {showSubs ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {keys.map((k) => (
            <SubScore key={k} k={k} value={draft.criteria[k] ?? null} onChange={(v) => set({ criteria: { ...draft.criteria, [k]: v } })} />
          ))}
        </div>
      ) : (
        <Button variant="ghost" className="tap justify-self-start" onClick={() => setShowSubs(true)}>
          <Plus /> Add sub-scores (optional)
        </Button>
      )}

      {full && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 text-sm">
              <span className="font-medium">IELTS band</span>
              <select
                className="tap h-11 rounded-xl border bg-card px-3"
                value={draft.ielts_band ?? ""}
                onChange={(e) => set({ ielts_band: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">–</option>
                {Array.from({ length: 19 }, (_, i) => i / 2).reverse().map((b) => (
                  <option key={b} value={b}>
                    {b.toFixed(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">CEFR</span>
              <select className="tap h-11 rounded-xl border bg-card px-3" value={draft.cefr} onChange={(e) => set({ cefr: e.target.value })}>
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
            <ul className="grid gap-2">
              {draft.mistakes.map((m, i) => (
                <li key={i} className="grid gap-2 rounded-xl border p-3">
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Category"
                      className="h-9 flex-1 rounded-lg border bg-card px-2 text-sm"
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
                      className="tap"
                      aria-label="Remove mistake"
                      onClick={() => set({ mistakes: draft.mistakes.filter((_, j) => j !== i) })}
                    >
                      <X />
                    </Button>
                  </div>
                  <Input
                    aria-label="What I wrote"
                    value={m.wrong}
                    className="h-10 rounded-lg text-sm"
                    onChange={(e) => {
                      const next = [...draft.mistakes];
                      next[i] = { ...m, wrong: e.target.value };
                      set({ mistakes: next });
                    }}
                  />
                  <Input
                    aria-label="Correct form"
                    value={m.right}
                    className="h-10 rounded-lg text-sm font-medium"
                    onChange={(e) => {
                      const next = [...draft.mistakes];
                      next[i] = { ...m, right: e.target.value };
                      set({ mistakes: next });
                    }}
                  />
                  {m.why && <p className="text-xs text-muted-foreground">{m.why}</p>}
                </li>
              ))}
            </ul>
          </div>

          <label className="grid gap-1 text-sm">
            <span className="font-medium">Focus next time</span>
            <Textarea value={draft.focus_next} onChange={(e) => set({ focus_next: e.target.value })} className="min-h-16 rounded-xl" />
          </label>
        </>
      )}

      {!full && (
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Notes (optional)</span>
          <Textarea value={draft.notes} onChange={(e) => set({ notes: e.target.value })} className="min-h-16 rounded-xl" placeholder="What did the AI say to work on?" />
        </label>
      )}
    </div>
  );
}
