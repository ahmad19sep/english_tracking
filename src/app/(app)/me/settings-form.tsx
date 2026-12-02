"use client";

import { useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  CalendarClock,
  Database,
  Download,
  LocateFixed,
  LogOut,
  Mic,
  Monitor,
  Moon,
  Mountain,
  PenLine,
  Sun,
  Target,
  Trash2,
  UserRound,
} from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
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
import { fieldCls, Row, Segmented, SelectBox, SettingsCard, Stepper, tileCls } from "./controls";
import { SampleDataTools } from "./sample-data-tools";

const CSV_TABLES = ["tasks", "checks", "submissions", "mistakes", "vocab_cards", "review_log", "input_logs", "grammar_attempts", "ielts_tests", "daily_plans"];

const STAGE_TRACKS = [
  { track: "writing", label: "Writing stage", icon: PenLine, ink: "text-writing-ink", fill: "bg-writing", tint: "var(--writing)" },
  { track: "speaking", label: "Speaking stage", icon: Mic, ink: "text-speaking-ink", fill: "bg-speaking", tint: "var(--speaking)" },
] as const;

/** One width for every field, select and segmented control on a wide card, so both edges of the controls line up. */
const FIELD_W = "w-full @lg:w-72";
const actionBtn = "tap h-11 rounded-xl px-3.5";

