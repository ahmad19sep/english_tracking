"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, useReducedMotion } from "motion/react";
import { AlertTriangle, ArrowRight, Check, Clock, Eye, PenLine, Volume2 } from "lucide-react";
import { reviewCard } from "@/app/(app)/deck/actions";
import { setTaskDone } from "@/app/(app)/today/actions";
import { Burst } from "@/components/celebration";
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
import { MetaChip, SessionProgress, tintOf } from "./bits";

const RATINGS: Array<{ r: Rating; label: string; cls: string }> = [
  { r: "again", label: "Again", cls: "border-destructive/35 bg-destructive/5 text-destructive hover:bg-destructive/10 hover:text-destructive dark:border-destructive/40 dark:bg-destructive/10 dark:hover:bg-destructive/15" },
  { r: "hard", label: "Hard", cls: "border-grammar/50 bg-grammar/10 text-grammar-ink hover:bg-grammar/20 hover:text-grammar-ink dark:border-grammar/40 dark:bg-grammar/10 dark:hover:bg-grammar/20" },
  { r: "good", label: "Good", cls: "border-vocabulary/50 bg-vocabulary/10 text-vocabulary-ink hover:bg-vocabulary/20 hover:text-vocabulary-ink dark:border-vocabulary/40 dark:bg-vocabulary/10 dark:hover:bg-vocabulary/20" },
  { r: "easy", label: "Easy", cls: "border-listening/50 bg-listening/10 text-listening-ink hover:bg-listening/20 hover:text-listening-ink dark:border-listening/40 dark:bg-listening/10 dark:hover:bg-listening/20" },
];

