"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pause, Play, Timer } from "lucide-react";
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
import { GlossaryTerm } from "./glossary-term";
import { Quiz } from "./quiz";

type Logged = { minutes: number; quiz_correct: number | null; quiz_total: number | null } | null;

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

  const minutes = Math.max(1, Math.round(sw.elapsed / 60));
  const wpm = readingWpm(article.wordCount, sw.elapsed);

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
      <div className="sticky top-0 z-10 -mx-4 flex items-center justify-between gap-3 border-b bg-background/90 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <p className="text-sm text-muted-foreground">
          {article.wordCount} words · about {Math.max(2, Math.round(article.wordCount / 200))} min
        </p>
        {phase !== "saved" && (
          <div className="flex items-center gap-1">
            <Timer className="size-4 text-muted-foreground" aria-hidden />
            <span className="numeral w-14 text-right tabular-nums">{formatClock(sw.elapsed)}</span>
            <Button variant="ghost" size="icon" className="tap" onClick={sw.running ? sw.pause : sw.start} aria-label={sw.running ? "Pause timer" : "Start timer"}>
              {sw.running ? <Pause /> : <Play />}
            </Button>
          </div>
        )}
      </div>

      <article className="mx-auto w-full max-w-[68ch]">
        <p className="text-lg text-muted-foreground italic">{article.dek}</p>
        <div className="mt-6 grid gap-5 font-serif text-[18px] leading-[1.8]">
          {segments.map((segs, pi) => (
            <p key={pi}>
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
        <p className="mt-6 text-xs text-muted-foreground">Underlined phrases: tap for the meaning and add them to your deck. An original article written for this app.</p>
      </article>

      {phase === "read" && (
        <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={() => (sw.pause(), setPhase("quiz"))}>
          I finished reading
        </Button>
      )}

      {phase === "quiz" && (
        <section className="grid gap-3">
          <h2 className="text-xl font-medium">Check your understanding</h2>
          {wpm && <p className="text-sm text-muted-foreground">You read at about {wpm} words per minute.</p>}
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
        <section className="grid gap-5">
          <div className="rounded-2xl border bg-card p-4">
            <h2 className="text-lg font-medium">Talk about it</h2>
            <p className="text-sm text-muted-foreground">Answer one out loud. It is speaking practice too.</p>
            <ul className="mt-2 grid list-disc gap-1 pl-5">
              {article.discussion.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
          <div className="grid gap-3 rounded-2xl border bg-card p-4">
            <h2 className="text-lg font-medium">Three expressions I noticed</h2>
            <div className="flex flex-wrap gap-2">
              {article.usefulPhrases.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="tap rounded-full border px-3 text-sm hover:bg-muted"
                  onClick={() =>
                    setNoticed((n) => {
                      if (n.includes(p)) return n;
                      const i = n.findIndex((x) => !x.trim());
                      return i < 0 ? n : n.map((x, j) => (j === i ? p : x));
                    })
                  }
                >
                  + {p}
                </button>
              ))}
            </div>
            {noticed.map((n, i) => (
              <Input key={i} aria-label={`Expression ${i + 1}`} value={n} onChange={(e) => setNoticed((x) => x.map((y, j) => (j === i ? e.target.value : y)))} className="h-11 rounded-xl" />
            ))}
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={addToDeck} onCheckedChange={(v) => setAddToDeck(!!v)} /> Add them to my deck
            </label>
          </div>
          <div className="grid gap-2 rounded-2xl border bg-card p-4">
            <h2 className="text-lg font-medium">Summary (optional)</h2>
            <p className="text-sm text-muted-foreground">Three sentences from memory. You can check them with AI after saving.</p>
            <Textarea aria-label="Summary" value={summary} onChange={(e) => setSummary(e.target.value)} className="min-h-24 rounded-xl" />
          </div>
          <Button size="lg" className="tap h-14 rounded-2xl text-base" disabled={pending} onClick={save}>
            Save · {minutes} min{quizScore != null ? ` · ${quizScore}/5` : ""}
          </Button>
        </section>
      )}

      {phase === "saved" && (
        <section className="grid gap-4">
          <div className="rounded-2xl border bg-card p-5 text-center">
            <p className="font-medium">Reading saved.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {logged ? `${logged.minutes} min` : `${minutes} min`}
              {(quizScore ?? logged?.quiz_correct) != null && ` · quiz ${quizScore ?? logged?.quiz_correct}/${article.questions.length}`}
            </p>
          </div>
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
          <Button size="lg" variant="outline" className="tap h-12 rounded-2xl" onClick={() => router.push(taskId ? "/today" : "/read")}>
            {taskId ? "Back to Today" : "More articles"}
          </Button>
        </section>
      )}
    </div>
  );
}
