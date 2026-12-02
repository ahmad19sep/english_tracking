import { APP_NAME } from "@/config/app";
import { cn } from "@/lib/utils";

type Tone = "default" | "hero";

/**
 * The mark: three rising steps, the last one lit.
 * `tone="hero"` is for the deep ink hero panel, where the default ink tile would disappear.
 */
export function LogoMark({ className, tone = "default" }: { className?: string; tone?: Tone }) {
  const onHero = tone === "hero";
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="9" className={onHero ? "fill-hero-foreground/[0.12]" : "fill-primary"} />
      {onHero && <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" className="stroke-hero-foreground/20" />}
      <rect x="7" y="18" width="5" height="7" rx="1.5" className={onHero ? "fill-hero-foreground/45" : "fill-primary-foreground/45"} />
      <rect x="13.5" y="13" width="5" height="12" rx="1.5" className={onHero ? "fill-hero-foreground/75" : "fill-primary-foreground/70"} />
      <rect x="20" y="7" width="5" height="18" rx="1.5" className="fill-flame" />
    </svg>
  );
}

export function Wordmark({ className, tone = "default" }: { className?: string; tone?: Tone }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark tone={tone} />
      <span className="font-heading text-xl font-semibold tracking-tight">{APP_NAME}</span>
    </span>
  );
}
