"use client";

import { useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Download, LogOut, Trash2 } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { Section } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { WEEKDAYS } from "@/lib/domain/dates";
import { STAGES, type StageNum } from "@/lib/domain/stages";
import { cn } from "@/lib/utils";
import { deleteAccount, overrideStage, saveSettings, type SettingsInput } from "./actions";
import { SampleDataTools } from "./sample-data-tools";

function Row({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b px-4 py-3 last:border-b-0">
      <div className="min-w-0 flex-1 basis-48">
        <label htmlFor={htmlFor} className="font-medium">
          {label}
        </label>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

const selectCls =
  "tap h-11 rounded-xl border bg-card px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function MiniStepper({
  id,
  value,
  onChange,
  min,
  max,
  step,
  format = String,
}: {
  id: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step: number;
  format?: (n: number) => string;
}) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, Math.round(n / step) * step)));
  return (
    <div className="flex items-center gap-1" role="group" aria-labelledby={id}>
      <Button variant="outline" size="icon" className="tap rounded-xl" onClick={() => set(value - step)} disabled={value <= min} aria-label="Decrease">
        −
      </Button>
      <output id={id} className="numeral w-16 text-center text-xl tabular-nums">
        {format(value)}
      </output>
      <Button variant="outline" size="icon" className="tap rounded-xl" onClick={() => set(value + step)} disabled={value >= max} aria-label="Increase">
        +
      </Button>
    </div>
  );
}