const PHASE = { new: "New phrase", quiz: "Weekly quiz", review: "Review" } as const;
const VOCAB = "var(--vocabulary)";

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
  const meta = [c.pos, c.ipa, c.register].filter(Boolean);
  return (
    <div className="grid gap-4 text-left">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-heading text-[1.75rem] leading-tight font-medium tracking-tight text-balance sm:text-[2rem]">{c.phrase}</p>
          {meta.length > 0 && <p className="mt-1.5 text-sm text-muted-foreground">{meta.join(" · ")}</p>}
        </div>
        <Button
          variant="outline"
          size="icon"
          className="tap size-11 shrink-0 rounded-full text-vocabulary-ink shadow-card"
          onClick={() => speak(c.phrase)}
          aria-label={`Hear "${c.phrase}"`}
        >
          <Volume2 className="size-5" />
        </Button>
      </div>
      {c.meaning && <p className="text-[17px] leading-relaxed">{c.meaning}</p>}
      {c.collocations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {c.collocations.map((x) => (
            <span key={x} className="rounded-full bg-vocabulary/12 px-2.5 py-1 text-xs font-medium text-vocabulary-ink">
              {x}
            </span>
          ))}
        </div>
      )}
      {c.examples.length > 0 && (
        <ul className="grid gap-2 font-serif text-[16px] leading-relaxed">
          {c.examples.map((e) => (
            <li key={e} className="border-l-2 border-vocabulary/50 pl-3.5">
              {e}
            </li>
          ))}
        </ul>
      )}
      {c.commonMistake && (
        <p className="flex items-start gap-2.5 rounded-xl bg-grammar/10 px-3.5 py-2.5 text-sm leading-relaxed">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-grammar-ink" aria-hidden />
          <span>
            <span className="font-medium">Common mistake:</span> {c.commonMistake}
          </span>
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
    const parts = [
      { label: "To review", value: review.length },
      { label: "New", value: fresh.length },
      ...(quiz.length ? [{ label: "Weekly quiz", value: quiz.length }] : []),
    ];
    return (
      <div className="surface-raised rise mx-auto w-full max-w-xl overflow-hidden p-6 text-center sm:p-8" style={tintOf(VOCAB)}>
        {/* A small stack of cards. */}
        <div className="relative mx-auto h-28 w-36" aria-hidden>
          <span className="absolute inset-x-1 top-2 h-24 origin-bottom -translate-x-5 -rotate-[11deg] rounded-2xl border bg-card shadow-card" />
          <span className="absolute inset-x-1 top-2 h-24 origin-bottom translate-x-5 rotate-[11deg] rounded-2xl border bg-card shadow-card" />
          <span className="tint absolute inset-x-1 top-1 grid h-24 place-items-center shadow-raised!">
            <span className="font-heading text-3xl font-medium text-vocabulary-ink">Aa</span>
          </span>
        </div>
        <p className="numeral mt-4 text-7xl leading-none font-medium tracking-tight">{total}</p>
        <p className="eyebrow mt-2">{total === 1 ? "card today" : "cards today"}</p>
        <dl className={cn("mt-6 grid gap-2.5", parts.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
          {parts.map((x) => (
            <div key={x.label} className="rounded-2xl bg-muted/60 px-2 py-3">
              <dd className="numeral text-2xl leading-none font-medium">{x.value}</dd>
              <dt className="mt-1.5 text-xs text-muted-foreground">{x.label}</dt>
            </div>
          ))}
        </dl>
        <Button size="lg" className="tap mt-6 h-14 w-full rounded-2xl text-base shadow-raised" onClick={() => (setStarted(true), sw.start())}>
          Start <ArrowRight aria-hidden />
        </Button>
      </div>
    );
  }

  if (card) {
    const front = clozeFront(card.cloze, card.phrase);
    const showFull = card.phase === "new" && card.isNew;
    const faceUp = revealed || showFull;
    return (
      <div className="mx-auto grid w-full max-w-xl gap-4">
        <SessionProgress label={PHASE[card.phase]} value={done} total={total} />
        <div className="relative pb-3 [perspective:1200px]">
          {queue.length > 2 && <span className="absolute inset-x-7 bottom-0 h-16 rounded-3xl border bg-card/70 shadow-card" aria-hidden />}
          {queue.length > 1 && <span className="absolute inset-x-3.5 bottom-1.5 h-16 rounded-3xl border bg-card shadow-card" aria-hidden />}
          <motion.div
            key={card.cardId + String(revealed)}
            initial={reduce ? false : revealed ? { opacity: 0, rotateX: -70 } : { opacity: 0, x: 28, rotate: 1.5 }}
            animate={{ opacity: 1, rotateX: 0, x: 0, rotate: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "50% 0%" }}
            className="surface-raised relative flex min-h-80 flex-col p-5 sm:min-h-96 sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full bg-vocabulary/12 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-vocabulary-ink uppercase">{PHASE[card.phase]}</span>
              {!faceUp && <span className="text-xs text-muted-foreground">Say it before you look</span>}
            </div>
            {showFull ? (
              <div className="mt-5">
                <CardDetails c={card} />
              </div>
            ) : (
              <div className={cn("grid gap-5", revealed ? "mt-5" : "my-auto py-6")}>
                <p className={cn("text-center text-balance", front.isCloze ? "font-serif text-[1.35rem] leading-relaxed" : "font-heading text-4xl leading-tight font-medium tracking-tight sm:text-5xl")}>
                  {front.isCloze ? front.text.split("____").flatMap((part, i, arr) => (i < arr.length - 1 ? [part, <span key={i} className="mx-1 inline-block min-w-16 border-b-2 border-vocabulary align-baseline" role="img" aria-label="gap">&nbsp;</span>] : [part])) : front.text}
                </p>
                {front.isCloze && !revealed && (
                  <p className="mx-auto max-w-sm rounded-xl bg-muted/60 px-3.5 py-2 text-center text-sm leading-relaxed text-muted-foreground">
                    Hint: {card.meaning || card.phrase.split(" ")[0] + "…"}
                  </p>
                )}
                {revealed && (
                  <div className="border-t border-dashed pt-5">
                    {front.isCloze && card.clozeAnswer && (
                      <p className="mb-5 text-center">
                        <span className="inline-flex items-center gap-2 rounded-full bg-vocabulary/12 px-4 py-1.5 text-lg font-medium text-vocabulary-ink">
                          <Check className="size-4" strokeWidth={3} aria-hidden />
                          {card.clozeAnswer}
                        </span>
                      </p>
                    )}
                    <CardDetails c={card} />
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
        {!faceUp ? (
          <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={() => setRevealed(true)}>
            <Eye /> Show answer
          </Button>
        ) : (
          <div>
            <p className="mb-2 text-center text-xs text-muted-foreground">How well did you know it?</p>
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="How well did you know it?">
              {RATINGS.map(({ r, label, cls }) => (
                <Button key={r} variant="outline" className={cn("tap h-16 flex-col gap-0.5 rounded-2xl px-1 shadow-card", cls)} onClick={() => rate(r)}>
                  <span className="text-[15px] font-semibold">{label}</span>
                  <span className="numeral text-xs font-normal">{intervalLabel(card, r)}</span>
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Session finished: "Use it".
  const text = useItTargets.map((c) => `${sentences[c.cardId]?.trim() ?? ""} [${c.phrase}]`).join("\n");
  const filled = useItTargets.filter((c) => (sentences[c.cardId] ?? "").trim().length > 3).length;
  const minutes = Math.max(1, Math.round(sw.elapsed / 60));
  return (
    <div className="mx-auto grid w-full max-w-xl gap-4">
      <div className="surface-raised rise p-6 text-center sm:p-8">
        <div className="relative mx-auto grid size-16 place-items-center rounded-full bg-success/12">
          <span className="grid size-11 place-items-center rounded-full bg-success text-card">
            <Check className="size-6" strokeWidth={3} aria-hidden />
          </span>
          {total > 0 && started && <Burst />}
        </div>
        <p className="mt-4 font-heading text-2xl leading-tight font-medium tracking-tight">{total === 0 ? "Nothing due right now." : `${done} cards reviewed.`}</p>
        {total > 0 && started ? (
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <MetaChip icon={Clock}>
              <span className="tabular-nums">{minutes} min</span>
            </MetaChip>
            {fresh.length > 0 && <MetaChip>{fresh.length} new in your deck</MetaChip>}
          </div>
        ) : (
          total === 0 && <p className="mt-1.5 text-sm text-muted-foreground">Your deck is up to date. Come back tomorrow.</p>
        )}
      </div>
      {useItTargets.length > 0 && (
        <section className="surface p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="tint-icon size-9 shrink-0" style={tintOf(VOCAB)}>
              <PenLine className="size-4 text-vocabulary-ink" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg leading-tight font-medium">Use it</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Write your own sentence with each phrase. About your work or your life.</p>
            </div>
          </div>
          <div className="mt-4 grid gap-4">
            {useItTargets.map((c) => (
              <label key={c.cardId} className="grid gap-1.5">
                <span className="font-serif text-[16px] font-medium text-vocabulary-ink">{c.phrase}</span>
                <Textarea
                  value={sentences[c.cardId] ?? ""}
                  onChange={(e) => setSentences((s) => ({ ...s, [c.cardId]: e.target.value }))}
                  className="min-h-16 rounded-xl bg-muted/30 px-3.5 py-2.5 text-base leading-relaxed md:text-base"
                />
              </label>
            ))}
          </div>
        </section>
      )}
      {useItTargets.length > 0 && filled === useItTargets.length && !alreadyDone && (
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
      )}
      <Button size="lg" variant={alreadyDone ? "outline" : "default"} className={cn("tap h-14 rounded-2xl text-base", !alreadyDone && "shadow-raised")} onClick={finish}>
        {alreadyDone ? "Back to Today" : "Finish vocabulary"}
      </Button>
    </div>
  );
}
