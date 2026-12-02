"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, Captions, CaptionsOff, Check, Circle, Gauge, Info, Keyboard, Languages, Play, RotateCcw, Square, Volume2, X } from "lucide-react";
import { saveInputLog } from "@/app/(app)/task/input-actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { ListeningItem } from "@/content/schemas";
import { looksSame } from "@/lib/domain/answers";
import { useStopwatch } from "@/lib/hooks";
import { cn, plural } from "@/lib/utils";
import { GlossaryTerm } from "./glossary-term";
import { Quiz } from "./quiz";
import { SavedCard } from "./saved-card";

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

const BARS = 44;
const LISTENING_TINT = { "--tint": "var(--listening)" } as React.CSSProperties;
/** Avatar fills on the dark player, one per speaker. */
const AVATAR = ["bg-listening text-on-color", "bg-hero-foreground text-on-color", "bg-hero-foreground/25 text-hero-foreground"];
/** Transcript bubbles, one look per speaker. */
const BUBBLE = ["bg-listening/14", "bg-muted", "border bg-card"];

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
  const transcriptRef = useRef<HTMLOListElement>(null);
  const speakerName = Object.fromEntries(item.speakers.map((s) => [s.id, s.name]));
  const speakerIndex = Object.fromEntries(item.speakers.map((s, i) => [s.id, i]));
  // A fixed wave shape per piece, so it looks the same every time.
  const wave = useMemo(() => {
    const seed = [...item.id].reduce((n, c) => n + c.charCodeAt(0), 0);
    return Array.from({ length: BARS }, (_, i) => Math.round(26 + 46 * Math.abs(Math.sin(i * 0.61 + seed)) + 28 * Math.abs(Math.sin(i * 1.93 + seed * 0.7))));
  }, [item.id]);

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

  // While the transcript is on screen, keep the line being spoken in view.
  useEffect(() => {
    const list = transcriptRef.current;
    if (line == null || !showText || !list) return;
    const r = list.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    list.children[line]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [line, showText]);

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
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed bg-card/60 px-6 py-12 text-center">
        <span className="tint-icon size-14" style={LISTENING_TINT}>
          <Volume2 className="size-6 text-listening-ink" aria-hidden />
        </span>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">This browser cannot speak text aloud. Try Chrome, Edge or Safari, or use a podcast from the Library today.</p>
      </div>
    );
  }

  const total = item.lines.length;
  const progress = playing && line != null ? (line + 1) / total : plays > 0 ? 1 : 0;
  const speakingNow = playing && line != null ? item.lines[line].speaker : null;
  const multi = item.speakers.length > 1;
  const heardOnce = plays > 0;
  const answered = quizScore != null;

  return (
    <div className="grid gap-5">
      <style>{"@keyframes ascend-eq{0%,100%{transform:scaleY(.5)}50%{transform:scaleY(1)}}"}</style>

      <section aria-label="Player" className="hero p-5 sm:p-7">
        <p className="eyebrow">
          {item.kind === "dialogue" ? "Dialogue" : "Talk"} · {plural(item.speakers.length, "speaker")} · {total} lines
        </p>
        <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-pretty text-hero-foreground/90">{item.setting}</p>

        <ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="Speakers">
          {item.speakers.map((s, i) => (
            <li
              key={s.id}
              className={cn(
                "flex min-w-0 items-center gap-3 rounded-2xl border px-2.5 py-2 transition-colors",
                speakingNow === s.id ? "border-listening bg-listening/18" : "border-hero-foreground/10 bg-hero-foreground/6",
              )}
            >
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-full font-heading text-base font-medium", AVATAR[i % AVATAR.length])} aria-hidden>
                {s.name.charAt(0)}
              </span>
              <span className="min-w-0">
                <span className="block text-sm leading-tight font-medium">{s.name}</span>
                <span className="block truncate text-xs text-hero-muted">{s.role}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex h-14 items-center gap-[2px] sm:h-16 sm:gap-[3px]" aria-hidden>
          {wave.map((h, i) => {
            const on = i / BARS < progress;
            return (
              <span
                key={i}
                className={cn("block flex-1 origin-center rounded-full transition-colors duration-300", on ? "bg-listening" : "bg-hero-foreground/20")}
                style={{ height: `${h}%`, animation: playing ? `ascend-eq ${0.9 + (i % 5) * 0.12}s ease-in-out ${(i % 7) * -0.13}s infinite` : undefined }}
              />
            );
          })}
        </div>

        <div className="mt-5 flex items-center gap-4">
          {!playing ? (
            <button
              type="button"
              onClick={() => playAll(0)}
              className="grid size-16 shrink-0 place-items-center rounded-full bg-listening text-on-color shadow-float outline-none transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-listening/50 active:scale-95 sm:size-[4.5rem]"
            >
              <Play className="ml-1 size-7 fill-current" aria-hidden />
              <span className="sr-only">{heardOnce ? "Play again" : "Play"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stop}
              className="grid size-16 shrink-0 place-items-center rounded-full bg-hero-foreground text-on-color shadow-float outline-none transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-hero-foreground/50 active:scale-95 sm:size-[4.5rem]"
            >
              <Square className="size-6 fill-current" aria-hidden />
              <span className="sr-only">Stop</span>
            </button>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-heading text-[1.35rem] leading-tight font-medium tabular-nums">
              {playing && line != null ? `Line ${line + 1} of ${total}` : heardOnce ? `Played ${plural(plays, "time")}` : "Press play to listen"}
            </p>
            <p className="mt-1 text-sm leading-snug text-hero-muted">
              {playing && line != null
                ? multi
                  ? `${speakerName[item.lines[line].speaker]} is speaking.`
                  : "Listening now."
                : showText
                  ? "Follow the script, then try again without it."
                  : "Listen once without the text first, like a real test."}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-hero-foreground/10 pt-4">
          <div className="flex items-center gap-2.5">
            <Gauge className="size-4 text-hero-muted" aria-hidden />
            <div className="flex rounded-full bg-hero-foreground/10 p-1" role="group" aria-label="Speed">
              {[0.8, 1, 1.2].map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={rate === r}
                  onClick={() => setRate(r)}
                  className={cn(
                    "tap rounded-full px-3.5 text-sm font-medium tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-hero-foreground/50",
                    rate === r ? "bg-hero-foreground text-on-color shadow-card" : "text-hero-foreground/85 hover:bg-hero-foreground/10",
                  )}
                >
                  {r}×
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowText((v) => !v)}
            aria-expanded={showText}
            className={cn(
              "tap inline-flex items-center gap-2 rounded-full border px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-hero-foreground/50",
              showText ? "border-hero-foreground bg-hero-foreground text-on-color" : "border-hero-foreground/25 text-hero-foreground hover:bg-hero-foreground/10",
            )}
          >
            {showText ? <CaptionsOff className="size-4" aria-hidden /> : <Captions className="size-4" aria-hidden />}
            {showText ? "Hide transcript" : "Show transcript"}
          </button>
        </div>
      </section>

      <p className="-mt-2 flex gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>Voices are your device&apos;s built-in American English speech, not recordings of real people. On other days, real podcasts give you native audio.</span>
      </p>

      {showText && (
        <section aria-label="Transcript" className="surface rise p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-lg leading-tight font-medium">Transcript</h2>
            <p className="text-xs text-muted-foreground">Tap the speaker icon to hear a line again.</p>
          </div>
          <ol ref={transcriptRef} className="mt-4 grid gap-2.5">
            {item.lines.map((l, i) => {
              const si = speakerIndex[l.speaker] ?? 0;
              const right = multi && si % 2 === 1;
              const current = line === i;
              const showName = multi && (i === 0 || item.lines[i - 1].speaker !== l.speaker);
              return (
                <li key={i} className={cn("flex scroll-my-28 items-end gap-2", right && "flex-row-reverse")}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "tap size-11 shrink-0 rounded-full border-border bg-card text-muted-foreground shadow-card hover:text-foreground dark:bg-card",
                      current && "border-listening bg-listening text-on-color hover:bg-listening hover:text-on-color dark:bg-listening dark:hover:bg-listening",
                    )}
                    aria-label={`Replay line ${i + 1}`}
                    onClick={() => (window.speechSynthesis.cancel(), say(l.text, l.speaker))}
                  >
                    <Volume2 />
                  </Button>
                  <div className={cn("min-w-0 max-w-[78%] sm:max-w-[72%]", right && "text-right")}>
                    {showName && <p className={cn("mb-1 px-1.5 text-xs font-semibold", si === 0 ? "text-listening-ink" : "text-muted-foreground")}>{speakerName[l.speaker]}</p>}
                    <p
                      className={cn(
                        "inline-block rounded-2xl px-3.5 py-2.5 text-left text-[15px] leading-relaxed text-pretty transition-shadow",
                        BUBBLE[si % BUBBLE.length],
                        right ? "rounded-br-md" : "rounded-bl-md",
                        current && "shadow-card ring-2 ring-listening",
                      )}
                    >
                      {l.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 border-t pt-4">
            <div className="flex items-center gap-2.5">
              <Languages className="size-4 text-vocabulary-ink" aria-hidden />
              <h2 className="text-base leading-tight font-medium">Useful phrases</h2>
            </div>
            <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2.5 font-serif text-[1.02rem]">
              {item.glossary.map((g) => (
                <li key={g.phrase}>
                  <GlossaryTerm text={g.phrase} phrase={g.phrase} meaning={g.meaning} vocabId={g.vocabId} source={item.title} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {!saved && (
        <>
          <section className="mt-3 grid gap-4">
            <div>
              <p className="eyebrow">After listening</p>
              <h2 className="mt-1 text-[1.45rem] leading-tight font-medium tracking-tight">Questions</h2>
            </div>
            <Quiz questions={item.questions} onDone={setQuizScore} />
          </section>

          <section className="surface mt-3 grid gap-4 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="tint-icon size-10 shrink-0" style={LISTENING_TINT}>
                <Keyboard className="size-5 text-listening-ink" aria-hidden />
              </span>
              <div>
                <h2 className="text-lg leading-tight font-medium">Dictation</h2>
                <p className="text-sm text-muted-foreground">Play each sentence, then type exactly what you hear.</p>
              </div>
            </div>
            <div className="grid gap-3">
              {item.dictation.map((d, i) => {
                const ok = dictChecked && looksSame(dict[i], d);
                return (
                  <div key={i} className="grid gap-1.5">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="tap size-12 shrink-0 rounded-full border-listening/40 bg-listening/12 text-listening-ink hover:bg-listening/20 hover:text-listening-ink dark:border-listening/40 dark:bg-listening/12 dark:hover:bg-listening/20"
                        aria-label={`Play sentence ${i + 1}`}
                        onClick={() => (window.speechSynthesis.cancel(), say(d, item.lines.find((l) => l.text.includes(d))?.speaker ?? item.speakers[0].id, 0.9))}
                      >
                        <Volume2 />
                      </Button>
                      <Input
                        aria-label={`Sentence ${i + 1}`}
                        placeholder={`Sentence ${i + 1}`}
                        value={dict[i]}
                        disabled={dictChecked}
                        onChange={(e) => setDict((x) => x.map((y, j) => (j === i ? e.target.value : y)))}
                        className={cn("h-12 rounded-xl bg-background/60 md:text-[15px]", dictChecked && (ok ? "border-success disabled:opacity-100" : "border-destructive/60 disabled:opacity-100"))}
                        autoCapitalize="sentences"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </div>
                    {dictChecked && (
                      <p className={cn("ml-14 flex items-start gap-2 rounded-xl px-3 py-2 text-sm leading-relaxed", ok ? "bg-success/10 text-success" : "bg-muted/70")}>
                        {ok ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> : <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />}
                        <span className={cn(!ok && "font-serif text-[15px]")}>{ok ? "Correct." : d}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            {!dictChecked ? (
              <Button variant="outline" className="tap h-12 rounded-2xl text-[15px]" disabled={dict.every((d) => !d.trim())} onClick={() => setDictChecked(true)}>
                Check dictation
              </Button>
            ) : (
              <p role="status" className="flex items-center gap-3 rounded-2xl border bg-background/60 px-4 py-3 font-medium">
                <span className="numeral grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-lg text-primary-foreground" aria-hidden>
                  {dictCorrect}
                </span>
                <span>{dictCorrect} of 3 exactly right.</span>
              </p>
            )}
          </section>

          <section aria-label="Save" className="tint mt-3 grid gap-4 rounded-3xl p-5 sm:p-6" style={LISTENING_TINT}>
            <ul className="flex flex-wrap gap-2 text-sm">
              {[
                { ok: heardOnce, label: "Listen to the end once" },
                { ok: answered, label: "Answer the questions" },
              ].map((s) => (
                <li key={s.label} className={cn("inline-flex items-center gap-2 rounded-full border bg-card/70 py-1.5 pr-3.5 pl-2", s.ok ? "border-success/40 text-foreground" : "text-muted-foreground")}>
                  {s.ok ? (
                    <span className="grid size-5 place-items-center rounded-full bg-success text-card">
                      <Check className="size-3" strokeWidth={3.5} aria-hidden />
                    </span>
                  ) : (
                    <Circle className="size-5 text-foreground/30" aria-hidden />
                  )}
                  <span>{s.label}</span>
                  <span className="sr-only">{s.ok ? "(done)" : "(not done yet)"}</span>
                </li>
              ))}
            </ul>
            <label className="tap flex items-center gap-2.5 text-sm">
              <Checkbox checked={addToDeck} onCheckedChange={(v) => setAddToDeck(!!v)} /> Add 3 useful phrases to my deck
            </label>
            <Button size="lg" className="tap h-14 rounded-2xl text-base" disabled={pending || plays === 0 || quizScore == null} onClick={save}>
              Save listening
            </Button>
            {(plays === 0 || quizScore == null) && <p className="-mt-2 text-center text-xs text-muted-foreground">Listen once and answer the questions to save.</p>}
          </section>
        </>
      )}

      {saved && (
        <SavedCard
          title="Listening saved."
          line={taskId ? "This counts toward today." : "Logged as a bonus session for today."}
          tint="var(--listening)"
          stats={[
            { label: "Time", value: String(logged ? logged.minutes : Math.max(1, Math.round(sw.elapsed / 60))), unit: "min" },
            ...(quizScore != null ? [{ label: "Quiz", value: `${quizScore}/${item.questions.length}` }] : []),
            ...(dictChecked ? [{ label: "Dictation", value: `${dictCorrect}/3` }] : []),
          ]}
        >
          <Button size="lg" variant="outline" className="tap h-12 rounded-2xl px-5" onClick={() => playAll(0)}>
            <RotateCcw /> Listen again
          </Button>
          <Button size="lg" className="tap h-12 rounded-2xl px-6" onClick={() => router.push(taskId ? "/today" : "/listen")}>
            {taskId ? "Back to Today" : "More listening"} <ArrowRight />
          </Button>
        </SavedCard>
      )}

      {playing && (
        <button
          type="button"
          onClick={stop}
          aria-label="Stop audio"
          className="tap fixed right-4 bottom-28 z-30 inline-flex items-center gap-2.5 rounded-full bg-primary py-2 pr-4 pl-2 text-sm font-medium text-primary-foreground shadow-float outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:right-6 md:bottom-6"
        >
          <span className="grid size-8 place-items-center rounded-full bg-listening text-on-color">
            <Square className="size-3.5 fill-current" aria-hidden />
          </span>
          <span className="tabular-nums">
            Stop{line != null ? ` · ${line + 1}/${total}` : ""}
          </span>
        </button>
      )}
    </div>
  );
}