export function SettingsForm({
  profile,
  stages,
  sampleTools,
}: {
  profile: SettingsInput;
  stages: { writing: StageNum; speaking: StageNum };
  sampleTools: boolean;
}) {
  const [p, setP] = useState(profile);
  const [st, setSt] = useState(stages);
  const [, start] = useTransition();
  const { setTheme } = useTheme();
  const [deleteText, setDeleteText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const save = <K extends keyof SettingsInput>(key: K, value: SettingsInput[K]) => {
    const prev = p[key];
    setP((x) => ({ ...x, [key]: value }));
    if (key === "theme") setTheme(value as string);
    start(async () => {
      const res = await saveSettings({ [key]: value } as Partial<SettingsInput>);
      if (res.error) {
        setP((x) => ({ ...x, [key]: prev }));
        toast.error(res.error);
      } else toast.success("Saved.", { duration: 1200 });
    });
  };

  const changeStage = (track: "writing" | "speaking", stage: StageNum) => {
    if (stage === st[track]) return;
    if (!confirm(`Set ${track} to stage ${stage} (${STAGES[stage].name})? Your history stays. New tasks use the new stage from tomorrow.`))
      return;
    setSt((x) => ({ ...x, [track]: stage }));
    start(async () => {
      const res = await overrideStage(track, stage);
      if (res.error) toast.error(res.error);
      else toast.success(`${track === "writing" ? "Writing" : "Speaking"} is now stage ${stage}.`);
    });
  };

  return (
    <div className="pb-8">
      <Section title="Profile">
        <div className="rounded-2xl border bg-card">
          <Row label="Name" htmlFor="name">
            <Input
              id="name"
              defaultValue={p.display_name}
              maxLength={60}
              className="h-11 w-52 rounded-xl"
              onBlur={(e) => e.target.value.trim() && e.target.value !== p.display_name && save("display_name", e.target.value.trim())}
            />
          </Row>
          <Row label="Time zone" hint="Your days and streak follow this clock." htmlFor="tz">
            <div className="flex gap-2">
              <select id="tz" className={cn(selectCls, "w-52")} value={p.timezone} onChange={(e) => save("timezone", e.target.value)}>
                {[...new Set([p.timezone, ...(Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone")])].map(
                  (z) => (
                    <option key={z} value={z}>
                      {z.replaceAll("_", " ")}
                    </option>
                  ),
                )}
              </select>
              <Button
                variant="outline"
                className="tap rounded-xl"
                onClick={() => save("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone)}
              >
                Detect
              </Button>
            </div>
          </Row>
          <Row label="Theme" htmlFor="theme">
            <select id="theme" className={selectCls} value={p.theme} onChange={(e) => save("theme", e.target.value as SettingsInput["theme"])}>
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </Row>
        </div>
      </Section>

      <Section title="Targets">
        <div className="rounded-2xl border bg-card">
          <Row label="IELTS module" htmlFor="module">
            <select id="module" className={selectCls} value={p.ielts_module} onChange={(e) => save("ielts_module", e.target.value as "academic")}>
              <option value="academic">Academic</option>
              <option value="general">General Training</option>
            </select>
          </Row>
          <Row label="Target band" hint="C2 is about 8.5 and above.">
            <MiniStepper id="target-band" value={p.ielts_target} min={6} max={9} step={0.5} format={(n) => n.toFixed(1)} onChange={(v) => save("ielts_target", v)} />
          </Row>
          <Row label="Exam date" hint="Optional." htmlFor="exam">
            <Input id="exam" type="date" className="h-11 w-44 rounded-xl" value={p.exam_date ?? ""} onChange={(e) => save("exam_date", e.target.value || null)} />
          </Row>
          <Row label="Journey length" hint="Hours from B2 to C2. Cambridge suggests about 600.">
            <MiniStepper id="journey" value={p.journey_hours_target} min={100} max={1500} step={50} onChange={(v) => save("journey_hours_target", v)} />
          </Row>
        </div>
      </Section>

      <Section title="Daily plan" description="Changes apply from the next new day. A saved day never changes.">
        <div className="rounded-2xl border bg-card">
          <Row label="Minutes a day" hint="30 to 150.">
            <MiniStepper id="minutes" value={p.daily_minutes} min={30} max={150} step={5} onChange={(v) => save("daily_minutes", v)} />
          </Row>
          <Row label="Rest day" htmlFor="rest">
            <select id="rest" className={selectCls} value={p.rest_weekday} onChange={(e) => save("rest_weekday", Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6, 0].map((w) => (
                <option key={w} value={w}>
                  {WEEKDAYS[w]}
                </option>
              ))}
            </select>
          </Row>
          <Row label="New phrases a day" hint="5 to 20.">
            <MiniStepper id="new-items" value={p.new_items_per_day} min={5} max={20} step={1} onChange={(v) => save("new_items_per_day", v)} />
          </Row>
          <Row label="American accent track" hint="10 minutes of shadowing replaces some listening." htmlFor="accent">
            <Switch id="accent" checked={p.accent_enabled} onCheckedChange={(v) => save("accent_enabled", v)} />
          </Row>
          <Row label="Preferred AI" hint="The main button in every check." htmlFor="ai">
            <select id="ai" className={selectCls} value={p.ai_provider} onChange={(e) => save("ai_provider", e.target.value as "chatgpt")}>
              <option value="chatgpt">ChatGPT</option>
              <option value="claude">Claude</option>
            </select>
          </Row>
        </div>
      </Section>

      <Section title="Stages" description="Stages move up on evidence. Change them here only if they are clearly wrong.">
        <div className="rounded-2xl border bg-card">
          {(["writing", "speaking"] as const).map((track) => (
            <Row key={track} label={track === "writing" ? "Writing stage" : "Speaking stage"} hint={`${STAGES[st[track]].name}: ${STAGES[st[track]].from} to ${STAGES[st[track]].to}`} htmlFor={`stage-${track}`}>
              <select id={`stage-${track}`} className={selectCls} value={st[track]} onChange={(e) => changeStage(track, Number(e.target.value) as StageNum)}>
                {([1, 2, 3, 4] as const).map((s) => (
                  <option key={s} value={s}>
                    {s} · {STAGES[s].name}
                  </option>
                ))}
              </select>
            </Row>
          ))}
        </div>
      </Section>

      <Section title="Your data" description="Private to you. Take it with you at any time.">
        <div className="rounded-2xl border bg-card">
          <Row label="Export everything" hint="All your rows, as one JSON file.">
            <Button asChild variant="outline" className="tap rounded-xl">
              <a href="/api/export?format=json" download>
                <Download /> JSON
              </a>
            </Button>
          </Row>
          <Row label="Export as CSV" hint="One table per file, for spreadsheets." htmlFor="csv-table">
            <div className="flex gap-2">
              <select id="csv-table" className={selectCls} defaultValue="tasks" onChange={(e) => ((document.getElementById("csv-link") as HTMLAnchorElement).href = `/api/export?format=csv&table=${e.target.value}`)}>
                {["tasks", "checks", "submissions", "mistakes", "vocab_cards", "review_log", "input_logs", "grammar_attempts", "ielts_tests", "daily_plans"].map((t) => (
                  <option key={t} value={t}>
                    {t.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
              <Button asChild variant="outline" className="tap rounded-xl">
                <a id="csv-link" href="/api/export?format=csv&table=tasks" download>
                  <Download /> CSV
                </a>
              </Button>
            </div>
          </Row>
          {sampleTools && <SampleDataTools />}
          <Row label="Delete account" hint="Deletes your login and every row. This cannot be undone.">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="destructive" className="tap rounded-xl">
                  <Trash2 /> Delete
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete your account?</DialogTitle>
                  <DialogDescription>
                    Every task, score, text and phrase will be deleted, and you will be signed out. Export your data first if
                    you want to keep it. Type DELETE to confirm.
                  </DialogDescription>
                </DialogHeader>
                <Input aria-label="Type DELETE" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} className="h-11 rounded-xl" />
                {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}
                <DialogFooter>
                  <Button
                    variant="destructive"
                    className="tap rounded-xl"
                    disabled={deleteText.trim().toUpperCase() !== "DELETE"}
                    onClick={() =>
                      start(async () => {
                        const res = await deleteAccount(deleteText);
                        if (res?.error) setDeleteError(res.error);
                      })
                    }
                  >
                    Delete forever
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </Row>
        </div>
      </Section>

      <form action={signOut} className="mt-8">
        <Button variant="outline" type="submit" className="tap h-12 w-full rounded-xl">
          <LogOut /> Sign out
        </Button>
      </form>
    </div>
  );
}
