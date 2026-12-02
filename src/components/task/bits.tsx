import { Check, type LucideIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Small shared pieces for the task screens. No hooks: safe in server and client components. */

export const tintOf = (cssVar: string) => ({ "--tint": cssVar }) as React.CSSProperties;

/** Small rounded meta chip: minutes, word range, level. */
export function MetaChip({ icon: Icon, children, className }: { icon?: LucideIcon; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex min-h-7 items-center gap-1.5 rounded-full border bg-card/70 px-2.5 py-1 text-xs font-medium text-muted-foreground", className)}>
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      {children}
    </span>
  );
}

/** A numbered step card: Plan, Speak, Transcript... Set `tint` and `ink` to the track hue. */
export function StepCard({
  n,
  title,
  hint,
  right,
  children,
  tint,
  ink = "text-foreground",
  feature = false,
  bare = false,
  className,
}: {
  n: number;
  title: React.ReactNode;
  hint?: React.ReactNode;
  right?: React.ReactNode;
  children?: React.ReactNode;
  tint?: string;
  ink?: string;
  /** The one step that carries the main action: tinted and raised. */
  feature?: boolean;
  /** No card around the step: for steps whose content is a grid of cards. */
  bare?: boolean;
  className?: string;
}) {
  return (
    <section style={tint ? tintOf(tint) : undefined} className={cn(bare ? "" : feature ? "tint shadow-raised!" : "surface", !bare && "p-4 sm:p-5", className)}>
      <div className="flex items-start gap-3">
        <span className={cn("tint-icon numeral size-9 shrink-0 text-[17px] font-medium", ink)} aria-hidden>
          {n}
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="text-lg leading-tight font-medium">
            <span className="sr-only">Step {n}: </span>
            {title}
          </h2>
          {hint && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{hint}</p>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

/** Header of a card-by-card session: what this card is, how far along, and a thin flame bar. */
export function SessionProgress({ label, value, total, count }: { label: React.ReactNode; value: number; total: number; count?: React.ReactNode }) {
  const pct = total > 0 ? Math.min(100, Math.max(0, (value / total) * 100)) : 0;
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow min-w-0 truncate">{label}</span>
        <span className="numeral shrink-0 text-sm text-muted-foreground tabular-nums">{count ?? `${value} / ${total}`}</span>
      </div>
      <div className="meter mt-2 h-1.5!" aria-hidden>
        <div style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Round result mark for quiz feedback: check or cross. Always paired with text. */
export function ResultMark({ ok, className }: { ok: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full",
        ok ? "bg-success text-card" : "bg-destructive text-card",
        className,
      )}
      aria-hidden
    >
      {ok ? <Check className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" strokeWidth={3} />}
    </span>
  );
}
