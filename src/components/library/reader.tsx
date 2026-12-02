"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, BookOpen, Check, Gauge, Languages, MessagesSquare, NotebookPen, Pause, Play, Plus, Timer } from "lucide-react";
import { saveInputLog } from "@/app/(app)/task/input-actions";
import { CheckFlow } from "@/components/check/check-flow";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ReadingArticle } from "@/content/schemas";
import { markGlossary, readingWpm } from "@/lib/domain/library";
import { countWords } from "@/lib/domain/text";
import { formatClock, useStopwatch } from "@/lib/hooks";
import { buildPrompt, type Provider } from "@/lib/prompts";
import { cn, plural } from "@/lib/utils";
import { GlossaryTerm } from "./glossary-term";
import { Quiz } from "./quiz";
import { SavedCard } from "./saved-card";
import { topicLabel } from "./topic";

type Logged = { minutes: number; quiz_correct: number | null; quiz_total: number | null } | null;

const READING_TINT = { "--tint": "var(--reading)" } as React.CSSProperties;
const SPEAKING_TINT = { "--tint": "var(--speaking)" } as React.CSSProperties;
const VOCABULARY_TINT = { "--tint": "var(--vocabulary)" } as React.CSSProperties;
const WRITING_TINT = { "--tint": "var(--writing)" } as React.CSSProperties;

