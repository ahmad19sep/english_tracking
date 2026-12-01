"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, useReducedMotion } from "motion/react";
import { Check, Eye, Volume2 } from "lucide-react";
import { reviewCard } from "@/app/(app)/deck/actions";
import { setTaskDone } from "@/app/(app)/today/actions";
import { CheckFlow } from "@/components/check/check-flow";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { clozeFront } from "@/lib/domain/answers";
import { countWords } from "@/lib/domain/text";
import { newSrsState, schedule, type Rating } from "@/lib/domain/srs";
import { useStopwatch } from "@/lib/hooks";
import { buildPrompt, type Provider } from "@/lib/prompts";
import type { StudyCard } from "@/lib/server/vocab";
import { cn } from "@/lib/utils";

const RATINGS: Array<{ r: Rating; label: string; cls: string }> = [
  { r: "again", label: "Again", cls: "border-destructive/40 text-destructive" },
  { r: "hard", label: "Hard", cls: "border-grammar/60 text-grammar-ink" },
  { r: "good", label: "Good", cls: "border-vocabulary/60 text-vocabulary-ink" },
  { r: "easy", label: "Easy", cls: "border-listening/60 text-listening-ink" },
];

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

function intervalLabel(card: StudyCard, r: Rating) {
  const s = schedule({ ...newSrsState(), state: card.isNew ? "new" : (card.state as "review") }, r, "2000-01-01");
  if (r === "again") return "now";
  return s.interval_days >= 30 ? `${Math.round(s.interval_days / 30)}mo` : `${s.interval_days}d`;
}

function CardDetails({ c }: { c: StudyCard }) {
  return (
    <div className="grid gap-3 text-left">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-heading text-2xl leading-snug">{c.phrase}</p>
          <p className="text-sm text-muted-foreground">
            {[c.pos, c.ipa, c.register].filter(Boolean).join(" · ")}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="tap shrink-0" onClick={() => speak(c.phrase)} aria-label={`Hear "${c.phrase}"`}>
          <Volume2 />
        </Button>
      </div>
      {c.meaning && <p>{c.meaning}</p>}
      {c.collocations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {c.collocations.map((x) => (
            <span key={x} className="rounded-full bg-vocabulary/12 px-2.5 py-1 text-xs text-vocabulary-ink">
              {x}
            </span>
          ))}
        </div>
      )}
      {c.examples.length > 0 && (
        <ul className="grid gap-1.5 font-serif text-[15px] leading-relaxed">
          {c.examples.map((e) => (
            <li key={e} className="border-l-2 border-vocabulary/50 pl-3">
              {e}
            </li>
          ))}
        </ul>
      )}
      {c.commonMistake && (
        <p className="rounded-xl bg-grammar/10 px-3 py-2 text-sm">
          <span className="font-medium">Common mistake:</span> {c.commonMistake}
        </p>
      )}
    </div>
  );
}

