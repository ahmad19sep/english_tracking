import { formatScore } from "@/lib/utils";
import { scoreToLevel } from "@/lib/domain/scale";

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

/** The saved view of a task: text, score, sub-scores, feedback and extracted mistakes. */
export function CheckHistory({ items, timeZone }: { items: HistoryItem[]; timeZone: string }) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-3">
      <h2 className="text-xl font-medium">{items.length === 1 ? "Your check" : `Your checks (${items.length})`}</h2>
      {items.map((c) => (
        <article key={c.id} className="rounded-2xl border bg-card p-4">
          <header className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">
                {new Date(c.created_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone })} · {LABEL[c.provider] ?? c.provider}
                {!c.is_first && " · re-check (not in trends)"}
              </p>
              {c.focus_next && <p className="mt-1 text-sm"><span className="font-medium">Focus next:</span> {c.focus_next}</p>}
            </div>
            <div className="text-right">
              <p className="numeral text-4xl leading-none">{formatScore(c.overall)}</p>
              <p className="text-xs text-muted-foreground">
                {scoreToLevel(c.overall)}
                {c.ielts_band != null && ` · band ${c.ielts_band}`}
              </p>
            </div>
          </header>
          {Object.keys(c.criteria).length > 0 && (
            <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(c.criteria).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-muted/50 px-3 py-2">
                  <dt className="text-xs text-muted-foreground capitalize">{k}</dt>
                  <dd className="numeral text-lg">{formatScore(v)}</dd>
                </div>
              ))}
            </dl>
          )}
          {c.mistakes.length > 0 && (
            <ul className="mt-3 grid gap-1.5 text-sm">
              {c.mistakes.map((m, i) => (
                <li key={i}>
                  <span className="text-muted-foreground line-through decoration-destructive/50">{m.wrong}</span> →{" "}
                  <span className="font-medium">{m.right}</span>
                  {m.why && <span className="text-muted-foreground"> · {m.why}</span>}
                </li>
              ))}
            </ul>
          )}
          {c.notes && <p className="mt-3 text-sm text-muted-foreground">{c.notes}</p>}
          {c.submission?.text && (
            <details className="mt-3">
              <summary className="tap flex cursor-pointer items-center text-sm font-medium">
                Your text ({c.submission.word_count} words{c.submission.wpm ? ` · ${c.submission.wpm} wpm` : ""})
              </summary>
              <p className="mt-2 font-serif text-[15px] leading-7 whitespace-pre-wrap">{c.submission.text}</p>
            </details>
          )}
          {c.raw_reply && (
            <details className="mt-2">
              <summary className="tap flex cursor-pointer items-center text-sm font-medium">Full AI feedback</summary>
              <p className="mt-2 max-h-96 overflow-auto rounded-xl bg-muted/40 p-3 text-sm whitespace-pre-wrap">{c.raw_reply}</p>
            </details>
          )}
        </article>
      ))}
    </section>
  );
}
