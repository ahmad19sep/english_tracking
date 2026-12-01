import { APP_NAME } from "@/config/app";
import { cn } from "@/lib/utils";

/** The mark: three rising steps, the last one lit. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <rect x="7" y="18" width="5" height="7" rx="1.5" className="fill-primary-foreground/45" />
      <rect x="13.5" y="13" width="5" height="12" rx="1.5" className="fill-primary-foreground/70" />
      <rect x="20" y="7" width="5" height="18" rx="1.5" className="fill-flame" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-heading text-xl font-semibold tracking-tight">{APP_NAME}</span>
    </span>
  );
}
