"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, Pause, Play } from "lucide-react";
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

export type SourceView = { id: string; name: string; why: string; url: string; accent: string; level: string; kind: string };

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

  const minutes = sw.elapsed >= 60 ? Math.round(sw.elapsed / 60) : manual;
  const verb = kind === "listening" ? "listened to" : "read";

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
        <div className="rounded-2xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Logged · {savedLog.minutes} min</p>
          <p className="mt-1 font-medium">{savedLog.title}</p>
          {savedLog.noticed.length > 0 && <p className="mt-2 text-sm">Noticed: {savedLog.noticed.join(" · ")}</p>}
          {savedLog.summary && <p className="mt-3 font-serif leading-7">{savedLog.summary}</p>}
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
    <div className="grid gap-5">
      <section>
        <h2 className="text-lg font-medium">1. Pick something native</h2>
        <p className="text-sm text-muted-foreground">Real {kind === "listening" ? "podcasts and videos" : "articles"} for native speakers. Not learner material.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {sources.map((s) => (
            <li key={s.id}>
              <div className={cn("flex h-full flex-col rounded-2xl border bg-card p-3", picked?.id === s.id && "ring-1 ring-primary")}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{s.name}</p>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {s.level}
                    {s.accent !== "none" && ` · ${s.accent}`}
                  </span>
                </div>
                <p className="mt-1 flex-1 text-sm text-muted-foreground">{s.why}</p>
                <Button asChild variant="outline" size="sm" className="tap mt-2 self-start rounded-lg">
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
          ))}
        </ul>
      </section>

      <section className="grid gap-3 rounded-2xl border bg-card p-4">
        <h2 className="text-lg font-medium">2. Log it</h2>
        <Input aria-label="Title" placeholder={picked ? `Episode or article title (${picked.name})` : "Title of the episode or article"} value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 rounded-xl" />
        <Input aria-label="Link (optional)" placeholder="Link (optional)" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} className="h-12 rounded-xl" />
        <div className="flex items-center justify-between gap-3 rounded-xl bg-muted/40 px-3 py-2">
          <span className="text-sm">Stopwatch</span>
          <span className="numeral text-2xl tabular-nums">{formatClock(sw.elapsed)}</span>
          <Button variant="outline" size="icon" className="tap rounded-xl" onClick={sw.running ? sw.pause : sw.start} aria-label={sw.running ? "Pause stopwatch" : "Start stopwatch"}>
            {sw.running ? <Pause /> : <Play />}
          </Button>
        </div>
        {sw.elapsed < 60 && (
          <div>
            <p className="mb-2 text-sm text-muted-foreground">Or enter the minutes</p>
            <Stepper label="minutes" value={manual} onChange={setManual} min={1} max={180} step={1} size="md" />
          </div>
        )}
      </section>

      <section className="grid gap-3 rounded-2xl border bg-card p-4">
        <h2 className="text-lg font-medium">3. Three expressions I noticed</h2>
        {noticed.map((n, i) => (
          <Input
            key={i}
            aria-label={`Expression ${i + 1}`}
            placeholder={["e.g. a sobering reminder", "e.g. to double down on", "e.g. by and large"][i]}
            value={n}
            onChange={(e) => setNoticed((x) => x.map((y, j) => (j === i ? e.target.value : y)))}
            className="h-11 rounded-xl"
          />
        ))}
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={addToDeck} onCheckedChange={(v) => setAddToDeck(!!v)} /> Add them to my deck
        </label>
      </section>

      <section className="grid gap-2 rounded-2xl border bg-card p-4">
        <h2 className="text-lg font-medium">4. Summary (optional)</h2>
        <p className="text-sm text-muted-foreground">Three sentences from memory. You can check them with AI after saving.</p>
        <Textarea aria-label="Summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="min-h-24 rounded-xl" />
      </section>

      <Button size="lg" className="tap h-14 rounded-2xl text-base" disabled={pending || !(title || picked)} onClick={save}>
        Save · {minutes} min
      </Button>
    </div>
  );
}
