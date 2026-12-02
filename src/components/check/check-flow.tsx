"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleCheck,
  ClipboardPaste,
  Copy,
  Eye,
  EyeOff,
  Hand,
  Loader2,
  type LucideIcon,
  MessagesSquare,
  Plus,
  Repeat2,
  X,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Burst } from "@/components/celebration";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { addUpgradeToDeck, saveCheck, type SaveCheckInput, type SaveCheckResult } from "@/app/(app)/task/actions";
import { PROVIDERS, providerUrl, type Provider } from "@/lib/prompts";
import { parseResult, type ParsedResult } from "@/lib/domain/result-parser";
import { scoreToBand, scoreToLevel } from "@/lib/domain/scale";
import { cn, formatScore } from "@/lib/utils";
import { ResultEditor, type Draft } from "./result-editor";

export type SubmissionInput = SaveCheckInput["submission"];

type Props = {
  taskId: string;
  defaultProvider: Provider;
  criteriaKeys: string[];
  /** Built at click time from the current work, so the prompt always matches what was copied. */
  buildPrompt: () => string;
  getSubmission: () => SubmissionInput;
  getMinutes?: () => number | undefined;
  canCheck: boolean;
  disabledReason?: string;
  checkLabel?: string;
  onSaved?: () => void;
};

function emptyDraft(keys: string[], score: number | null): Draft {
  return {
    overall: score ?? 5.5,
    criteria: Object.fromEntries(keys.map((k) => [k, null])),
    bands: {},
    ielts_band: null,
    cefr: "",
    focus_next: "",
    mistakes: [],
    upgrades: [],
    notes: "",
    raw_reply: null,
  };
}

function draftFromParsed(r: ParsedResult, keys: string[], raw: string): Draft {
  const criteria: Record<string, number | null> = Object.fromEntries(keys.map((k) => [k, null]));
  for (const [k, v] of Object.entries(r.criteria)) criteria[k] = v;
  return {
    overall: r.overall,
    criteria,
    bands: r.bands,
    ielts_band: r.ielts_band,
    cefr: r.cefr ?? "",
    focus_next: r.focus_next ?? "",
    mistakes: r.mistakes,
    upgrades: r.upgrades,
    notes: "",
    raw_reply: raw,
  };
}

const STEPS = ["Copy and open", "Paste the reply", "Saved"] as const;

