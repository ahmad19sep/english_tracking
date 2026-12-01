"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, Mic, Square, Volume2 } from "lucide-react";
import { saveSelfRated } from "@/app/(app)/task/actions";
import { Button } from "@/components/ui/button";
import type { AccentUnit } from "@/content/schemas";
import { formatClock, useStopwatch } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export const youglish = (w: string) => `https://youglish.com/pronounce/${encodeURIComponent(w.toLowerCase())}/english/us`;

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
    <div className="grid gap-5">
      <section className="rounded-2xl border bg-card p-5">
        <p className="text-sm font-medium text-accent-track-ink">{unit.focus}</p>
        <ol className="mt-3 grid list-decimal gap-1.5 pl-5">
          {unit.howTo.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ol>
        <p className="mt-3 rounded-xl bg-accent-track/10 px-3 py-2 text-sm">
          <span className="font-medium">Common error:</span> {unit.commonError}
        </p>
      </section>

      <section>
        <h2 className="text-lg font-medium">Words</h2>
        <p className="text-sm text-muted-foreground">Tap to hear it. Open YouGlish to hear real Americans say it.</p>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {unit.words.map((w) => (
            <li key={w} className="flex items-center justify-between gap-1 rounded-xl border bg-card pl-3">
              <button type="button" className="tap flex-1 text-left font-medium" onClick={() => speak(w)} aria-label={`Hear ${w}`}>
                {w}
              </button>
              <a href={youglish(w)} target="_blank" rel="noopener noreferrer" className="tap grid place-items-center text-muted-foreground" aria-label={`${w} on YouGlish`}>
                <ExternalLink className="size-4" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-medium">Minimal pairs</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {unit.minimalPairs.map(([a, b]) => (
            <li key={a + b} className="flex items-center gap-2 rounded-xl border bg-card p-2">
              <Button variant="ghost" className="tap flex-1 rounded-lg" onClick={() => speak(a)}>
                {a}
              </Button>
              <span className="text-muted-foreground">·</span>
              <Button variant="ghost" className="tap flex-1 rounded-lg" onClick={() => speak(b)}>
                {b}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Shadow these</h2>
          <span className="numeral tabular-nums">{formatClock(sw.elapsed)}</span>
        </div>
        <p className="text-sm text-muted-foreground">Play, then say it with the same rhythm. Record, and compare.</p>
        <ul className="mt-3 grid gap-2">
          {unit.sentences.map((s) => (
            <li key={s} className="flex items-start gap-2">
              <Button variant="outline" size="icon" className="tap shrink-0 rounded-xl" onClick={() => (speak(s), !sw.running && sw.start())} aria-label="Play sentence">
                <Volume2 />
              </Button>
              <p className="pt-2 font-serif text-[17px] leading-relaxed">{s}</p>
            </li>
          ))}
        </ul>
        <Button size="lg" className={cn("tap mt-4 h-14 w-full rounded-2xl", rec ? "bg-destructive/10 text-destructive hover:bg-destructive/20" : "bg-accent-track text-on-color hover:bg-accent-track/90")} onClick={record}>
          {rec ? <Square /> : <Mic />} {rec ? "Stop" : "Record myself"}
        </Button>
        {clips.length > 0 && (
          <ul className="mt-3 grid gap-2">
            {clips.map((c, i) => (
              <li key={c}>
                <audio controls src={c} className="w-full" aria-label={`Recording ${clips.length - i}`} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {taskId && (
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="text-lg font-medium">How close was it?</h2>
          <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Self-rating from 1 to 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <Button key={n} role="radio" aria-checked={rating === n} variant={rating === n ? "default" : "outline"} className="tap h-14 rounded-2xl text-lg" onClick={() => setRating(n)}>
                {n}
              </Button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">1 = very different · 5 = hard to tell apart</p>
          <Button
            size="lg"
            className="tap mt-4 h-14 w-full rounded-2xl"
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
