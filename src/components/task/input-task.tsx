"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronDown, Clock, ExternalLink, Pause, Play } from "lucide-react";
import { saveInputLog } from "@/app/(app)/task/input-actions";
import { CheckFlow } from "@/components/check/check-flow";
import { Stepper } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { countWords } from "@/lib/domain/text";
import { formatClock, useStopwatch } from "@/lib/hooks";
import { buildPrompt, type Provider } from "@/lib/prompts";
import { cn } from "@/lib/utils";
import { MetaChip, StepCard } from "./bits";

export type SourceView = { id: string; name: string; why: string; url: string; accent: string; level: string; kind: string };

const FIELD = "rounded-xl bg-muted/30 px-3.5 text-base md:text-base";

export function InputTask({
  taskId,
  kind,
  sources,
  estMinutes,
  defaultProvider,
  baseVars,
  logged,
}: {
  taskId: string;
  kind: "listening" | "reading";
  sources: SourceView[];
  estMinutes: number;
  defaultProvider: Provider;
  baseVars: Record<string, string | number | null>;
  logged: { title: string; url: string | null; minutes: number; summary: string | null; noticed: string[] } | null;
}) {
  const router = useRouter();
  const sw = useStopwatch();
  const [picked, setPicked] = useState<SourceView | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [manual, setManual] = useState(estMinutes);
  const [noticed, setNoticed] = useState(["", "", ""]);
  const [addToDeck, setAddToDeck] = useState(true);
  const [summary, setSummary] = useState("");
  const [savedLog, setSavedLog] = useState(logged);
  const [pending, start] = useTransition();
  // Presentation only: a short list first, the full list on request.
  const [showAll, setShowAll] = useState(false);
  const FIRST = 6;
  const shown = showAll ? sources : sources.filter((s, i) => i < FIRST || s.id === picked?.id);

  const minutes = sw.elapsed >= 60 ? Math.round(sw.elapsed / 60) : manual;
  const verb = kind === "listening" ? "listened to" : "read";
  const tint = kind === "listening" ? "var(--listening)" : "var(--reading)";
  const ink = kind === "listening" ? "text-listening-ink" : "text-reading-ink";

  const save = () =>
    start(async () => {
      const r = await saveInputLog({
        taskId,
        kind,
        title: title || picked?.name || "",
        url: url || picked?.url || "",
        sourceId: picked?.id ?? null,
        minutes,
        summary,
        noticed,
        addToDeck,
      });
      if (r.error) return void toast.error(r.error);
      toast.success(r.added ? `Saved. ${r.added} expressions added to your deck.` : "Saved.");
      setSavedLog({ title: title || picked?.name || "", url: url || picked?.url || null, minutes, summary: summary || null, noticed: noticed.filter(Boolean) });
      router.refresh();
    });

  if (savedLog) {
    const words = countWords(savedLog.summary ?? "");
    return (
      <div className="grid gap-4">
        <div className="surface rise p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-success text-card">
              <Check className="size-5" strokeWidth={3} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="eyebrow">Logged · {savedLog.minutes} min</p>
              <p className="mt-1 font-heading text-xl leading-snug font-medium">{savedLog.title}</p>
            </div>
          </div>
          {savedLog.noticed.length > 0 && (
            <div className="mt-4 border-t border-dashed pt-4">
              <p className="eyebrow">Noticed</p>
              <p className="mt-1.5 font-serif text-[16px] leading-relaxed">{savedLog.noticed.join(" · ")}</p>
            </div>
          )}
          {savedLog.summary && <p className="mt-4 max-w-[68ch] border-t border-dashed pt-4 font-serif text-[17px] leading-[1.75]">{savedLog.summary}</p>}
        </div>
        {savedLog.summary && words >= 10 && (
          <CheckFlow
            taskId={taskId}
            defaultProvider={defaultProvider}
            criteriaKeys={["task", "vocabulary", "grammar"]}
            canCheck
            checkLabel="Check my summary (optional)"
            buildPrompt={() =>
              buildPrompt("summary_check", {
                ...baseVars,
                input_kind: verb,
                source_title: savedLog.title,
                source_url: savedLog.url ?? "no link",
                noticed: savedLog.noticed.join("; ") || "none",
                learner_text: savedLog.summary!,
              })
            }
            getSubmission={() => ({ kind: "summary", text: savedLog.summary!, word_count: words })}
          />
        )}
        <Button size="lg" variant="outline" className="tap h-12 rounded-2xl" onClick={() => router.push("/today")}>
          Back to Today
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:gap-5">
      <StepCard
        n={1}
        bare
        tint={tint}
        ink={ink}
        title="Pick something native"
        hint={`Real ${kind === "listening" ? "podcasts and videos" : "articles"} for native speakers. Not learner material.`}
      >
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {shown.map((s) => {
            const on = picked?.id === s.id;
            return (
              <li key={s.id}>
                <div className={cn("surface flex h-full flex-col p-4 transition-colors", on && "border-primary! ring-1 ring-primary")}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium leading-snug">{s.name}</p>
                    {on && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                        <Check className="size-3" strokeWidth={3} aria-hidden /> Picked
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 flex flex-wrap gap-1.5">
                    <MetaChip className="min-h-0 px-2 py-0.5 text-[11px]">{s.level}</MetaChip>
                    {s.accent !== "none" && <MetaChip className="min-h-0 px-2 py-0.5 text-[11px]">{s.accent}</MetaChip>}
                  </p>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{s.why}</p>
                  <Button asChild variant="outline" size="sm" className="tap mt-3 self-start rounded-xl px-3.5">
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        setPicked(s);
                        if (!sw.running && sw.elapsed === 0) sw.start();
                      }}
                    >
                      Open <ExternalLink />
                    </a>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
        {sources.length > FIRST && (
          <Button variant="ghost" className="tap mt-2 w-full rounded-xl text-muted-foreground" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show fewer" : `Show all ${sources.length} sources`}
            <ChevronDown className={cn("transition-transform", showAll && "rotate-180")} aria-hidden />
          </Button>
        )}
      </StepCard>

      <StepCard n={2} tint={tint} ink={ink} title="Log it" hint="What was it, and how long did you spend?">
        <div className="grid gap-3">
          <Input
            aria-label="Title"
            placeholder={picked ? `Episode or article title (${picked.name})` : "Title of the episode or article"}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={cn(FIELD, "h-12")}
          />
          <Input aria-label="Link (optional)" placeholder="Link (optional)" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} className={cn(FIELD, "h-12")} />
          <div className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/40 py-1.5 pr-1.5 pl-4">
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              <Clock className="size-4 text-muted-foreground" aria-hidden /> Stopwatch
            </span>
            <span className="numeral ml-auto text-2xl tabular-nums">{formatClock(sw.elapsed)}</span>
            <Button
              variant={sw.running ? "default" : "outline"}
              size="icon"
              className="tap size-11 rounded-xl"
              onClick={sw.running ? sw.pause : sw.start}
              aria-label={sw.running ? "Pause stopwatch" : "Start stopwatch"}
            >
              {sw.running ? <Pause /> : <Play />}
            </Button>
          </div>
          {sw.elapsed < 60 && (
            <div className="rounded-2xl border border-dashed px-4 py-3.5">
              <p className="mb-3 text-sm text-muted-foreground">Or enter the minutes</p>
              <Stepper label="minutes" value={manual} onChange={setManual} min={1} max={180} step={1} size="md" />
            </div>
          )}
        </div>
      </StepCard>

      <StepCard n={3} tint={tint} ink={ink} title="Three expressions I noticed" hint="Words or phrases you would like to use yourself.">
        <div className="grid gap-2.5">
          {noticed.map((n, i) => (
            <Input
              key={i}
              aria-label={`Expression ${i + 1}`}
              placeholder={["e.g. a sobering reminder", "e.g. to double down on", "e.g. by and large"][i]}
              value={n}
              onChange={(e) => setNoticed((x) => x.map((y, j) => (j === i ? e.target.value : y)))}
              className={cn(FIELD, "h-12 font-serif")}
            />
          ))}
          <label className="tap flex cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox checked={addToDeck} onCheckedChange={(v) => setAddToDeck(!!v)} /> Add them to my deck
          </label>
        </div>
      </StepCard>

      <StepCard n={4} tint={tint} ink={ink} title="Summary (optional)" hint="Three sentences from memory. You can check them with AI after saving.">
        <Textarea
          aria-label="Summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className={cn(FIELD, "min-h-28 py-3 font-serif text-[17px] leading-relaxed md:text-[17px]")}
        />
      </StepCard>

      <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" disabled={pending || !(title || picked)} onClick={save}>
        Save · {minutes} min
      </Button>
    </div>
  );
}
