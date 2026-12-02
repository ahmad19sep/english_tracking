import Link from "next/link";
import { ClipboardCheck, ListChecks, LockKeyhole, TrendingUp } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { APP_NAME } from "@/config/app";

const POINTS = [
  {
    icon: ListChecks,
    title: "A clear plan every day",
    body: "What to write, say, review, read and hear. Sized to your minutes.",
  },
  {
    icon: ClipboardCheck,
    title: "Checked by the AI you already use",
    body: "Copy a ready prompt into ChatGPT or Claude. Paste the reply back.",
  },
  {
    icon: TrendingUp,
    title: "One fixed 0–10 scale",
    body: "Missed days stay visible. Your level rises only on evidence.",
  },
];

/**
 * Shared frame for the sign-in screens. Works in server and client components.
 * Phone: one clean column. Desktop: the ink brand panel on the left, the form on the right.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-4 lg:p-4">
      {/* Brand panel (desktop only) */}
      <section aria-label={`About ${APP_NAME}`} className="hero hidden flex-col justify-between gap-10 p-10 lg:flex xl:p-14">
        <Link
          href="/"
          className="tap inline-flex items-center self-start rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        >
          <Wordmark tone="hero" />
        </Link>

        <div className="max-w-lg">
          <p className="eyebrow">B2 to C2 · IELTS 8–9</p>
          <p className="mt-4 font-heading text-[2.4rem] leading-[1.06] font-medium tracking-tight xl:text-[3rem]">
            <span className="block">Ninety minutes a&nbsp;day.</span>
            <span className="block">
              <em className="text-flame">Real</em> progress.
            </span>
          </p>
          <ul className="mt-10 grid gap-5">
            {POINTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-hero-foreground/10 bg-hero-foreground/[0.07]">
                  <Icon className="size-5 text-flame" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block font-medium">{title}</span>
                  <span className="mt-0.5 block max-w-sm text-sm leading-relaxed text-hero-muted">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="flex items-center gap-2.5 text-sm text-hero-muted">
          <LockKeyhole className="size-4 shrink-0" aria-hidden />
          No AI inside the app. Your data is private, and you can export or delete it at any time.
        </p>
      </section>

      {/* Form column */}
      <div className="flex min-h-dvh flex-col px-5 pt-6 pb-10 sm:px-8 lg:min-h-0 lg:py-10">
        <Link
          href="/"
          className="tap inline-flex items-center self-start rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:hidden"
        >
          <Wordmark />
        </Link>
        {/* Phones: the form starts near the top, so it stays in view above the keyboard. Larger screens center it. */}
        <div className="rise mx-auto w-full max-w-[26rem] pt-9 sm:my-auto sm:pt-10 lg:pt-0">
          <h1 className="text-[2.1rem] leading-[1.1] font-medium tracking-tight text-balance sm:text-[2.5rem]">{title}</h1>
          {subtitle && <p className="mt-3 text-[17px] leading-relaxed text-pretty text-muted-foreground">{subtitle}</p>}
          <div className="surface-raised mt-7 p-5 sm:mt-8 sm:p-6">{children}</div>
          {footer && <div className="mt-6 text-center text-[15px] text-muted-foreground">{footer}</div>}
        </div>
        {/* The desktop brand panel carries this promise; smaller screens get it as a quiet closing line. */}
        <p className="mx-auto mt-auto flex w-full max-w-[26rem] items-start gap-2.5 pt-10 text-[13px] leading-relaxed text-muted-foreground lg:hidden">
          <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden />
          No AI inside the app. Your data is private, and you can export or delete it at any time.
        </p>
      </div>
    </main>
  );
}