/** The loop in three steps. `current` is the step the learner is on (0-based). */
function Steps({ current }: { current: number }) {
  return (
    <ol className="grid grid-cols-3">
      {STEPS.map((label, i) => {
        const state = i < current ? "done" : i === current ? "now" : "todo";
        return (
          <li key={label} aria-current={state === "now" ? "step" : undefined} className="relative flex flex-col items-center gap-1.5 px-1 text-center">
            {i > 0 && (
              <span className={cn("absolute top-3.5 right-1/2 h-0.5 w-full -translate-y-1/2", state === "todo" ? "bg-foreground/10" : "bg-foreground/35")} aria-hidden />
            )}
            <span
              className={cn(
                "numeral relative grid size-7 place-items-center rounded-full text-sm font-medium",
                state === "done" && "bg-primary text-primary-foreground",
                state === "now" && "bg-flame text-on-color shadow-[0_0_0_4px_color-mix(in_oklch,var(--flame)_22%,var(--card))]",
                state === "todo" && "border bg-card text-muted-foreground",
              )}
            >
              {state === "done" ? <Check className="size-4" strokeWidth={3} aria-hidden /> : i + 1}
            </span>
            <span className={cn("text-xs leading-tight font-medium sm:text-[13px]", state === "todo" && "text-muted-foreground")}>
              {label}
              {state === "done" && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function SheetGrip() {
  return <span className="mx-auto -mb-1 h-1.5 w-10 shrink-0 rounded-full bg-foreground/15" aria-hidden />;
}

/** A full-size close button. Rendered last in the sheet, so focus opens on the first action. */
function SheetX() {
  return (
    <SheetClose className="tap absolute top-2.5 right-2.5 grid size-11 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
      <X className="size-5" aria-hidden />
      <span className="sr-only">Close</span>
    </SheetClose>
  );
}

/** A large row button for the copy sheet: icon tile, name, one line of help. */
function ChoiceRow({
  icon: Icon,
  title,
  hint,
  onClick,
  primary = false,
  opens = true,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  onClick: () => void;
  primary?: boolean;
  opens?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "tap flex w-full items-center gap-3.5 rounded-2xl border p-3 pr-4 text-left transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px",
        primary ? "border-transparent bg-primary text-primary-foreground shadow-raised hover:bg-primary/90" : "bg-card shadow-card hover:border-foreground/25 hover:bg-muted/60",
      )}
    >
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", primary ? "bg-primary-foreground/15" : "bg-muted")}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base leading-tight font-medium">{title}</span>
        <span className={cn("mt-1 block text-xs leading-snug", primary ? "text-primary-foreground/85" : "text-muted-foreground")}>{hint}</span>
      </span>
      {opens && <ArrowUpRight className="size-5 shrink-0" aria-hidden />}
    </button>
  );
}

const SHEET = "mx-auto max-h-[92dvh] max-w-xl gap-5 overflow-y-auto rounded-t-3xl border-x px-5 pt-3 pb-8 shadow-float sm:px-6";

export function CheckFlow(props: Props) {
  const { taskId, defaultProvider, criteriaKeys } = props;
  const router = useRouter();
  const storageKey = `ascend:copied:${taskId}`;
  const [sheet, setSheet] = useState<null | "copy" | "result">(null);
  const [copied, setCopied] = useState(false);
  const [provider, setProvider] = useState<Provider | "other">(defaultProvider);
  const [preview, setPreview] = useState(false);
  const [fallbackPrompt, setFallbackPrompt] = useState<string | null>(null);
  const [mode, setMode] = useState<"paste" | "hand" | "confirm">("paste");
  const [reply, setReply] = useState("");
  const [parseNote, setParseNote] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(criteriaKeys, null));
  const [saved, setSaved] = useState<Extract<SaveCheckResult, { isFirst: boolean }> | null>(null);
  const [savedUpgrades, setSavedUpgrades] = useState<Draft["upgrades"]>([]);
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [pending, start] = useTransition();
  const fallbackRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Remember across reloads that the prompt was copied, so the result buttons stay visible.
    if (localStorage.getItem(storageKey)) setCopied(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, [storageKey]);

  const other: Provider = defaultProvider === "chatgpt" ? "claude" : "chatgpt";

  const copyAndOpen = (p: Provider | null) => {
    const prompt = props.buildPrompt();
    // Open the tab synchronously inside the click, so popup blockers allow it.
    const win = p ? window.open(providerUrl(p, prompt), "_blank", "noopener") : null;
    const done = () => {
      setCopied(true);
      localStorage.setItem(storageKey, "1");
      if (p) setProvider(p);
      toast.success("Copied. Paste it in the chat.");
      setSheet(null);
    };
    if (!navigator.clipboard?.writeText) {
      setFallbackPrompt(prompt);
      return;
    }
    navigator.clipboard.writeText(prompt).then(done, () => {
      // Clipboard blocked: show the prompt in a box to select by hand.
      if (win) setCopied(true);
      setFallbackPrompt(prompt);
    });
  };

  const openResult = (m: "paste" | "hand") => {
    setMode(m);
    setParseNote(null);
    if (m === "hand") setDraft(emptyDraft(criteriaKeys, null));
    setSheet("result");
  };

  const readReply = (text: string) => {
    const outcome = parseResult(text);
    if (outcome.ok) {
      setDraft(draftFromParsed(outcome.result, criteriaKeys, text));
      setMode("confirm");
      setParseNote(null);
    } else {
      setDraft({ ...emptyDraft(criteriaKeys, outcome.prefillScore), raw_reply: text });
      setMode("hand");
      setParseNote(
        outcome.prefillScore != null
          ? `We could not read the RESULT block, but found the score ${formatScore(outcome.prefillScore)}. Check it and save.`
          : "We could not find the RESULT block. Enter the score from the reply by hand.",
      );
    }
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setReply(text);
      if (text.trim()) readReply(text);
    } catch {
      toast.message("Long-press in the box and choose Paste.");
    }
  };

  const save = () => {
    const criteria = Object.fromEntries(
      Object.entries(draft.criteria).filter((e): e is [string, number] => e[1] != null),
    );
    start(async () => {
      const res = await saveCheck({
        taskId,
        submission: props.getSubmission(),
        check: {
          provider: mode === "hand" && !draft.raw_reply ? (provider === "other" ? "other" : provider) : provider,
          overall: draft.overall,
          criteria,
          bands: draft.bands,
          ielts_band: draft.ielts_band,
          cefr: draft.cefr || null,
          focus_next: draft.focus_next || null,
          raw_reply: draft.raw_reply,
          notes: draft.notes || null,
          mistakes: draft.mistakes.filter((m) => m.wrong.trim() && m.right.trim()),
        },
        minutesSpent: props.getMinutes?.(),
      });
      if ("error" in res) {
        toast.error(res.error);
        return;
      }
      localStorage.removeItem(storageKey);
      setSaved(res);
      setSavedUpgrades(draft.upgrades);
      setSheet(null);
      props.onSaved?.();
      router.refresh();
    });
  };

  if (saved) {
    const diff = saved.rolling != null && saved.previousRolling != null ? saved.rolling - saved.previousRolling : null;
    const hasDetails = !saved.isFirst || saved.mistakesAdded > 0 || saved.usedPhrases.length > 0 || savedUpgrades.length > 0;
    const backButton = (
      <Button asChild size="lg" className="tap h-14 w-full rounded-2xl text-base">
        <Link href="/today">
          Back to Today <ArrowRight aria-hidden />
        </Link>
      </Button>
    );
    return (
      <section aria-live="polite" className="grid gap-3">
        <div className="hero rise p-5 sm:p-7">
          <p className="eyebrow flex items-center gap-1.5">
            <CircleCheck className="size-4 text-flame" aria-hidden />
            {saved.isFirst ? "Score saved" : "Re-check saved"}
          </p>
          <div className="mt-3 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="relative w-fit">
                <p className="numeral text-7xl leading-none font-medium tracking-tight sm:text-8xl">{formatScore(saved.overall)}</p>
                {saved.isFirst && <Burst />}
              </div>
              <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-hero-muted">
                <span className="rounded-full bg-flame px-2.5 py-0.5 text-xs font-semibold text-on-color">{scoreToLevel(saved.overall)}</span>
                about IELTS {scoreToBand(saved.overall)}
              </p>
            </div>
            {saved.rolling != null && (
              <div className="shrink-0 rounded-2xl bg-hero-foreground/8 px-3.5 py-3 text-right ring-1 ring-hero-foreground/12 sm:px-4">
                <p className="eyebrow">Rolling average</p>
                <p className="numeral mt-1 text-3xl leading-none font-medium sm:text-4xl">{formatScore(saved.rolling)}</p>
                {diff != null && Math.abs(diff) >= 0.05 && (
                  <p className={cn("mt-2 inline-flex items-center gap-1 text-sm font-medium tabular-nums", diff > 0 ? "text-[oklch(0.86_0.13_155)]" : "text-[oklch(0.84_0.1_25)]")}>
                    {diff > 0 ? <TrendingUp className="size-4" aria-hidden /> : <TrendingDown className="size-4" aria-hidden />}
                    {diff > 0 ? "+" : "−"}
                    {Math.abs(diff).toFixed(2)}
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="meter mt-6" aria-hidden>
            <div style={{ width: `${Math.min(100, saved.overall * 10)}%` }} />
          </div>
          <div className="numeral mt-1.5 flex justify-between text-[11px] text-hero-muted" aria-hidden>
            <span>0</span>
            <span>10 = C2</span>
          </div>
        </div>

        {hasDetails ? (
          <div className="surface rise grid gap-4 p-4 sm:p-5">
            {!saved.isFirst && (
              <p className="text-sm leading-relaxed text-muted-foreground">Only the first check of a task counts in your trends. This one is kept in your journal.</p>
            )}
            {saved.mistakesAdded > 0 && (
              <div className="flex items-start gap-3">
                <span className="tint-icon size-9 shrink-0" style={{ "--tint": "var(--grammar)" } as React.CSSProperties}>
                  <Repeat2 className="size-4 text-grammar-ink" aria-hidden />
                </span>
                <p className="pt-1.5 text-sm leading-relaxed">
                  {saved.mistakesAdded} {saved.mistakesAdded === 1 ? "mistake" : "mistakes"} added to your{" "}
                  <Link href="/mistakes" className="font-medium underline underline-offset-4">
                    Mistake Bank
                  </Link>
                  . You will review them tomorrow.
                </p>
              </div>
            )}
            {saved.usedPhrases.length > 0 && (
              <div className="flex items-start gap-3">
                <span className="tint-icon size-9 shrink-0" style={{ "--tint": "var(--vocabulary)" } as React.CSSProperties}>
                  <Sparkles className="size-4 text-vocabulary-ink" aria-hidden />
                </span>
                <p className="pt-1.5 text-sm leading-relaxed">
                  Used in the wild: <span className="font-medium">{saved.usedPhrases.join(", ")}</span>
                </p>
              </div>
            )}
            {savedUpgrades.length > 0 && (
              <div className={cn((saved.mistakesAdded > 0 || saved.usedPhrases.length > 0 || !saved.isFirst) && "border-t border-dashed pt-4")}>
                <p className="text-sm font-medium">Upgrades: add them to your deck</p>
                <ul className="mt-2.5 grid gap-2">
                  {savedUpgrades.map((u, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 rounded-xl border bg-card py-1.5 pr-1.5 pl-3.5 shadow-card">
                      <span className="min-w-0 text-sm leading-snug">
                        <span className="text-muted-foreground line-through">{u.from}</span> <span aria-hidden>→</span>{" "}
                        <span className="font-serif text-[16px] font-medium">{u.to}</span>
                      </span>
                      <Button
                        size="sm"
                        variant={added.has(i) ? "secondary" : "outline"}
                        className={cn("tap shrink-0 rounded-lg", added.has(i) && "text-success disabled:opacity-100")}
                        disabled={added.has(i)}
                        onClick={async () => {
                          const r = await addUpgradeToDeck(u.from, u.to);
                          if (r.error) toast.error(r.error);
                          setAdded((s) => new Set(s).add(i));
                        }}
                        aria-label={added.has(i) ? `"${u.to}" added to deck` : `Add "${u.to}" to deck`}
                      >
                        {added.has(i) ? (
                          <>
                            <Check aria-hidden /> Added
                          </>
                        ) : (
                          <Plus />
                        )}
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {backButton}
          </div>
        ) : (
          backButton
        )}
      </section>
    );
  }

  return (
    <section className="surface grid gap-4 p-4 sm:p-5">
      <Steps current={copied ? 1 : 0} />
      <p className="text-center text-sm leading-relaxed text-pretty text-muted-foreground">
        {copied ? "Prompt copied. Now paste the AI's whole reply to save your score." : "We copy a ready prompt with your work. Bring the reply back to save your score."}
      </p>

      <div className="grid gap-2.5">
        <Button
          size="lg"
          variant={copied ? "outline" : "default"}
          className={cn("tap rounded-2xl text-base", copied ? "h-12" : "h-14 shadow-raised")}
          disabled={!props.canCheck}
          onClick={() => {
            setFallbackPrompt(null);
            setSheet("copy");
          }}
        >
          <Sparkles /> {props.checkLabel ?? "Check with AI"}
        </Button>
        {!props.canCheck && props.disabledReason && <p className="text-center text-sm text-muted-foreground">{props.disabledReason}</p>}

        <Button
          size="lg"
          variant={copied ? "default" : "outline"}
          className={cn("tap rounded-2xl text-base", copied ? "h-14 bg-flame text-on-color shadow-raised hover:bg-flame/90" : "h-12")}
          onClick={() => openResult("paste")}
        >
          <ClipboardPaste /> Paste AI reply
        </Button>
        <Button variant="ghost" className="tap justify-self-center rounded-xl px-4 text-muted-foreground" onClick={() => openResult("hand")}>
          <Hand /> Enter score by hand
        </Button>
      </div>

      <Sheet open={sheet === "copy"} onOpenChange={(o) => !o && setSheet(null)}>
        <SheetContent side="bottom" showCloseButton={false} className={SHEET}>
          <SheetGrip />
          <SheetHeader className="gap-1 p-0">
            <p className="eyebrow">Step 1 of 3</p>
            <SheetTitle className="font-heading text-2xl font-medium">Check with AI</SheetTitle>
            <SheetDescription className="text-[15px] leading-relaxed">We copy a ready prompt. Paste it in the chat, then bring the whole reply back here.</SheetDescription>
          </SheetHeader>
          {fallbackPrompt ? (
            <div className="grid gap-3">
              <p className="rounded-xl border border-grammar/40 bg-grammar/10 px-3.5 py-2.5 text-sm leading-relaxed">
                Your browser blocked copying. Select the prompt below and copy it yourself.
              </p>
              <Textarea
                ref={fallbackRef}
                readOnly
                aria-label="Prompt to copy"
                value={fallbackPrompt}
                className="h-56 rounded-2xl bg-muted/40 font-mono text-xs leading-relaxed md:text-xs"
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button
                variant="outline"
                className="tap h-12 rounded-xl"
                onClick={() => {
                  fallbackRef.current?.focus();
                  fallbackRef.current?.select();
                }}
              >
                Select all
              </Button>
              <Button className="tap h-12 rounded-xl" onClick={() => { setCopied(true); localStorage.setItem(storageKey, "1"); setSheet(null); }}>
                Done, I copied it
              </Button>
            </div>
          ) : (
            <div className="grid gap-2.5">
              <ChoiceRow
                primary
                icon={MessagesSquare}
                title={`Copy and open ${PROVIDERS[defaultProvider].name}`}
                hint="Your usual assistant. Opens in a new tab."
                onClick={() => copyAndOpen(defaultProvider)}
              />
              <ChoiceRow icon={MessagesSquare} title={`Copy and open ${PROVIDERS[other].name}`} hint="Opens in a new tab." onClick={() => copyAndOpen(other)} />
              <ChoiceRow
                icon={Copy}
                title="Copy only"
                hint="Paste it in any chat yourself."
                opens={false}
                onClick={() => {
                  setProvider("other");
                  copyAndOpen(null);
                }}
              />
              <button
                type="button"
                className="tap mt-1 inline-flex items-center gap-2 justify-self-start rounded-lg px-1 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                onClick={() => setPreview((v) => !v)}
                aria-expanded={preview}
              >
                {preview ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />} Preview prompt
              </button>
              {preview && (
                <div className="overflow-hidden rounded-2xl border bg-muted/40">
                  <p className="eyebrow border-b bg-muted/70 px-4 py-2">The prompt we copy</p>
                  <pre tabIndex={0} role="region" aria-label="Prompt preview" className="max-h-72 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed whitespace-pre-wrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
                    {props.buildPrompt()}
                  </pre>
                </div>
              )}
            </div>
          )}
          <SheetX />
        </SheetContent>
      </Sheet>

      <Sheet open={sheet === "result"} onOpenChange={(o) => !o && setSheet(null)}>
        <SheetContent side="bottom" showCloseButton={false} className={SHEET}>
          <SheetGrip />
          <SheetHeader className="gap-1 p-0">
            <p className="eyebrow">Step 2 of 3</p>
            <SheetTitle className="font-heading text-2xl font-medium">
              {mode === "paste" ? "Paste the AI reply" : mode === "confirm" ? "Check and save" : "Enter your score"}
            </SheetTitle>
            <SheetDescription className="text-[15px] leading-relaxed">
              {mode === "paste"
                ? "Copy the AI's whole reply and paste it here. We read the RESULT block at the end."
                : mode === "confirm"
                  ? "We filled in everything from the reply. Fix anything that looks wrong, then save."
                  : "Use the overall score from the AI's reply, from 0 to 10."}
            </SheetDescription>
          </SheetHeader>

          {mode === "paste" && (
            <div className="grid gap-3">
              <Button variant={reply.trim() ? "outline" : "default"} className={cn("tap h-14 rounded-2xl text-base", !reply.trim() && "shadow-raised")} onClick={pasteFromClipboard}>
                <ClipboardPaste /> Paste from clipboard
              </Button>
              <Textarea
                aria-label="AI reply"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onPaste={(e) => {
                  const text = e.clipboardData.getData("text");
                  if (text) {
                    e.preventDefault();
                    setReply(text);
                    readReply(text);
                  }
                }}
                placeholder="…or paste here"
                className="h-40 rounded-2xl border-dashed bg-muted/40 px-4 py-3 text-sm leading-relaxed"
              />
              <Button variant={reply.trim() ? "default" : "outline"} className="tap h-12 rounded-xl" disabled={!reply.trim()} onClick={() => readReply(reply)}>
                Read reply
              </Button>
              <button
                type="button"
                className="tap justify-self-center rounded-lg px-2 text-sm text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                onClick={() => openResult("hand")}
              >
                Enter the score by hand instead
              </button>
            </div>
          )}

          {(mode === "confirm" || mode === "hand") && (
            <div className="grid gap-5">
              {parseNote && (
                <p role="status" className="rounded-xl border border-grammar/40 bg-grammar/10 px-3.5 py-2.5 text-sm leading-relaxed">
                  {parseNote}
                </p>
              )}
              <ResultEditor draft={draft} onChange={setDraft} full={mode === "confirm"} criteriaKeys={criteriaKeys} />
              <Button size="lg" className="tap h-14 rounded-2xl text-base shadow-raised" onClick={save} disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : <Check />} Save score
              </Button>
            </div>
          )}
          <SheetX />
        </SheetContent>
      </Sheet>
    </section>
  );
}
