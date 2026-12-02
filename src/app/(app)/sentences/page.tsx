import type { Metadata } from "next";
import Link from "next/link";
import { Dumbbell, Lightbulb, List, MessageSquareText } from "lucide-react";
import { SENTENCES } from "@/content";
import { SENTENCE_FUNCTIONS, type SentenceFunction } from "@/content/schemas";
import { ChipRow } from "@/components/library/chip-row";
import { Frame } from "@/components/library/frame";
import { SentenceDrills } from "@/components/library/sentence-drills";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sentence bank" };

const LABEL = (f: string) => f.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase());

/** One plain line per function: what you use these patterns for. */
const PURPOSE: Record<string, string> = {
  "giving-opinion": "Say what you think, clearly and politely.",
  agreeing: "Show that you share a view, fully or partly.",
  disagreeing: "Push back without sounding rude.",
  conceding: "Accept one point, then make your own.",
  contrasting: "Set two ideas against each other.",
  adding: "Add a second point that supports the first.",
  cause: "Explain why something happens.",
  result: "Show what follows from a fact or a choice.",
  examples: "Back up a claim with a clear example.",
  emphasis: "Make the key point stand out.",
  hedging: "Sound careful when the facts are not certain.",
  sequencing: "Put steps and ideas in a clear order.",
  "describing-trends": "Describe how numbers rise, fall and level off.",
  "comparing-data": "Compare figures in charts and tables.",
  "describing-a-process": "Explain how something is made or done, step by step.",
  concluding: "Close an essay or a talk with a clear final point.",
  "email-opening": "Start an email with the right tone.",
  "email-requests": "Ask for something politely and clearly.",
  "email-follow-up": "Chase a reply without annoying the reader.",
  "email-closing": "End an email and say what happens next.",
  "bad-news": "Give bad news honestly and kindly.",
  "meetings-and-calls": "Run and join meetings and calls with ease.",
  clarifying: "Check that you understood, or make your own point clearer.",
  persuading: "Bring the other person round to your idea.",
};

const WRITING_TINT = { "--tint": "var(--writing)" } as React.CSSProperties;

export default async function SentencesPage({ searchParams }: PageProps<"/sentences">) {
  await requireLearner();
  const sp = await searchParams;
  const present = SENTENCE_FUNCTIONS.filter((f) => SENTENCES.some((s) => s.function === f));
  const fn = (present as readonly string[]).includes(String(sp.fn)) ? (sp.fn as SentenceFunction) : present[0];
  const practice = sp.practice === "1";
  const list = SENTENCES.filter((s) => s.function === fn).sort((a, b) => a.stage - b.stage || (a.id < b.id ? -1 : 1));

  return (
    <PageShell wide={!practice}>
      <PageHeader
        eyebrow="Library"
        title="Sentence bank"
        subtitle={practice ? undefined : `${SENTENCES.length} patterns that C1–C2 writers and speakers use, grouped by what you want to do. Each has three short drills.`}
      />
      {SENTENCES.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={MessageSquareText} title="The sentence bank is on its way" body="Patterns are being written. Check back soon." />
        </div>
      ) : (
        <>
          {!practice && (
            <nav aria-label="Functions" className="mt-6">
              <ChipRow activeKey={fn} wrapOnDesktop list>
                {present.map((f) => (
                  <li key={f}>
                    <Link
                      href={`/sentences?fn=${f}`}
                      scroll={false}
                      aria-current={f === fn ? "page" : undefined}
                      className={cn(
                        "tap inline-flex items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                        f === fn ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground shadow-card hover:border-foreground/30 hover:text-foreground",
                      )}
                    >
                      {LABEL(f)}
                    </Link>
                  </li>
                ))}
              </ChipRow>
            </nav>
          )}

          {practice ? (
            <section style={WRITING_TINT} className="tint mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
              <div className="min-w-0">
                <p className="text-[0.72rem] leading-4 font-semibold tracking-[0.12em] text-writing-ink uppercase">Drills</p>
                <h2 className="mt-1 text-[1.5rem] leading-tight font-medium tracking-tight">{LABEL(fn)}</h2>
              </div>
              <Link
                href={`/sentences?fn=${fn}`}
                className="tap inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border bg-card px-3.5 text-sm font-medium shadow-card outline-none transition-colors hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <List className="size-4" aria-hidden /> Show the patterns
              </Link>
            </section>
          ) : (
            <section style={WRITING_TINT} className="tint mt-5 flex flex-col gap-5 rounded-3xl p-5 shadow-raised sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div className="min-w-0">
                <p className="text-[0.72rem] leading-4 font-semibold tracking-[0.12em] text-writing-ink uppercase">What you want to do</p>
                <h2 className="mt-2 text-[1.9rem] leading-[1.1] font-medium tracking-tight sm:text-[2.3rem]">{LABEL(fn)}</h2>
                {PURPOSE[fn] && <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-pretty text-muted-foreground">{PURPOSE[fn]}</p>}
                <p className="mt-3.5 flex flex-wrap gap-2 text-xs font-medium">
                  <span className="rounded-full bg-writing/12 px-2.5 py-1 text-writing-ink tabular-nums">{list.length} patterns</span>
                  <span className="rounded-full bg-foreground/6 px-2.5 py-1 text-muted-foreground">Word order · Gap fill · Rewrite</span>
                </p>
              </div>
              <Link
                href={`/sentences?fn=${fn}&practice=1`}
                className="tap inline-flex h-14 shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-primary px-7 text-base font-medium text-primary-foreground shadow-raised outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-0"
              >
                <Dumbbell className="size-5" aria-hidden /> Practice
              </Link>
            </section>
          )}

          {practice ? (
            <div className="mt-5">
              <SentenceDrills patterns={list} />
            </div>
          ) : (
            <ul className="mt-6 grid gap-3.5 lg:grid-cols-2">
              {list.map((p, i) => (
                <li key={p.id} className="surface flex flex-col p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="numeral text-sm text-muted-foreground tabular-nums" aria-hidden>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="flex flex-wrap justify-end gap-1.5 text-xs font-medium">
                      <span className="rounded-full bg-foreground/6 px-2.5 py-1 text-muted-foreground">Stage {p.stage}</span>
                      <span className="rounded-full bg-writing/12 px-2.5 py-1 text-writing-ink capitalize">{p.register}</span>
                    </span>
                  </div>
                  <p className="mt-3 font-heading text-[1.35rem] leading-snug font-medium text-pretty">
                    <Frame text={p.pattern} />
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{p.use}</p>
                  <ul className="mt-4 grid gap-2.5 font-serif text-[1.02rem] leading-relaxed">
                    {p.examples.map((e) => (
                      <li key={e} className="border-l-2 border-writing/45 pl-3.5 text-pretty">
                        {e}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-4">
                    <p className="flex items-start gap-2.5 rounded-xl bg-grammar/12 px-3.5 py-2.5 text-sm leading-relaxed">
                      <Lightbulb className="mt-0.5 size-4 shrink-0 text-grammar-ink" aria-hidden />
                      <span>{p.note}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageShell>
  );
}
