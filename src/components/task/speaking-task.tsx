"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Mic, MicOff, Radio, Square, Timer } from "lucide-react";
import { CheckFlow } from "@/components/check/check-flow";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { countWords, wordsPerMinute } from "@/lib/domain/text";
import { formatClock, useDraft, useStopwatch } from "@/lib/hooks";
import { buildPrompt, PROVIDERS, providerUrl, type Provider } from "@/lib/prompts";
import { cn } from "@/lib/utils";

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

  return (
    <div className="grid gap-5">
      {p.prepSeconds > 0 && (
        <section className="rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-medium">1. Plan ({p.prepSeconds} seconds)</p>
              <p className="text-sm text-muted-foreground">Write key words, not sentences.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="numeral text-2xl tabular-nums" aria-live="polite">{formatClock(Math.max(0, prepLeft))}</span>
              <Button variant="outline" className="tap rounded-xl" onClick={prep.running ? prep.pause : () => (prepLeft <= 0 ? (prep.reset(), prep.start()) : prep.start())}>
                {prep.running ? "Pause" : prepLeft <= 0 ? "Again" : "Start"}
              </Button>
            </div>
          </div>
          <Textarea aria-label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes…" className="mt-3 min-h-20 rounded-xl" />
        </section>
      )}

      <section className="rounded-2xl border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-medium">{p.prepSeconds > 0 ? "2." : "1."} Speak (aim for {formatClock(p.speakingSeconds)})</p>
            <p className="text-sm text-muted-foreground">Recording stays on this device. Nothing is uploaded.</p>
          </div>
          <span className={cn("numeral flex items-center gap-1 text-3xl tabular-nums", over && "text-success")} aria-live="off">
            <Timer className="size-5 text-muted-foreground" aria-hidden />
            {formatClock(talk.elapsed)}
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className={cn("h-full rounded-full transition-[width]", over ? "bg-success" : "bg-speaking")} style={{ width: `${Math.min(100, (talk.elapsed / p.speakingSeconds) * 100)}%` }} />
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {!recording ? (
            <>
              <Button size="lg" className="tap h-14 rounded-2xl bg-speaking text-on-color hover:bg-speaking/90" onClick={() => startSpeaking(recognitionSupported)}>
                <Mic /> {recognitionSupported ? "Record + live transcript" : "Start recording"}
              </Button>
              {recognitionSupported && (
                <Button size="lg" variant="outline" className="tap h-14 rounded-2xl" onClick={() => startSpeaking(false)}>
                  <Radio /> Record only
                </Button>
              )}
            </>
          ) : (
            <Button size="lg" variant="destructive" className="tap h-14 rounded-2xl sm:col-span-2" onClick={stopSpeaking}>
              <Square /> Stop {listening && "· transcribing"}
            </Button>
          )}
        </div>
        {audioUrl && !recording && (
          <div className="mt-4 grid gap-2">
            <audio controls src={audioUrl} className="w-full" />
            <Button asChild variant="outline" className="tap justify-self-start rounded-xl">
              <a href={audioUrl} download={`speaking-${new Date().toISOString().slice(0, 10)}.${ext}`}>
                <Download /> Download recording
              </a>
            </Button>
          </div>
        )}
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <p className="font-medium">{p.prepSeconds > 0 ? "3." : "2."} Transcript</p>
        <p className="text-sm text-muted-foreground">
          {recognitionSupported ? "Live transcript fills this box. " : ""}Or tap the microphone on your phone keyboard and say it again, or paste text.
        </p>
        <Textarea
          aria-label="Transcript"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          className="mt-3 min-h-40 rounded-xl text-base"
          placeholder="What you said, word for word. Keep the ums and repeats."
          spellCheck={false}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="tabular-nums text-muted-foreground">
            {words} words · {formatClock(seconds)}
          </span>
          <span className="font-medium tabular-nums">
            {wpm != null ? `${wpm} words per minute` : "Record to see words per minute"}
          </span>
          {recognitionSupported && !recording && (
            <Button variant="ghost" size="sm" className="tap" onClick={() => (listening ? recog.current?.stop() : startRecognition())}>
              {listening ? <MicOff /> : <Mic />} {listening ? "Stop dictation" : "Dictate"}
            </Button>
          )}
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <p className="font-medium">{p.prepSeconds > 0 ? "4." : "3."} Listen to yourself</p>
        <p className="text-sm text-muted-foreground">IELTS marks clear speech. Be honest.</p>
        <ul className="mt-3 grid gap-2">
          {SELF_CHECKS.map((c) => (
            <li key={c.key} className="flex items-center justify-between gap-3">
              <span className="text-sm">{c.key === "target" ? `Target sound: ${p.targetSound}` : c.label}</span>
              <div className="flex gap-1" role="group" aria-label={c.label}>
                {[true, false].map((v) => (
                  <Button
                    key={String(v)}
                    size="sm"
                    variant={checks[c.key] === v ? "default" : "outline"}
                    className="tap w-14 rounded-lg"
                    aria-pressed={checks[c.key] === v}
                    onClick={() => setChecks((x) => ({ ...x, [c.key]: v }))}
                  >
                    {v ? "Yes" : "No"}
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>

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

      <details className="rounded-2xl border bg-card p-4">
        <summary className="tap flex cursor-pointer items-center font-medium">Or practice live in voice mode</summary>
        <p className="mt-2 text-sm text-muted-foreground">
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
