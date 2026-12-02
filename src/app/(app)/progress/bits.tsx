import { ArrowDownRight, ArrowRight, ArrowUpRight, ClipboardList, type LucideIcon } from "lucide-react";
import type { Provider } from "@/lib/prompts";
import { cn } from "@/lib/utils";
import { CoachReportButton } from "./client-bits";

/** A stat: small caps label, big serif number, one quiet line under it. */
export function StatTile({
  label,
  icon: Icon,
  children,
  hint,
  accent = false,
  className,
}: {
  label: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  hint?: React.ReactNode;
  /** Flame-colored icon: for the one stat that is the point of the row. */
  accent?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("surface flex min-w-0 flex-col p-4", className)}>
      <p className="eyebrow flex items-center gap-1.5 whitespace-nowrap">
        {Icon && <Icon className={cn("size-4 shrink-0", accent && "text-flame-ink")} aria-hidden />}
        {label}
      </p>
      <div className="numeral mt-3 text-[2.25rem] leading-none font-medium">{children}</div>
      {hint && <p className="mt-2 text-xs leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** A change against an earlier number: arrow, sign and words, never color alone. */
export function Delta({ value, suffix, className }: { value: number | null; suffix?: string; className?: string }) {
  if (value == null) return null;
  const flat = Math.abs(value) < 0.05;
  const up = value > 0;
  const Icon = flat ? ArrowRight : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums",
        flat ? "bg-muted text-muted-foreground" : up ? "bg-success/12 text-success" : "bg-destructive/10 text-destructive",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      <span className="sr-only">{flat ? "No change:" : up ? "Up" : "Down"}</span>
      {flat ? "0.0" : `${up ? "+" : "−"}${Math.abs(value).toFixed(1)}`}
      {suffix && <span className="font-normal">{suffix}</span>}
    </span>
  );
}

/** The coach report: its own card, with the copy buttons. */
export function CoachCard({ text, provider, description }: { text: string; provider: Provider; description: string }) {
  return (
    <section className="surface-raised relative mt-8 overflow-hidden p-5 sm:p-6" aria-labelledby="coach-report-title">
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="relative">
        <div className="flex items-start gap-4">
          <span className="tint-icon size-12 shrink-0" aria-hidden>
            <ClipboardList className="size-5 text-flame-ink" />
          </span>
          <div className="min-w-0">
            <h2 id="coach-report-title" className="text-[1.35rem] leading-tight font-medium tracking-tight">
              Coach report
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
        <div className="mt-5">
          <CoachReportButton text={text} provider={provider} />
        </div>
      </div>
    </section>
  );
}
