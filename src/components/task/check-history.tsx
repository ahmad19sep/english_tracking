import { ChevronDown, Target } from "lucide-react";
import { formatScore } from "@/lib/utils";
import { scoreToLevel } from "@/lib/domain/scale";
import { ResultMark } from "./bits";

export type HistoryItem = {
  id: string;
  created_at: string;
  is_first: boolean;
  overall: number;
  criteria: Record<string, number>;
  ielts_band: number | null;
  focus_next: string | null;
  notes: string | null;
  raw_reply: string | null;
  provider: string;
  submission: { text: string; word_count: number; wpm: number | null; duration_seconds: number | null } | null;
  mistakes: Array<{ category: string; wrong: string; right: string; why: string }>;
};

const LABEL: Record<string, string> = { chatgpt: "ChatGPT", claude: "Claude", other: "AI", self: "Self" };

const SUMMARY =
  "tap flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-medium outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden";

/** The saved view of a task: text, score, sub-scores, feedback and extracted mistakes. */
export function CheckHistory({ items, timeZone }: { items: HistoryItem[]; timeZone: string }) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-3">
      <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">{items.length === 1 ? "Your check" : `Your checks (${items.length})`}</h2>
      {items.map((c) => (
        <article key={c.id} className="surface overflow-hidden">
          <header className="flex items-stretch gap-4 p-4 sm:p-5">
            <div className="grid w-[5.25rem] shrink-0 place-content-center rounded-2xl bg-primary px-2 py-3 text-center text-primary-foreground">
              <p className="numeral text-[2.5rem] leading-none font-medium">{formatScore(c.overall)}</p>
              <p className="mt-1.5 text-[11px] leading-tight font-medium opacity-90">
                {scoreToLevel(c.overall)}
                {c.ielts_band != null && ` · band ${c.ielts_band}`}
              </p>
            </div>
            <div className="min-w-0 flex-1 self-center">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {new Date(c.created_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone })} · {LABEL[c.provider] ?? c.provider}
                {!c.is_first && " · re-check (not in trends)"}
              </p>
              {c.focus_next ? (
                <p className="mt-1.5 flex items-start gap-2 text-[15px] leading-snug">
                  <Target className="mt-0.5 size-4 shrink-0 text-flame-ink" aria-hidden />
                  <span>
                    <span className="font-medium">Focus next:</span> {c.focus_next}
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-[15px] font-medium">{c.is_first ? "First check" : "Re-check"}</p>
              )}
            </div>
          </header>

          {Object.keys(c.criteria).length > 0 && (
            <dl className="grid grid-cols-2 gap-x-5 gap-y-3 border-t px-4 py-4 sm:grid-cols-4 sm:px-5">
              {Object.entries(c.criteria).map(([k, v]) => (
                <div key={k} className="relative flex items-baseline justify-between gap-2 pb-2.5">
                  <dt className="truncate text-xs text-muted-foreground capitalize">{k}</dt>
                  <dd className="numeral text-lg leading-none font-medium">
                    {formatScore(v)}
                    <span className="meter absolute inset-x-0 bottom-0 block" style={{ height: "0.25rem" }} aria-hidden>
                      <span className="block" style={{ width: `${Math.min(100, Math.max(0, v * 10))}%` }} />
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {c.mistakes.length > 0 && (
            <ul className="grid gap-2.5 border-t px-4 py-4 text-sm leading-relaxed sm:px-5">
              {c.mistakes.map((m, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <ResultMark ok={false} className="mt-0.5 size-5" />
                  <span className="min-w-0">
                    <span className="text-muted-foreground line-through decoration-destructive/50">{m.wrong}</span> →{" "}
                    <span className="font-medium">{m.right}</span>
                    {m.why && <span className="block text-[13px] text-muted-foreground">{m.why}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {c.notes && <p className="border-t px-4 py-3.5 text-sm leading-relaxed text-muted-foreground sm:px-5">{c.notes}</p>}

          {(c.submission?.text || c.raw_reply) && (
            <div className="grid gap-0.5 border-t bg-muted/30 p-1.5">
              {c.submission?.text && (
                <details className="group">
                  <summary className={SUMMARY}>
                    <span>
                      Your text ({c.submission.word_count} words{c.submission.wpm ? ` · ${c.submission.wpm} wpm` : ""})
                    </span>
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="max-w-[68ch] px-3.5 pt-1 pb-3 font-serif text-[16px] leading-[1.75] whitespace-pre-wrap">{c.submission.text}</p>
                </details>
              )}
              {c.raw_reply && (
                <details className="group">
                  <summary className={SUMMARY}>
                    <span>Full AI feedback</span>
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p tabIndex={0} className="mx-2 mb-2 max-h-96 overflow-auto rounded-xl border bg-card p-3.5 text-sm leading-relaxed whitespace-pre-wrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                    {c.raw_reply}
                  </p>
                </details>
              )}
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
