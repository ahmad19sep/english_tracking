"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Eye, EyeOff, Info, Pause, Play, RotateCcw, Square, Volume2, X } from "lucide-react";
import { saveInputLog } from "@/app/(app)/task/input-actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { ListeningItem } from "@/content/schemas";
import { looksSame } from "@/lib/domain/answers";
import { useStopwatch } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { GlossaryTerm } from "./glossary-term";
import { Quiz } from "./quiz";

const FEMALE = /female|samantha|victoria|karen|moira|tessa|zira|aria|jenny|michelle|ava|allison|susan|joanna|salli|kendra|kimberly|ivy|emma|google us english/i;
const MALE = /male|alex|fred|daniel|david|guy|mark|tom|aaron|matthew|justin|joey|eric|christopher|roger|davis|tony/i;

function pickVoices(speakers: ListeningItem["speakers"]): Record<string, { voice: SpeechSynthesisVoice | null; pitch: number }> {
  const all = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis.getVoices() : [];
  const us = all.filter((v) => v.lang === "en-US" || v.lang === "en_US");
  const pool = us.length ? us : all.filter((v) => v.lang.startsWith("en"));
  const female = pool.filter((v) => FEMALE.test(v.name) && !/\bmale\b/i.test(v.name.replace(/female/i, "")));
  const male = pool.filter((v) => MALE.test(v.name) && !/female/i.test(v.name));
  const out: Record<string, { voice: SpeechSynthesisVoice | null; pitch: number }> = {};
  let fi = 0;
  let mi = 0;
  for (const s of speakers) {
    const list = s.voice === "female" ? female : male;
    const v = list.length ? list[(s.voice === "female" ? fi++ : mi++) % list.length] : pool[0] ?? null;
    // If we could not find a matching voice, nudge the pitch so speakers still sound different.
    const matched = list.length > 0;
    out[s.id] = { voice: v, pitch: matched ? 1 : s.voice === "female" ? 1.15 : 0.85 };
  }
  return out;
}

