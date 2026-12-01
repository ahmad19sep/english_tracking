import Link from "next/link";
import { ArrowRight, BookOpenCheck, Mic, PenLine, TrendingUp } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/config/app";

const POINTS = [
  { icon: PenLine, title: "One task at a time", body: "Each day tells you exactly what to write, say, review and read." },
  { icon: BookOpenCheck, title: "Checked by the AI you already use", body: "Copy a ready prompt into ChatGPT or Claude. Paste the reply back." },
  { icon: Mic, title: "Speaking with a timer", body: "Record yourself, get a transcript, see your words per minute." },
  { icon: TrendingUp, title: "Honest progress", body: "Every score is saved by day. Your level rises only on evidence." },
];

export default function Home() {
  return (
    <main className="paper-grain min-h-dvh">
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5 py-8 md:px-8">
        <header className="flex items-center justify-between">
          <Wordmark />
          <Button asChild variant="ghost" className="tap rounded-xl">
            <Link href="/login">Sign in</Link>
          </Button>
        </header>

        <section className="grid flex-1 items-center gap-12 py-16 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-sm font-medium tracking-wide text-flame-ink uppercase">B2 → C2 · IELTS 8+</p>
            <h1 className="mt-4 text-5xl leading-[1.05] font-medium md:text-6xl">
              Ninety minutes a day.
              <br />
              <span className="italic">Real</span> progress.
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted-foreground">
              {APP_NAME} is your personal English coach and tracker. It sets the work, you do it, an AI checks it, and your
              scores build up day by day.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="tap h-12 rounded-xl px-6 text-base">
                <Link href="/signup">
                  Start free <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="tap h-12 rounded-xl px-6 text-base">
                <Link href="/login">I have an account</Link>
              </Button>
            </div>
          </div>

          <ul className="grid gap-3">
            {POINTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4 rounded-2xl border bg-card p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="block text-sm text-muted-foreground">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <footer className="text-xs text-muted-foreground">
          No AI inside the app. Your data is private, and you can export or delete it at any time.
        </footer>
      </div>
    </main>
  );
}