export function SettingsForm({
  profile,
  stages,
  sampleTools,
  email,
}: {
  profile: SettingsInput;
  stages: { writing: StageNum; speaking: StageNum };
  sampleTools: boolean;
  email?: string;
}) {
  const [p, setP] = useState(profile);
  const [st, setSt] = useState(stages);
  const [, start] = useTransition();
  const { setTheme } = useTheme();
  const [csvTable, setCsvTable] = useState("tasks");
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

  const zones = [...new Set([p.timezone, ...(Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone")])];

  return (
    <div className="stagger grid gap-5">
      <SettingsCard id="profile" icon={UserRound} title="Profile" description="Your name, your clock and the look of the app.">
        <Row label="Name" htmlFor="name">
          <Input
            id="name"
            defaultValue={p.display_name}
            maxLength={60}
            autoComplete="name"
            enterKeyHint="done"
            className={cn(fieldCls, FIELD_W)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            onBlur={(e) => e.target.value.trim() && e.target.value !== p.display_name && save("display_name", e.target.value.trim())}
          />
        </Row>
        <Row label="Time zone" hint="Your days and streak follow this clock." htmlFor="tz">
          <div className={cn("flex gap-2", FIELD_W)}>
            <SelectBox id="tz" className="flex-1" value={p.timezone} onChange={(e) => save("timezone", e.target.value)}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replaceAll("_", " ")}
                </option>
              ))}
            </SelectBox>
            <Button variant="outline" className={actionBtn} onClick={() => save("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone)}>
              <LocateFixed /> Detect
            </Button>
          </div>
        </Row>
        <Row label="Theme" labelId="theme-label">
          <Segmented
            labelledBy="theme-label"
            className={FIELD_W}
            value={p.theme}
            onChange={(v) => save("theme", v)}
            options={[
              { value: "system", label: "System", icon: Monitor },
              { value: "light", label: "Light", icon: Sun },
              { value: "dark", label: "Dark", icon: Moon },
            ]}
          />
        </Row>
      </SettingsCard>

      <SettingsCard id="targets" icon={Target} title="Targets" description="What you are working toward.">
        <Row label="IELTS module" labelId="module-label">
          <Segmented
            labelledBy="module-label"
            className={FIELD_W}
            value={p.ielts_module}
            onChange={(v) => save("ielts_module", v)}
            options={[
              { value: "academic", label: "Academic" },
              { value: "general", label: "General Training" },
            ]}
          />
        </Row>
        <Row label="Target band" hint="C2 is about 8.5 and above." labelId="target-band-label" layout="inline">
          <Stepper
            labelledBy="target-band-label"
            name="target band"
            value={p.ielts_target}
            min={6}
            max={9}
            step={0.5}
            format={(n) => n.toFixed(1)}
            onChange={(v) => save("ielts_target", v)}
          />
        </Row>
        <Row label="Exam date" hint="Optional." htmlFor="exam">
          <Input id="exam" type="date" className={cn(fieldCls, FIELD_W)} value={p.exam_date ?? ""} onChange={(e) => save("exam_date", e.target.value || null)} />
        </Row>
        <Row label="Journey length" hint="Hours from B2 to C2. Cambridge suggests about 600." labelId="journey-label" layout="inline">
          <Stepper
            labelledBy="journey-label"
            name="journey length"
            value={p.journey_hours_target}
            min={100}
            max={1500}
            step={50}
            onChange={(v) => save("journey_hours_target", v)}
          />
        </Row>
      </SettingsCard>

      <SettingsCard id="daily-plan" icon={CalendarClock} title="Daily plan" description="Changes apply from the next new day. A saved day never changes.">
        <Row label="Minutes a day" hint="30 to 150." labelId="minutes-label" layout="inline">
          <Stepper labelledBy="minutes-label" name="minutes a day" value={p.daily_minutes} min={30} max={150} step={5} onChange={(v) => save("daily_minutes", v)} />
        </Row>
        <Row label="Rest day" htmlFor="rest">
          <SelectBox id="rest" className={FIELD_W} value={p.rest_weekday} onChange={(e) => save("rest_weekday", Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 0].map((w) => (
              <option key={w} value={w}>
                {WEEKDAYS[w]}
              </option>
            ))}
          </SelectBox>
        </Row>
        <Row label="New phrases a day" hint="5 to 20." labelId="new-items-label" layout="inline">
          <Stepper labelledBy="new-items-label" name="new phrases a day" value={p.new_items_per_day} min={5} max={20} step={1} onChange={(v) => save("new_items_per_day", v)} />
        </Row>
        <Row label="American accent track" hint="10 minutes of shadowing replaces some listening." htmlFor="accent" layout="inline">
          <Switch
            id="accent"
            className="mr-1 origin-right scale-[1.35] after:-inset-y-3"
            checked={p.accent_enabled}
            onCheckedChange={(v) => save("accent_enabled", v)}
          />
        </Row>
        <Row label="Preferred AI" hint="The main button in every check." labelId="ai-label">
          <Segmented
            labelledBy="ai-label"
            className={FIELD_W}
            value={p.ai_provider}
            onChange={(v) => save("ai_provider", v)}
            options={[
              { value: "chatgpt", label: "ChatGPT" },
              { value: "claude", label: "Claude" },
            ]}
          />
        </Row>
      </SettingsCard>

      <SettingsCard id="stages" icon={Mountain} title="Stages" description="Stages move up on evidence. Change them here only if they are clearly wrong.">
        {STAGE_TRACKS.map(({ track, label, icon: Icon, ink, fill, tint }) => (
          <Row
            key={track}
            label={label}
            htmlFor={`stage-${track}`}
            leading={
              <span className={cn("tint-icon size-10 shrink-0 self-start", tileCls)} style={{ "--tint": tint } as React.CSSProperties} aria-hidden>
                <Icon className={cn("size-5", ink)} />
              </span>
            }
            hint={
              <>
                {STAGES[st[track]].name}: {STAGES[st[track]].from} to {STAGES[st[track]].to}
                <span className="mt-2 flex gap-1" aria-hidden>
                  {([1, 2, 3, 4] as const).map((s) => (
                    <span key={s} className={cn("h-1.5 w-7 rounded-full", s <= st[track] ? fill : "bg-foreground/10")} />
                  ))}
                </span>
              </>
            }
          >
            <SelectBox id={`stage-${track}`} className={FIELD_W} value={st[track]} onChange={(e) => changeStage(track, Number(e.target.value) as StageNum)}>
              {([1, 2, 3, 4] as const).map((s) => (
                <option key={s} value={s}>
                  {s} · {STAGES[s].name}
                </option>
              ))}
            </SelectBox>
          </Row>
        ))}
      </SettingsCard>

      <SettingsCard id="data" icon={Database} title="Your data" description="Private to you. Take it with you at any time.">
        <Row label="Export everything" hint="All your rows, as one JSON file." layout="inline">
          <Button asChild variant="outline" className={actionBtn}>
            <a href="/api/export?format=json" download>
              <Download /> JSON
            </a>
          </Button>
        </Row>
        <Row label="Export as CSV" hint="One table per file, for spreadsheets." htmlFor="csv-table">
          <div className={cn("flex gap-2", FIELD_W)}>
            <SelectBox id="csv-table" className="flex-1" value={csvTable} onChange={(e) => setCsvTable(e.target.value)}>
              {CSV_TABLES.map((t) => (
                <option key={t} value={t}>
                  {t.replaceAll("_", " ")}
                </option>
              ))}
            </SelectBox>
            <Button asChild variant="outline" className={actionBtn}>
              <a id="csv-link" href={`/api/export?format=csv&table=${csvTable}`} download>
                <Download /> CSV
              </a>
            </Button>
          </div>
        </Row>
        {sampleTools && <SampleDataTools />}
      </SettingsCard>

      <section
        aria-label="Delete account"
        className="surface @container"
        style={{ borderColor: "color-mix(in srgb, var(--destructive) 42%, var(--border))" }}
      >
        <Row label="Delete account" hint="Deletes your login and every row. This cannot be undone." layout="inline">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive" className={actionBtn}>
                <Trash2 /> Delete
              </Button>
            </DialogTrigger>
            <DialogContent className="gap-5 rounded-2xl p-5">
              <DialogHeader className="gap-3">
                <span className="grid size-11 place-items-center rounded-[1.05rem] bg-destructive/10 text-destructive" aria-hidden>
                  <Trash2 className="size-5" />
                </span>
                <DialogTitle className="text-xl">Delete your account?</DialogTitle>
                <DialogDescription className="leading-relaxed">
                  Every task, score, text and phrase will be deleted, and you will be signed out. Export your data first if
                  you want to keep it. Type DELETE to confirm.
                </DialogDescription>
              </DialogHeader>
              <Input
                aria-label="Type DELETE"
                placeholder="DELETE"
                autoComplete="off"
                autoCapitalize="characters"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                className={fieldCls}
              />
              {deleteError && <p role="alert" className="text-sm text-destructive">{deleteError}</p>}
              <DialogFooter className="-mx-5 -mb-5 rounded-b-2xl p-5">
                <DialogClose asChild>
                  <Button variant="outline" className={actionBtn}>
                    Keep my account
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  className={actionBtn}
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
      </section>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-1 pt-1">
        {email && (
          <p className="min-w-0 max-w-full text-sm text-muted-foreground">
            Signed in as <span className="block truncate font-medium text-foreground">{email}</span>
          </p>
        )}
        <form action={signOut} className="w-full sm:w-auto">
          <Button variant="outline" type="submit" className="tap h-12 w-full rounded-xl px-5 sm:w-auto">
            <LogOut /> Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}