/** In-app listening, spoken by the device's built-in American English voices. */
export function ListeningPlayer({ item, taskId, logged }: { item: ListeningItem; taskId: string | null; logged: { minutes: number; quiz_correct: number | null } | null }) {
  const router = useRouter();
  const sw = useStopwatch();
  const [supported, setSupported] = useState(true);
  const [voices, setVoices] = useState<ReturnType<typeof pickVoices>>({});
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState<number | null>(null);
  const [rate, setRate] = useState(1);
  const [showText, setShowText] = useState(false);
  const [plays, setPlays] = useState(0);
  const [quizScore, setQuizScore] = useState<number | null>(logged?.quiz_correct ?? null);
  const [dict, setDict] = useState(["", "", ""]);
  const [dictChecked, setDictChecked] = useState(false);
  const [addToDeck, setAddToDeck] = useState(true);
  const [saved, setSaved] = useState(!!logged);
  const [pending, start] = useTransition();
  const stopRef = useRef(false);
  const speakerName = Object.fromEntries(item.speakers.map((s) => [s.id, s.name]));

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setSupported(false); // eslint-disable-line react-hooks/set-state-in-effect
      return;
    }
    const load = () => setVoices(pickVoices(item.speakers));
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, [item.speakers]);

  const say = useCallback(
    (text: string, speaker: string, r = rate) =>
      new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(text);
        const v = voices[speaker];
        if (v?.voice) u.voice = v.voice;
        u.lang = "en-US";
        u.pitch = v?.pitch ?? 1;
        u.rate = r;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        window.speechSynthesis.speak(u);
      }),
    [voices, rate],
  );

  const playAll = async (from = 0) => {
    window.speechSynthesis.cancel();
    stopRef.current = false;
    setPlaying(true);
    if (!sw.running) sw.start();
    for (let i = from; i < item.lines.length; i++) {
      if (stopRef.current) break;
      setLine(i);
      await say(item.lines[i].text, item.lines[i].speaker);
      await new Promise((r) => setTimeout(r, 250));
    }
    setPlaying(false);
    setLine(null);
    if (!stopRef.current) setPlays((p) => p + 1);
  };
  const stop = () => {
    stopRef.current = true;
    window.speechSynthesis.cancel();
    setPlaying(false);
    setLine(null);
  };

  const dictCorrect = item.dictation.filter((d, i) => looksSame(dict[i], d)).length;
  const save = () =>
    start(async () => {
      sw.pause();
      const r = await saveInputLog({
        taskId,
        kind: "listening",
        title: item.title,
        url: "",
        sourceId: item.id,
        minutes: Math.max(1, Math.round(sw.elapsed / 60)),
        noticed: addToDeck ? item.glossary.slice(0, 3).map((g) => g.phrase) : [],
        addToDeck,
        quizCorrect: quizScore ?? undefined,
        quizTotal: item.questions.length,
        dictationCorrect: dictChecked ? dictCorrect : undefined,
      });
      if (r.error) return void toast.error(r.error);
      toast.success("Listening saved.");
      setSaved(true);
      router.refresh();
    });

  if (!supported) {
    return <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">This browser cannot speak text aloud. Try Chrome, Edge or Safari, or use a podcast from the Library today.</p>;
  }

  return (
    <div className="grid gap-5">
      <p className="flex gap-2 rounded-2xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Voices are your device&apos;s built-in American English speech, not recordings of real people. On other days, real podcasts give you native audio.
      </p>

      <section className="rounded-2xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">{item.setting}</p>
        <p className="mt-1 text-sm">
          {item.speakers.map((s) => `${s.name} (${s.role})`).join(" · ")}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {!playing ? (
            <Button size="lg" className="tap h-12 rounded-2xl bg-listening text-on-color hover:bg-listening/90" onClick={() => playAll(0)}>
              <Play /> {plays ? "Play again" : "Play"}
            </Button>
          ) : (
            <Button size="lg" variant="outline" className="tap h-12 rounded-2xl" onClick={stop}>
              <Square /> Stop
            </Button>
          )}
          <div className="flex rounded-xl border p-0.5" role="group" aria-label="Speed">
            {[0.8, 1, 1.2].map((r) => (
              <button key={r} type="button" aria-pressed={rate === r} onClick={() => setRate(r)} className={cn("tap rounded-lg px-3 text-sm", rate === r && "bg-primary text-primary-foreground")}>
                {r}×
              </button>
            ))}
          </div>
          <Button variant="ghost" className="tap rounded-xl" onClick={() => setShowText((v) => !v)} aria-expanded={showText}>
            {showText ? <EyeOff /> : <Eye />} {showText ? "Hide transcript" : "Show transcript"}
          </Button>
        </div>
        {!showText && <p className="mt-3 text-xs text-muted-foreground">Listen once without the text first, like a real test.</p>}
        {showText && (
          <ol className="mt-4 grid gap-2">
            {item.lines.map((l, i) => (
              <li key={i} className={cn("flex gap-2 rounded-xl px-2 py-1.5 transition-colors", line === i && "bg-listening/15")}>
                <Button variant="ghost" size="icon" className="tap shrink-0" aria-label={`Replay line ${i + 1}`} onClick={() => (window.speechSynthesis.cancel(), say(l.text, l.speaker))}>
                  <Volume2 />
                </Button>
                <p className="pt-2">
                  {item.speakers.length > 1 && <span className="font-medium">{speakerName[l.speaker]}: </span>}
                  {l.text}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {showText && (
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="font-medium">Useful phrases</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {item.glossary.map((g) => (
              <li key={g.phrase} className="text-sm">
                <GlossaryTerm text={g.phrase} phrase={g.phrase} meaning={g.meaning} vocabId={g.vocabId} source={item.title} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {!saved && (
        <>
          <section className="grid gap-3">
            <h2 className="text-xl font-medium">Questions</h2>
            {quizScore == null ? <Quiz questions={item.questions} onDone={setQuizScore} /> : <p className="font-medium">Quiz: {quizScore} of {item.questions.length}.</p>}
          </section>

          <section className="grid gap-3 rounded-2xl border bg-card p-4">
            <h2 className="text-xl font-medium">Dictation</h2>
            <p className="text-sm text-muted-foreground">Play each sentence, then type exactly what you hear.</p>
            {item.dictation.map((d, i) => {
              const ok = dictChecked && looksSame(dict[i], d);
              return (
                <div key={i} className="grid gap-1.5">
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" className="tap shrink-0 rounded-xl" aria-label={`Play sentence ${i + 1}`} onClick={() => (window.speechSynthesis.cancel(), say(d, item.lines.find((l) => l.text.includes(d))?.speaker ?? item.speakers[0].id, 0.9))}>
                      <Volume2 />
                    </Button>
                    <Input aria-label={`Sentence ${i + 1}`} value={dict[i]} disabled={dictChecked} onChange={(e) => setDict((x) => x.map((y, j) => (j === i ? e.target.value : y)))} className="h-11 rounded-xl" autoCapitalize="sentences" />
                  </div>
                  {dictChecked && (
                    <p className={cn("flex items-start gap-1.5 text-sm", ok ? "text-success" : "text-muted-foreground")}>
                      {ok ? <Check className="mt-0.5 size-4 shrink-0" /> : <X className="mt-0.5 size-4 shrink-0 text-destructive" />}
                      {ok ? "Correct." : d}
                    </p>
                  )}
                </div>
              );
            })}
            {!dictChecked ? (
              <Button variant="outline" className="tap rounded-xl" disabled={dict.every((d) => !d.trim())} onClick={() => setDictChecked(true)}>
                Check dictation
              </Button>
            ) : (
              <p role="status" className="font-medium">
                {dictCorrect} of 3 exactly right.
              </p>
            )}
          </section>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={addToDeck} onCheckedChange={(v) => setAddToDeck(!!v)} /> Add 3 useful phrases to my deck
          </label>
          <Button size="lg" className="tap h-14 rounded-2xl text-base" disabled={pending || plays === 0 || quizScore == null} onClick={save}>
            Save listening
          </Button>
          {(plays === 0 || quizScore == null) && <p className="-mt-3 text-center text-xs text-muted-foreground">Listen once and answer the questions to save.</p>}
        </>
      )}

      {saved && (
        <div className="grid gap-3 rounded-2xl border bg-card p-5 text-center">
          <p className="font-medium">Listening saved.</p>
          <div className="flex justify-center gap-2">
            <Button variant="outline" className="tap rounded-xl" onClick={() => playAll(0)}>
              <RotateCcw /> Listen again
            </Button>
            <Button className="tap rounded-xl" onClick={() => router.push(taskId ? "/today" : "/listen")}>
              {taskId ? "Back to Today" : "More listening"}
            </Button>
          </div>
        </div>
      )}
      {playing && (
        <Button variant="ghost" className="tap fixed right-4 bottom-24 z-30 rounded-full bg-card shadow-lg md:bottom-6" onClick={stop} aria-label="Stop audio">
          <Pause /> Stop
        </Button>
      )}
    </div>
  );
}
