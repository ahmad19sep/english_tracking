"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, ExternalLink, Mic, Square, Volume2 } from "lucide-react";
import { saveSelfRated } from "@/app/(app)/task/actions";
import { Button } from "@/components/ui/button";
import type { AccentUnit } from "@/content/schemas";
import { formatClock, useStopwatch } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { tintOf } from "./bits";

export const youglish = (w: string) => `https://youglish.com/pronounce/${encodeURIComponent(w.toLowerCase())}/english/us`;

const ACCENT = "var(--accent-track)";

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.85;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

/** Sound of the week: how to make it, words, minimal pairs, shadowing, record and compare, self-rating 1–5. */
export function AccentDrill({ unit, taskId, estMinutes }: { unit: AccentUnit; taskId: string | null; estMinutes: number }) {
  const router = useRouter();
  const sw = useStopwatch();
  const [rec, setRec] = useState(false);
  const [clips, setClips] = useState<string[]>([]);
  const [rating, setRating] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const mr = useRef<MediaRecorder | null>(null);

  useEffect(() => () => clips.forEach((c) => URL.revokeObjectURL(c)), [clips]);

  const record = async () => {
    if (rec) {
      mr.current?.stop();
      setRec(false);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(s);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        setClips((c) => [URL.createObjectURL(new Blob(chunks, { type: r.mimeType })), ...c].slice(0, 5));
        s.getTracks().forEach((t) => t.stop());
      };
      r.start();
      mr.current = r;
      setRec(true);
      if (!sw.running) sw.start();
    } catch {
      toast.error("No microphone access.");
    }
  };

  return (
    <div className="grid gap-6 sm:gap-7">
      <section className="tint p-5 sm:p-6" style={tintOf(ACCENT)}>
        <p className="text-[0.72rem] leading-4 font-semibold tracking-[0.12em] text-accent-track-ink uppercase">How to make it</p>
        <p className="mt-2 font-heading text-xl leading-snug font-medium">{unit.focus}</p>
        <ol className="mt-4 grid gap-2.5">
          {unit.howTo.map((h, i) => (
            <li key={h} className="flex items-start gap-3">
              <span className="numeral mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent-track/15 text-[13px] font-medium text-accent-track-ink" aria-hidden>
                {i + 1}
              </span>
              <span className="text-[16px] leading-relaxed">{h}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-2.5 rounded-xl border bg-card/80 px-3.5 py-2.5 text-sm leading-relaxed">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent-track-ink" aria-hidden />
          <span>
            <span className="font-medium">Common error:</span> {unit.commonError}
          </span>
        </p>
      </section>

      <section>
        <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">Words</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Tap to hear it. Open YouGlish to hear real Americans say it.</p>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {unit.words.map((w) => (
            <li key={w} className="surface lift flex items-stretch overflow-hidden rounded-xl!">
              <button
                type="button"
                className="tap flex min-w-0 flex-1 items-center gap-2 py-2 pl-3 text-left font-serif text-[17px] font-medium outline-none focus-visible:bg-muted"
                onClick={() => speak(w)}
                aria-label={`Hear ${w}`}
              >
                <Volume2 className="size-4 shrink-0 text-accent-track-ink" aria-hidden />
                <span className="truncate">{w}</span>
              </button>
              <a
                href={youglish(w)}
                target="_blank"
                rel="noopener noreferrer"
                className="tap grid w-11 shrink-0 place-items-center border-l text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:bg-muted"
                aria-label={`${w} on YouGlish`}
              >
                <ExternalLink className="size-4" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">Minimal pairs</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">One sound changes the word. Tap each side and listen for it.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {unit.minimalPairs.map(([a, b]) => (
            <li key={a + b} className="surface flex items-center gap-1 rounded-xl! p-1">
              <Button variant="ghost" className="tap h-11 flex-1 rounded-lg font-serif text-[17px]" onClick={() => speak(a)}>
                {a}
              </Button>
              <span className="text-xs font-medium text-muted-foreground" aria-hidden>
                vs
              </span>
              <Button variant="ghost" className="tap h-11 flex-1 rounded-lg font-serif text-[17px]" onClick={() => speak(b)}>
                {b}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-raised p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">Shadow these</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Play, then say it with the same rhythm. Record, and compare.</p>
          </div>
          <span className="numeral shrink-0 rounded-xl bg-muted/70 px-3 py-1.5 text-lg tabular-nums">{formatClock(sw.elapsed)}</span>
        </div>
        <ul className="mt-4 grid gap-3">
          {unit.sentences.map((s) => (
            <li key={s} className="flex items-start gap-3">
              <Button
                variant="outline"
                size="icon"
                className="tap size-11 shrink-0 rounded-full text-accent-track-ink shadow-card"
                onClick={() => (speak(s), !sw.running && sw.start())}
                aria-label="Play sentence"
              >
                <Volume2 className="size-5" />
              </Button>
              <p className="pt-2 font-serif text-[17px] leading-relaxed">{s}</p>
            </li>
          ))}
        </ul>
        <Button
          size="lg"
          className={cn(
            "tap mt-5 h-16 w-full rounded-2xl text-base",
            rec ? "bg-destructive/10 text-destructive hover:bg-destructive/20" : "bg-accent-track text-on-color shadow-raised hover:bg-accent-track/90",
          )}
          onClick={record}
        >
          <span className={cn("grid size-9 place-items-center rounded-full", rec ? "bg-destructive/15" : "bg-black/10")}>
            {rec ? <Square className="size-4 fill-current" /> : <Mic className="size-5" />}
          </span>
          {rec ? "Stop" : "Record myself"}
        </Button>
        {clips.length > 0 && (
          <ul className="mt-3 grid gap-2">
            {clips.map((c, i) => (
              <li key={c} className="rounded-2xl border bg-muted/40 p-2">
                <audio controls src={c} className="w-full" aria-label={`Recording ${clips.length - i}`} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {taskId && (
        <section className="surface p-5 sm:p-6">
          <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">How close was it?</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Compare your recording with the model. Be honest.</p>
          <div className="mt-4 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Self-rating from 1 to 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <Button
                key={n}
                role="radio"
                aria-checked={rating === n}
                variant={rating === n ? "default" : "outline"}
                className={cn("tap numeral h-14 rounded-2xl text-xl", rating === n && "shadow-raised")}
                onClick={() => setRating(n)}
              >
                {n}
              </Button>
            ))}
          </div>
          <p className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>1 = very different</span>
            <span>5 = hard to tell apart</span>
          </p>
          <Button
            size="lg"
            className="tap mt-5 h-14 w-full rounded-2xl text-base"
            disabled={!rating || pending}
            onClick={() =>
              start(async () => {
                const r = await saveSelfRated(taskId, rating!, unit.title, Math.max(1, Math.round(sw.elapsed / 60)) || estMinutes);
                if (r.error) toast.error(r.error);
                else router.push("/today");
              })
            }
          >
            Save rating
          </Button>
        </section>
      )}
    </div>
  );
}
