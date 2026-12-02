"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { motion, useReducedMotion } from "motion/react";
import { AudioLines, Check, ChevronDown, Download, Gauge, Lock, Mic, MicOff, Radio, Square, X } from "lucide-react";
import { CheckFlow } from "@/components/check/check-flow";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { countWords, wordsPerMinute } from "@/lib/domain/text";
import { formatClock, useDraft, useStopwatch } from "@/lib/hooks";
import { buildPrompt, PROVIDERS, providerUrl, type Provider } from "@/lib/prompts";
import { cn } from "@/lib/utils";
import { StepCard } from "./bits";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function getRecognition(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const SELF_CHECKS = [
  { key: "stress", label: "Clear word stress" },
  { key: "rhythm", label: "Steady rhythm" },
  { key: "endings", label: "Word endings pronounced (-s, -ed, -t)" },
  { key: "target", label: "Target sound of the week" },
] as const;

const TINT = "var(--speaking)";
const INK = "text-speaking-ink";
const BARS = [0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5, 0.75, 0.4];

/** A small level meter: still when idle, moving while the microphone is on. Decoration only. */
function LiveBars({ active, flip = false }: { active: boolean; flip?: boolean }) {
  const reduce = useReducedMotion();
  const bars = flip ? [...BARS].reverse() : BARS;
  return (
    <span className="hidden h-9 items-center gap-[5px] min-[400px]:flex" aria-hidden>
      {bars.map((h, i) => (
        <motion.span
          key={i}
          className={cn("h-full w-1 rounded-full", active ? "bg-speaking" : "bg-foreground/15")}
          initial={false}
          animate={active && !reduce ? { scaleY: [0.2, h, 0.3, h * 0.7, 0.2] } : { scaleY: active ? h : 0.22 }}
          transition={active && !reduce ? { duration: 1.2, repeat: Infinity, ease: "easeInOut", delay: i * 0.08 } : { duration: 0.2 }}
        />
      ))}
    </span>
  );
}

export type SpeakingTaskProps = {
  taskId: string;
  prepSeconds: number;
  speakingSeconds: number;
  baseVars: Record<string, string | number | null>;
  defaultProvider: Provider;
  targetSound: string;
};

export function SpeakingTask(p: SpeakingTaskProps) {
  const [notes, setNotes] = useDraft(`ascend:notes:${p.taskId}`);
  const [transcript, setTranscript, { clear }] = useDraft(`ascend:transcript:${p.taskId}`);
  const prep = useStopwatch();
  const talk = useStopwatch();
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [mime, setMime] = useState("audio/webm");
  const [listening, setListening] = useState(false);
  const [checks, setChecks] = useState<Record<string, boolean | null>>({ stress: null, rhythm: null, endings: null, target: null });
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const recog = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setRecognitionSupported(!!getRecognition()); // eslint-disable-line react-hooks/set-state-in-effect
    return () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      recog.current?.stop();
    };
  }, []);
  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  const prepLeft = p.prepSeconds - prep.elapsed;
  useEffect(() => {
    if (prep.running && prepLeft <= 0) prep.pause();
  }, [prep, prepLeft]);

  const words = useMemo(() => countWords(transcript), [transcript]);
  const seconds = talk.elapsed;
  const wpm = wordsPerMinute(words, seconds);

  const startRecognition = () => {
    const R = getRecognition();
    if (!R) return;
    const r = new R();
    r.lang = "en-US";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      let add = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) add += e.results[i][0].transcript;
      if (add.trim()) setTranscript((t) => (t ? `${t.trimEnd()} ${add.trim()}` : add.trim()));
    };
    r.onerror = (ev) => {
      if (ev.error !== "no-speech" && ev.error !== "aborted") toast.error("Live transcript stopped. Use keyboard dictation or paste instead.");
    };
    r.onend = () => setListening(false);
    recog.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const startSpeaking = async (withTranscript: boolean) => {
    prep.pause();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? "";
      const rec = new MediaRecorder(s, type ? { mimeType: type } : undefined);
      setMime(rec.mimeType || type || "audio/webm");
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
        setAudioUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(blob);
        });
        s.getTracks().forEach((t) => t.stop());
      };
      recorder.current = rec;
      rec.start(1000);
      setRecording(true);
      talk.reset();
      talk.start();
      if (withTranscript) startRecognition();
    } catch {
      toast.error("No microphone access. You can still use the timer and type or dictate your answer.");
      talk.reset();
      talk.start();
    }
  };

  const stopSpeaking = () => {
    talk.pause();
    if (recorder.current?.state === "recording") recorder.current.stop();
    recog.current?.stop();
    setRecording(false);
    setListening(false);
  };

  const over = talk.elapsed > p.speakingSeconds;
  const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
  const hasPrep = p.prepSeconds > 0;
  const n = (i: number) => (hasPrep ? i : i - 1);
  const live = recording || talk.running;

  return (
    <div className="grid gap-4 sm:gap-5">
      {hasPrep && (
        <StepCard
          n={1}
          tint={TINT}
          ink={INK}
          title="Plan"
          hint="Write key words, not sentences."
          right={
            <div className="flex items-center gap-2">
              <span className={cn("numeral text-2xl tabular-nums", prepLeft <= 0 && "text-muted-foreground")} aria-live="polite">
                {formatClock(Math.max(0, prepLeft))}
              </span>
              <Button
                variant="outline"
                className="tap rounded-xl px-3.5"
                onClick={prep.running ? prep.pause : () => (prepLeft <= 0 ? (prep.reset(), prep.start()) : prep.start())}
              >
                {prep.running ? "Pause" : prepLeft <= 0 ? "Again" : "Start"}
              </Button>
            </div>
          }
        >
          <div className="meter mb-3 h-1!" aria-hidden>
            <div style={{ width: `${Math.min(100, (prep.elapsed / p.prepSeconds) * 100)}%` }} />
          </div>
          <Textarea
            aria-label="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes…"
            className="min-h-20 rounded-xl bg-muted/30 px-3.5 py-2.5 text-base leading-relaxed md:text-base"
          />
        </StepCard>
      )}

      <StepCard
        n={n(2)}
        tint={TINT}
        ink={INK}
        feature
        title="Speak"
        hint={`Aim for ${formatClock(p.speakingSeconds)}.`}
        right={
          recording ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">
              <span className="size-2 animate-pulse rounded-full bg-destructive" aria-hidden /> Recording
            </span>
          ) : null
        }
      >
        <div className="flex items-center justify-center gap-5">
          <LiveBars active={live} />
          <p className="text-center" aria-live="off">
            <span className={cn("numeral block text-6xl leading-none font-medium tabular-nums sm:text-7xl", over && "text-success")}>{formatClock(talk.elapsed)}</span>
            <span className="mt-1.5 block text-xs text-muted-foreground">
              {over ? "Target reached. Finish your point." : `of ${formatClock(p.speakingSeconds)}`}
            </span>
          </p>
          <LiveBars active={live} flip />
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
          <div
            className={cn("h-full rounded-full transition-[width] duration-300", over ? "bg-success" : "bg-speaking")}
            style={{ width: `${Math.min(100, (talk.elapsed / p.speakingSeconds) * 100)}%` }}
          />
        </div>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {!recording ? (
            <>
              <Button
                size="lg"
                className={cn("tap h-16 rounded-2xl bg-speaking text-base text-on-color shadow-raised hover:bg-speaking/90", !recognitionSupported && "sm:col-span-2")}
                onClick={() => startSpeaking(recognitionSupported)}
              >
                <span className="grid size-9 place-items-center rounded-full bg-black/10">
                  <Mic className="size-5" />
                </span>
                {recognitionSupported ? "Record + live transcript" : "Start recording"}
              </Button>
              {recognitionSupported && (
                <Button size="lg" variant="outline" className="tap h-12 rounded-2xl sm:h-16" onClick={() => startSpeaking(false)}>
                  <Radio /> Record only
                </Button>
              )}
            </>
          ) : (
            <Button size="lg" className="tap h-16 rounded-2xl bg-destructive text-base text-card shadow-raised hover:bg-destructive/90 sm:col-span-2" onClick={stopSpeaking}>
              <span className="grid size-9 place-items-center rounded-full bg-black/15">
                <Square className="size-4 fill-current" />
              </span>
              Stop {listening && "· transcribing"}
            </Button>
          )}
        </div>
        <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
          <Lock className="mr-1 -mt-0.5 inline size-3" aria-hidden />
          Recording stays on this device. Nothing is uploaded.
        </p>
        {audioUrl && !recording && (
          <div className="mt-4 grid gap-2.5 rounded-2xl border bg-card/80 p-3">
            <audio controls src={audioUrl} className="w-full" />
            <Button asChild variant="outline" className="tap justify-self-start rounded-xl">
              <a href={audioUrl} download={`speaking-${new Date().toISOString().slice(0, 10)}.${ext}`}>
                <Download /> Download recording
              </a>
            </Button>
          </div>
        )}
      </StepCard>

      <StepCard
        n={n(3)}
        tint={TINT}
        ink={INK}
        title="Transcript"
        hint={`${recognitionSupported ? "Live transcript fills this box. " : ""}Or tap the microphone on your phone keyboard and say it again, or paste text.`}
      >
        <Textarea
          aria-label="Transcript"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          className="min-h-40 rounded-xl bg-muted/30 px-3.5 py-3 text-base leading-7 md:text-base"
          placeholder="What you said, word for word. Keep the ums and repeats."
          spellCheck={false}
        />
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-muted px-3 py-1.5 text-muted-foreground tabular-nums">
            {words} words · {formatClock(seconds)}
          </span>
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium tabular-nums", wpm != null ? "bg-speaking/12 text-speaking-ink" : "text-muted-foreground")}>
            <Gauge className="size-4" aria-hidden />
            {wpm != null ? `${wpm} words per minute` : "Record to see words per minute"}
          </span>
          {recognitionSupported && !recording && (
            <Button variant="ghost" size="sm" className="tap ml-auto rounded-xl" onClick={() => (listening ? recog.current?.stop() : startRecognition())}>
              {listening ? <MicOff /> : <Mic />} {listening ? "Stop dictation" : "Dictate"}
            </Button>
          )}
        </div>
      </StepCard>

      <StepCard n={n(4)} tint={TINT} ink={INK} title="Listen to yourself" hint="IELTS marks clear speech. Be honest.">
        <ul className="grid divide-y divide-dashed">
          {SELF_CHECKS.map((c) => (
            <li key={c.key} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <span className="text-[15px] leading-snug">{c.key === "target" ? `Target sound: ${p.targetSound}` : c.label}</span>
              <div className="flex shrink-0 gap-1 rounded-xl bg-muted/70 p-1" role="group" aria-label={c.label}>
                {[true, false].map((v) => {
                  const on = checks[c.key] === v;
                  return (
                    <Button
                      key={String(v)}
                      size="sm"
                      variant="ghost"
                      className={cn(
                        "tap h-11 min-w-14 rounded-lg px-2.5",
                        on && v && "bg-success text-card shadow-card hover:bg-success hover:text-card",
                        on && !v && "bg-card text-foreground shadow-card hover:bg-card",
                        !on && "text-muted-foreground",
                      )}
                      aria-pressed={on}
                      onClick={() => setChecks((x) => ({ ...x, [c.key]: v }))}
                    >
                      {on && (v ? <Check strokeWidth={3} aria-hidden /> : <X aria-hidden />)}
                      {v ? "Yes" : "No"}
                    </Button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      </StepCard>

      <CheckFlow
        taskId={p.taskId}
        defaultProvider={p.defaultProvider}
        criteriaKeys={["fluency", "vocabulary", "grammar"]}
        canCheck={words >= 10}
        disabledReason="Add your transcript first (at least 10 words)."
        buildPrompt={() =>
          buildPrompt("speaking_transcript", {
            ...p.baseVars,
            learner_text: transcript.trim(),
            word_count: words,
            seconds,
            wpm: wpm ?? "unknown",
          })
        }
        getSubmission={() => ({
          kind: "speaking",
          text: transcript.trim(),
          word_count: words,
          duration_seconds: seconds || null,
          wpm,
          self_checks: { ...checks, notes: notes || undefined },
        })}
        onSaved={clear}
      />

      <details className="surface group p-4 sm:p-5">
        <summary className="tap flex cursor-pointer list-none items-center gap-3 rounded-xl font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <span className="tint-icon size-9 shrink-0" style={{ "--tint": TINT } as React.CSSProperties}>
            <AudioLines className={cn("size-4", INK)} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">Or practice live in voice mode</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Copy the examiner prompt, open voice mode in {PROVIDERS[p.defaultProvider].name}, and speak. At the end, paste the text reply above with
          &ldquo;Paste AI reply&rdquo;.
        </p>
        <Button
          variant="outline"
          className="tap mt-3 rounded-xl"
          onClick={() => {
            const prompt = buildPrompt("speaking_live", p.baseVars);
            window.open(providerUrl(p.defaultProvider, prompt), "_blank", "noopener");
            navigator.clipboard?.writeText(prompt).then(
              () => toast.success("Copied. Paste it in the chat, then switch on voice mode."),
              () => toast.error("Copy blocked. Open the Library to copy the template."),
            );
          }}
        >
          Copy voice-mode prompt
        </Button>
      </details>
    </div>
  );
}