export function VocabSession({
  taskId,
  review,
  fresh,
  quiz,
  defaultProvider,
  baseVars,
  alreadyDone,
}: {
  taskId: string;
  review: StudyCard[];
  fresh: StudyCard[];
  quiz: StudyCard[];
  defaultProvider: Provider;
  baseVars: Record<string, string | number | null>;
  alreadyDone: boolean;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const sw = useStopwatch();
  const initial = useMemo(() => {
    const seen = new Set<string>();
    const q: Array<StudyCard & { phase: "review" | "new" | "quiz" }> = [];
    for (const c of review) {
      if (seen.has(c.cardId)) continue;
      seen.add(c.cardId);
      q.push({ ...c, phase: "review" });
    }
    for (const c of fresh) {
      if (seen.has(c.cardId)) continue;
      seen.add(c.cardId);
      q.push({ ...c, phase: "new" });
    }
    for (const c of quiz) {
      if (seen.has(c.cardId)) continue;
      seen.add(c.cardId);
      q.push({ ...c, phase: "quiz" });
    }
    return q;
  }, [review, fresh, quiz]);
  const [queue, setQueue] = useState(initial);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);
  const [started, setStarted] = useState(false);
  const [sentences, setSentences] = useState<Record<string, string>>({});
  const [, start] = useTransition();
  const total = initial.length;
  const card = queue[0];
  const useItTargets = (fresh.length ? fresh : review).slice(0, 3);

  const rate = (r: Rating) => {
    if (!card) return;
    const c = card;
    start(async () => {
      const res = await reviewCard(c.cardId, r);
      if (res.error) toast.error(res.error);
    });
    setRevealed(false);
    if (r !== "again") setDone((d) => d + 1);
    setQueue((q) => {
      const rest = q.slice(1);
      // "Again" brings the card back a few cards later in this session.
      if (r === "again") rest.splice(Math.min(3, rest.length), 0, { ...c, isNew: false, state: "learning" });
      return rest;
    });
  };

  const finish = () => {
    start(async () => {
      const res = await setTaskDone(taskId, true, Math.max(1, Math.round(sw.elapsed / 60)));
      if (res.error) toast.error(res.error);
      else {
        toast.success("Vocabulary done.");
        router.push("/today");
      }
    });
  };

  if (!started && total > 0) {
    return (
      <div className="rounded-2xl border bg-card p-6 text-center">
        <p className="numeral text-5xl">{total}</p>
        <p className="mt-1 text-muted-foreground">
          {review.length} to review · {fresh.length} new{quiz.length ? ` · ${quiz.length} in this week's quiz` : ""}
        </p>
        <Button size="lg" className="tap mt-6 h-14 w-full rounded-2xl text-base" onClick={() => (setStarted(true), sw.start())}>
          Start
        </Button>
      </div>
    );
  }

  if (card) {
    const front = clozeFront(card.cloze, card.phrase);
    const showFull = card.phase === "new" && card.isNew;
    return (
      <div className="grid gap-4">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {card.phase === "new" ? "New phrase" : card.phase === "quiz" ? "Weekly quiz" : "Review"}
          </span>
          <span className="tabular-nums">
            {done} / {total}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-vocabulary transition-[width]" style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
        </div>
        <motion.div
          key={card.cardId + String(revealed)}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="min-h-72 rounded-3xl border bg-card p-6"
        >
          {showFull ? (
            <CardDetails c={card} />
          ) : (
            <div className="grid gap-5">
              <p className={cn("text-center", front.isCloze ? "font-serif text-xl leading-relaxed" : "font-heading text-3xl")}>
                {front.isCloze ? front.text.split("____").flatMap((part, i, arr) => (i < arr.length - 1 ? [part, <span key={i} className="mx-1 inline-block min-w-16 border-b-2 border-vocabulary align-baseline" aria-label="gap">&nbsp;</span>] : [part])) : front.text}
              </p>
              {front.isCloze && !revealed && <p className="text-center text-sm text-muted-foreground">Hint: {card.meaning || card.phrase.split(" ")[0] + "…"}</p>}
              {revealed && (
                <div className="border-t pt-5">
                  {front.isCloze && card.clozeAnswer && (
                    <p className="mb-4 text-center text-lg">
                      <span className="font-medium text-vocabulary-ink">{card.clozeAnswer}</span>
                    </p>
                  )}
                  <CardDetails c={card} />
                </div>
              )}
            </div>
          )}
        </motion.div>
        {!revealed && !showFull ? (
          <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={() => setRevealed(true)}>
            <Eye /> Show answer
          </Button>
        ) : (
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="How well did you know it?">
            {RATINGS.map(({ r, label, cls }) => (
              <Button key={r} variant="outline" className={cn("tap h-16 flex-col gap-0 rounded-2xl", cls)} onClick={() => rate(r)}>
                <span className="font-medium">{label}</span>
                <span className="text-xs opacity-70">{intervalLabel(card, r)}</span>
              </Button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Session finished: "Use it".
  const text = useItTargets.map((c) => `${sentences[c.cardId]?.trim() ?? ""} [${c.phrase}]`).join("\n");
  const filled = useItTargets.filter((c) => (sentences[c.cardId] ?? "").trim().length > 3).length;
  return (
    <div className="grid gap-4">
      <div className="rounded-2xl border bg-card p-5 text-center">
        <Check className="mx-auto size-8 text-success" aria-hidden />
        <p className="mt-2 font-medium">{total === 0 ? "Nothing due right now." : `${done} cards reviewed.`}</p>
      </div>
      {useItTargets.length > 0 && (
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="text-xl font-medium">Use it</h2>
          <p className="text-sm text-muted-foreground">Write your own sentence with each phrase. About your work or your life.</p>
          <div className="mt-4 grid gap-4">
            {useItTargets.map((c) => (
              <label key={c.cardId} className="grid gap-1.5">
                <span className="text-sm font-medium text-vocabulary-ink">{c.phrase}</span>
                <Textarea
                  value={sentences[c.cardId] ?? ""}
                  onChange={(e) => setSentences((s) => ({ ...s, [c.cardId]: e.target.value }))}
                  className="min-h-16 rounded-xl"
                />
              </label>
            ))}
          </div>
          {filled === useItTargets.length && !alreadyDone && (
            <div className="mt-4">
              <CheckFlow
                taskId={taskId}
                defaultProvider={defaultProvider}
                criteriaKeys={["vocabulary", "grammar"]}
                canCheck
                checkLabel="Check my sentences (optional)"
                buildPrompt={() => buildPrompt("vocab_sentences", { ...baseVars, learner_text: text })}
                getSubmission={() => ({ kind: "sentences", text, word_count: countWords(text) })}
                getMinutes={() => Math.max(1, Math.round(sw.elapsed / 60))}
              />
            </div>
          )}
        </section>
      )}
      <Button size="lg" variant={alreadyDone ? "outline" : "default"} className="tap h-14 rounded-2xl text-base" onClick={finish}>
        {alreadyDone ? "Back to Today" : "Finish vocabulary"}
      </Button>
    </div>
  );
}
