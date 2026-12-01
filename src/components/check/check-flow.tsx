"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowUpRight, ClipboardPaste, Copy, Eye, EyeOff, Hand, Loader2, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { addUpgradeToDeck, saveCheck, type SaveCheckInput, type SaveCheckResult } from "@/app/(app)/task/actions";
import { PROVIDERS, providerUrl, type Provider } from "@/lib/prompts";
import { parseResult, type ParsedResult } from "@/lib/domain/result-parser";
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
    return (
      <section aria-live="polite" className="rounded-2xl border bg-card p-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{saved.isFirst ? "Score saved" : "Re-check saved"}</p>
            <p className="numeral text-6xl leading-none font-medium">{formatScore(saved.overall)}</p>
          </div>
          {saved.rolling != null && (
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Rolling average</p>
              <p className="numeral text-3xl">{formatScore(saved.rolling)}</p>
              {diff != null && Math.abs(diff) >= 0.05 && (
                <p className={cn("text-sm", diff > 0 ? "text-success" : "text-destructive")}>
                  {diff > 0 ? "▲" : "▼"} {Math.abs(diff).toFixed(2)}
                </p>
              )}
            </div>
          )}
        </div>
        {!saved.isFirst && (
          <p className="mt-3 text-sm text-muted-foreground">Only the first check of a task counts in your trends. This one is kept in your journal.</p>
        )}
        {saved.mistakesAdded > 0 && (
          <p className="mt-3 text-sm">
            {saved.mistakesAdded} {saved.mistakesAdded === 1 ? "mistake" : "mistakes"} added to your{" "}
            <Link href="/mistakes" className="font-medium underline underline-offset-4">
              Mistake Bank
            </Link>
            . You will review them tomorrow.
          </p>
        )}
        {saved.usedPhrases.length > 0 && (
          <p className="mt-3 text-sm">
            <Sparkles className="mr-1 inline size-4 text-vocabulary-ink" aria-hidden />
            Used in the wild: <span className="font-medium">{saved.usedPhrases.join(", ")}</span>
          </p>
        )}
        {savedUpgrades.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium">Upgrades: add them to your deck</p>
            <ul className="mt-2 grid gap-2">
              {savedUpgrades.map((u, i) => (
                <li key={i} className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="text-muted-foreground line-through">{u.from}</span> → <span className="font-medium">{u.to}</span>
                  </span>
                  <Button
                    size="sm"
                    variant={added.has(i) ? "secondary" : "outline"}
                    className="tap shrink-0 rounded-lg"
                    disabled={added.has(i)}
                    onClick={async () => {
                      const r = await addUpgradeToDeck(u.from, u.to);
                      if (r.error) toast.error(r.error);
                      setAdded((s) => new Set(s).add(i));
                    }}
                    aria-label={added.has(i) ? `"${u.to}" added to deck` : `Add "${u.to}" to deck`}
                  >
                    {added.has(i) ? "Added" : <Plus />}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-5 flex gap-2">
          <Button asChild className="tap flex-1 rounded-xl">
            <Link href="/today">Back to Today</Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <div className="grid gap-3">
      <Button
        size="lg"
        className="tap h-14 rounded-2xl text-base"
        disabled={!props.canCheck}
        onClick={() => {
          setFallbackPrompt(null);
          setSheet("copy");
        }}
      >
        <Sparkles /> {props.checkLabel ?? "Check with AI"}
      </Button>
      {!props.canCheck && props.disabledReason && <p className="text-center text-sm text-muted-foreground">{props.disabledReason}</p>}

      <div className={cn("grid grid-cols-2 gap-2", !copied && "opacity-80")}>
        <Button variant={copied ? "default" : "outline"} className={cn("tap h-12 rounded-xl", copied && "bg-flame text-on-color hover:bg-flame/90")} onClick={() => openResult("paste")}>
          <ClipboardPaste /> Paste AI reply
        </Button>
        <Button variant="outline" className="tap h-12 rounded-xl" onClick={() => openResult("hand")}>
          <Hand /> Enter score by hand
        </Button>
      </div>

      <Sheet open={sheet === "copy"} onOpenChange={(o) => !o && setSheet(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[90dvh] max-w-xl overflow-y-auto rounded-t-3xl px-5 pb-8">
          <SheetHeader className="px-0">
            <SheetTitle className="font-heading text-2xl font-medium">Check with AI</SheetTitle>
            <SheetDescription>We copy a ready prompt. Paste it in the chat, then bring the whole reply back here.</SheetDescription>
          </SheetHeader>
          {fallbackPrompt ? (
            <div className="grid gap-3">
              <p className="text-sm">Your browser blocked copying. Select the prompt below and copy it yourself.</p>
              <Textarea ref={fallbackRef} readOnly value={fallbackPrompt} className="h-56 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
              <Button
                variant="outline"
                className="tap rounded-xl"
                onClick={() => {
                  fallbackRef.current?.focus();
                  fallbackRef.current?.select();
                }}
              >
                Select all
              </Button>
              <Button className="tap rounded-xl" onClick={() => { setCopied(true); localStorage.setItem(storageKey, "1"); setSheet(null); }}>
                Done, I copied it
              </Button>
            </div>
          ) : (
            <div className="grid gap-2.5">
              <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={() => copyAndOpen(defaultProvider)}>
                <Copy /> Copy and open {PROVIDERS[defaultProvider].name} <ArrowUpRight className="ml-auto" />
              </Button>
              <Button size="lg" variant="outline" className="tap h-12 rounded-2xl" onClick={() => copyAndOpen(other)}>
                Copy and open {PROVIDERS[other].name} <ArrowUpRight className="ml-auto" />
              </Button>
              <Button size="lg" variant="ghost" className="tap h-12 rounded-2xl" onClick={() => { setProvider("other"); copyAndOpen(null); }}>
                Copy only
              </Button>
              <button
                type="button"
                className="tap mt-2 inline-flex items-center gap-2 justify-self-start text-sm text-muted-foreground"
                onClick={() => setPreview((v) => !v)}
                aria-expanded={preview}
              >
                {preview ? <EyeOff className="size-4" /> : <Eye className="size-4" />} Preview prompt
              </button>
              {preview && (
                <pre className="max-h-72 overflow-auto rounded-xl border bg-muted/50 p-3 text-xs whitespace-pre-wrap">{props.buildPrompt()}</pre>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={sheet === "result"} onOpenChange={(o) => !o && setSheet(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-xl overflow-y-auto rounded-t-3xl px-5 pb-8">
          <SheetHeader className="px-0">
            <SheetTitle className="font-heading text-2xl font-medium">
              {mode === "paste" ? "Paste the AI reply" : mode === "confirm" ? "Check and save" : "Enter your score"}
            </SheetTitle>
            <SheetDescription>
              {mode === "paste"
                ? "Copy the AI's whole reply and paste it here. We read the RESULT block at the end."
                : mode === "confirm"
                  ? "We filled in everything from the reply. Fix anything that looks wrong, then save."
                  : "Use the overall score from the AI's reply, from 0 to 10."}
            </SheetDescription>
          </SheetHeader>

          {mode === "paste" && (
            <div className="grid gap-3">
              <Button variant="outline" className="tap h-12 rounded-xl" onClick={pasteFromClipboard}>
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
                className="h-40 rounded-xl text-sm"
              />
              <Button className="tap h-12 rounded-xl" disabled={!reply.trim()} onClick={() => readReply(reply)}>
                Read reply
              </Button>
              <button type="button" className="tap text-sm text-muted-foreground underline underline-offset-4" onClick={() => openResult("hand")}>
                Enter the score by hand instead
              </button>
            </div>
          )}

          {(mode === "confirm" || mode === "hand") && (
            <div className="grid gap-4">
              {parseNote && (
                <p role="status" className="rounded-xl border border-grammar/40 bg-grammar/10 px-3 py-2 text-sm">
                  {parseNote}
                </p>
              )}
              <ResultEditor draft={draft} onChange={setDraft} full={mode === "confirm"} criteriaKeys={criteriaKeys} />
              <Button size="lg" className="tap h-14 rounded-2xl text-base" onClick={save} disabled={pending}>
                {pending && <Loader2 className="animate-spin" />} Save score
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