/** In-app reading: the article, a reading timer, tap-to-learn glossary, quiz, noticed phrases, optional summary check. */
export function Reader({
  article,
  taskId,
  logged,
  defaultProvider,
  baseVars,
}: {
  article: ReadingArticle;
  taskId: string | null;
  logged: Logged;
  defaultProvider: Provider;
  baseVars: Record<string, string | number | null>;
}) {
  const router = useRouter();
  const sw = useStopwatch();
  const [phase, setPhase] = useState<"read" | "quiz" | "wrap" | "saved">(logged ? "saved" : "read");
  const [quizScore, setQuizScore] = useState<number | null>(logged?.quiz_correct ?? null);
  const [noticed, setNoticed] = useState(["", "", ""]);
  const [addToDeck, setAddToDeck] = useState(true);
  const [summary, setSummary] = useState("");
  const [savedTaskId, setSavedTaskId] = useState<string | null>(taskId);
  const [pending, start] = useTransition();
  const segments = useMemo(() => markGlossary(article.body, article.glossary.map((g) => g.phrase)), [article]);

  const { start: startTimer } = sw;
  useEffect(() => {
    // The reading timer starts when the article opens.
    if (!logged) startTimer();
  }, [logged, startTimer]);

  // The thin bar under the sticky header follows the scroll position through the article.
  const articleRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = articleRef.current;
      const bar = barRef.current;
      if (!el || !bar) return;
      const r = el.getBoundingClientRect();
      const top = 80; // just under the sticky bar
      const total = r.height - window.innerHeight * 0.75 + top;
      const p = total <= 0 ? 1 : Math.min(1, Math.max(0, (top - r.top) / total));
      bar.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const minutes = Math.max(1, Math.round(sw.elapsed / 60));
  const wpm = readingWpm(article.wordCount, sw.elapsed);
  const quizShown = quizScore ?? logged?.quiz_correct ?? null;

  const save = () =>
    start(async () => {
      const r = await saveInputLog({
        taskId,
        kind: "reading",
        title: article.title,
        url: "",
        sourceId: article.id,
        minutes,
        summary,
        noticed,
        addToDeck,
        quizCorrect: quizScore ?? undefined,
        quizTotal: article.questions.length,
      });
      if (r.error) return void toast.error(r.error);
      toast.success(r.added ? `Saved. ${r.added} expressions added to your deck.` : "Saved.");
      setSavedTaskId(r.taskId ?? taskId);
      setPhase("saved");
      router.refresh();
    });

  return (
    <div className="grid gap-6">
      <div className="sticky top-0 z-20 -mx-4 overflow-hidden border-b bg-background px-4 sm:top-3 sm:mx-0 sm:rounded-2xl sm:border sm:bg-card sm:shadow-raised">
        <div className="flex min-h-12 items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            <BookOpen className="size-4 shrink-0 text-reading-ink" aria-hidden />
            <span className="truncate tabular-nums">
              {article.wordCount} words · about {Math.max(2, Math.round(article.wordCount / 200))} min
            </span>
          </p>
          {phase !== "saved" && (
            <div className="-mr-2 flex shrink-0 items-center gap-1">
              <Timer className={cn("size-4", sw.running ? "text-flame-ink" : "text-muted-foreground")} aria-hidden />
              <span className={cn("numeral w-12 text-right text-[15px] tabular-nums", !sw.running && "text-muted-foreground")}>{formatClock(sw.elapsed)}</span>
              <Button variant="ghost" size="icon" className="tap rounded-full" onClick={sw.running ? sw.pause : sw.start} aria-label={sw.running ? "Pause timer" : "Start timer"}>
                {sw.running ? <Pause /> : <Play />}
              </Button>
            </div>
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-foreground/6" aria-hidden>
          <div ref={barRef} className="h-full origin-left bg-linear-to-r from-reading to-flame" style={{ transform: "scaleX(0)" }} />
        </div>
      </div>

      <article ref={articleRef} className="mx-auto w-full max-w-[68ch]">
        {taskId == null ? (
          // On its own page the headline sits above; the standfirst opens the article.
          <header>
            <p className="font-serif text-[1.3rem] leading-[1.5] text-pretty text-muted-foreground italic sm:text-[1.4rem]">{article.dek}</p>
            <div className="mt-6 h-0.5 w-14 rounded-full bg-reading/60" aria-hidden />
          </header>
        ) : (
          // Inside a daily task the task header already shows the title and standfirst.
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.72rem] leading-4 font-semibold tracking-[0.12em] text-reading-ink uppercase">
            <span>{topicLabel(article.topic)}</span>
            <span className="text-muted-foreground" aria-hidden>
              ·
            </span>
            <span className="text-muted-foreground">Stage {article.stage}</span>
          </p>
        )}
        <div className={cn("grid gap-[1.35em] font-serif text-[18px] leading-[1.8] text-pretty", taskId == null ? "mt-7" : "mt-4")}>
          {segments.map((segs, pi) => (
            <p
              key={pi}
              className={cn(
                pi === 0 &&
                  "first-letter:float-left first-letter:mt-[0.12em] first-letter:mr-1.5 first-letter:font-heading first-letter:text-[3.7rem] first-letter:leading-[0.82] first-letter:font-medium first-letter:text-reading-ink",
              )}
            >
              {segs.map((s, si) =>
                s.gloss != null ? (
                  <GlossaryTerm
                    key={si}
                    text={s.text}
                    phrase={article.glossary[s.gloss].phrase}
                    meaning={article.glossary[s.gloss].meaning}
                    vocabId={article.glossary[s.gloss].vocabId}
                    source={article.title}
                  />
                ) : (
                  <span key={si}>{s.text}</span>
                ),
              )}
            </p>
          ))}
        </div>
        <div className="mt-9 flex items-center justify-center gap-2" aria-hidden>
          <span className="size-1 rounded-full bg-foreground/30" />
          <span className="size-1.5 rounded-full bg-reading/70" />
          <span className="size-1 rounded-full bg-foreground/30" />
        </div>
        <p className="mt-7 flex items-start gap-2.5 rounded-2xl bg-muted/60 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
          <Languages className="mt-0.5 size-4 shrink-0 text-vocabulary-ink" aria-hidden />
          <span>Underlined phrases: tap for the meaning and add them to your deck. An original article written for this app.</span>
        </p>
      </article>

      {phase === "read" && (
        <div className="tint mx-auto w-full max-w-[68ch] rounded-3xl p-5 sm:p-6" style={READING_TINT}>
          <p className="font-heading text-[1.35rem] leading-snug font-medium">Reached the end?</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">The timer stops and five short questions check what you understood.</p>
          <Button size="lg" className="tap mt-4 h-14 w-full rounded-2xl text-base" onClick={() => (sw.pause(), setPhase("quiz"))}>
            <Check /> I finished reading
          </Button>
        </div>
      )}

      {(phase === "quiz" || phase === "wrap") && (
        <section className="grid gap-4">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div>
              <p className="eyebrow">Step 2 of 3</p>
              <h2 className="mt-1 text-[1.45rem] leading-tight font-medium tracking-tight">Check your understanding</h2>
            </div>
            {wpm && (
              <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-sm text-muted-foreground shadow-card">
                <Gauge className="size-4 shrink-0 text-flame-ink" aria-hidden />
                <span>You read at about {wpm} words per minute.</span>
              </p>
            )}
          </div>
          <Quiz
            questions={article.questions}
            onDone={(c) => {
              setQuizScore(c);
              setPhase("wrap");
            }}
          />
        </section>
      )}

      {phase === "wrap" && (
        <section className="rise grid gap-4">
          <div className="mt-2">
            <p className="eyebrow">Step 3 of 3</p>
            <p className="mt-1 font-heading text-[1.45rem] leading-tight font-medium tracking-tight">Make it yours</p>
          </div>
          <div className="surface p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="tint-icon size-10 shrink-0" style={SPEAKING_TINT}>
                <MessagesSquare className="size-5 text-speaking-ink" aria-hidden />
              </span>
              <div>
                <h2 className="text-lg leading-tight font-medium">Talk about it</h2>
                <p className="text-sm text-muted-foreground">Answer one out loud. It is speaking practice too.</p>
              </div>
            </div>
            <ol className="mt-4 grid gap-2.5">
              {article.discussion.map((d, i) => (
                <li key={d} className="flex gap-3 rounded-xl bg-muted/60 px-3.5 py-3">
                  <span className="numeral text-lg leading-snug font-medium text-speaking-ink" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="font-serif text-[1.02rem] leading-relaxed text-pretty">{d}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="surface grid gap-3.5 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="tint-icon size-10 shrink-0" style={VOCABULARY_TINT}>
                <Languages className="size-5 text-vocabulary-ink" aria-hidden />
              </span>
              <div>
                <h2 className="text-lg leading-tight font-medium">Three expressions I noticed</h2>
                <p className="text-sm text-muted-foreground">Tap a phrase from the article or type your own.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {article.usefulPhrases.map((p) => {
                const on = noticed.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={on}
                    className={cn(
                      "tap inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-left text-sm leading-snug font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                      on ? "border-vocabulary/50 bg-vocabulary/14 text-vocabulary-ink" : "bg-background/60 hover:border-foreground/30 hover:bg-muted",
                    )}
                    onClick={() =>
                      setNoticed((n) => {
                        if (n.includes(p)) return n;
                        const i = n.findIndex((x) => !x.trim());
                        return i < 0 ? n : n.map((x, j) => (j === i ? p : x));
                      })
                    }
                  >
                    {on ? <Check className="size-3.5 shrink-0" aria-hidden /> : <Plus className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
                    {p}
                  </button>
                );
              })}
            </div>
            <div className="grid gap-2">
              {noticed.map((n, i) => (
                <div key={i} className="relative">
                  <span className="numeral pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-sm text-muted-foreground" aria-hidden>
                    {i + 1}
                  </span>
                  <Input
                    aria-label={`Expression ${i + 1}`}
                    value={n}
                    onChange={(e) => setNoticed((x) => x.map((y, j) => (j === i ? e.target.value : y)))}
                    className="h-12 rounded-xl bg-background/60 pl-9 md:text-[15px]"
                  />
                </div>
              ))}
            </div>
            <label className="tap flex items-center gap-2.5 text-sm">
              <Checkbox checked={addToDeck} onCheckedChange={(v) => setAddToDeck(!!v)} /> Add them to my deck
            </label>
          </div>
          <div className="surface grid gap-3 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <span className="tint-icon size-10 shrink-0" style={WRITING_TINT}>
                <NotebookPen className="size-5 text-writing-ink" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg leading-tight font-medium">Summary (optional)</h2>
                <p className="text-sm text-muted-foreground">Three sentences from memory. You can check them with AI after saving.</p>
              </div>
            </div>
            <Textarea
              aria-label="Summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="ruled min-h-32 rounded-xl bg-background/60 px-4 py-0 font-serif text-[17px] [background-attachment:local] md:text-[17px]"
            />
            <p className="text-right text-xs text-muted-foreground tabular-nums">{plural(countWords(summary), "word")}</p>
          </div>
          <Button size="lg" className="tap h-14 rounded-2xl text-base" disabled={pending} onClick={save}>
            Save · {minutes} min{quizScore != null ? ` · ${quizScore}/5` : ""}
          </Button>
        </section>
      )}

      {phase === "saved" && (
        <section className="grid gap-4">
          <SavedCard
            title="Reading saved."
            line={taskId ? "This article counts toward today." : "Logged as a bonus session for today."}
            tint="var(--reading)"
            stats={[
              { label: "Time", value: String(logged ? logged.minutes : minutes), unit: "min" },
              ...(quizShown != null ? [{ label: "Quiz", value: `${quizShown}/${article.questions.length}` }] : []),
              ...(wpm ? [{ label: "Speed", value: String(wpm), unit: "wpm" }] : []),
            ]}
          >
            <Button size="lg" className="tap h-12 rounded-2xl px-6" onClick={() => router.push(taskId ? "/today" : "/read")}>
              {taskId ? "Back to Today" : "More articles"} <ArrowRight />
            </Button>
          </SavedCard>
          {summary.trim() && countWords(summary) >= 10 && savedTaskId && (
            <CheckFlow
              taskId={savedTaskId}
              defaultProvider={defaultProvider}
              criteriaKeys={["task", "vocabulary", "grammar"]}
              canCheck
              checkLabel="Check my summary (optional)"
              buildPrompt={() =>
                buildPrompt("summary_check", {
                  ...baseVars,
                  input_kind: "read",
                  source_title: article.title,
                  source_url: "an original article in the app",
                  noticed: noticed.filter(Boolean).join("; ") || "none",
                  learner_text: summary.trim(),
                })
              }
              getSubmission={() => ({ kind: "summary", text: summary.trim(), word_count: countWords(summary) })}
            />
          )}
        </section>
      )}
    </div>
  );
}
