import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, BookOpenText, ExternalLink, FileText, Headphones, MessageSquareText, SpellCheck } from "lucide-react";
import { ACCENT, GRAMMAR, LISTENING, MODELS, PHRASES, READING, SCENARIOS, SENTENCES, SOURCES, VOCAB, getWriting } from "@/content";
import { CLIENT_SITUATIONS } from "@/content/schemas";
import { PROMPT_INFO, PROMPT_KINDS, PROMPT_TEMPLATES } from "../../../../content/prompts";
import { CopyButton } from "@/components/copy-button";
import { PageHeader, PageShell } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Library" };

const TABS = [
  { key: "words", label: "Words & phrases" },
  { key: "phrases", label: "Client phrases" },
  { key: "scenarios", label: "Scenarios" },
  { key: "grammar", label: "Grammar" },
  { key: "accent", label: "Accent guide" },
  { key: "sources", label: "Sources" },
  { key: "models", label: "Model answers" },
  { key: "prompts", label: "Prompts" },
] as const;

const HUB = [
  { href: "/words", label: "Words & phrases", count: () => VOCAB.length + PHRASES.length, unit: "items", icon: BookOpenText, cls: "bg-vocabulary/12 text-vocabulary-ink" },
  { href: "/read", label: "Reading", count: () => READING.length, unit: "articles", icon: BookOpen, cls: "bg-reading/12 text-reading-ink" },
  { href: "/listen", label: "Listening", count: () => LISTENING.length, unit: "dialogues and talks", icon: Headphones, cls: "bg-listening/12 text-listening-ink" },
  { href: "/sentences", label: "Sentence bank", count: () => SENTENCES.length, unit: "patterns", icon: MessageSquareText, cls: "bg-writing/12 text-writing-ink" },
  { href: "/library?tab=models", label: "Model answers", count: () => MODELS.length, unit: "C2 answers", icon: FileText, cls: "bg-client/12 text-client-ink" },
  { href: "/library?tab=grammar", label: "Grammar", count: () => GRAMMAR.length, unit: "units", icon: SpellCheck, cls: "bg-grammar/15 text-grammar-ink" },
] as const;

const TONE: Record<string, string> = {
  neutral: "bg-muted text-muted-foreground",
  warm: "bg-vocabulary/12 text-vocabulary-ink",
  firm: "bg-speaking/12 text-speaking-ink",
};

export default async function LibraryPage({ searchParams }: PageProps<"/library">) {
  await requireLearner();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "words";
  const situation = typeof sp.situation === "string" && (CLIENT_SITUATIONS as readonly string[]).includes(sp.situation) ? sp.situation : CLIENT_SITUATIONS[0];

  return (
    <PageShell>
      <PageHeader title="Library" subtitle="Everything the app teaches, in one place. Use it any time." />
      <ul className="mt-6 grid grid-cols-2 gap-2.5 lg:grid-cols-3">
        {HUB.map(({ href, label, count, unit, icon: Icon, cls }) => (
          <li key={href}>
            <Link href={href} className="flex h-full items-center gap-3 rounded-2xl border bg-card p-3.5 outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", cls)}>
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-medium leading-tight">{label}</span>
                <span className="block text-xs text-muted-foreground">
                  {count().toLocaleString("en-US")} {unit}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <nav aria-label="Library sections" className="-mx-4 mt-6 overflow-x-auto px-4">
        <ul className="flex gap-2">
          {TABS.map((t) => (
            <li key={t.key}>
              <Link
                href={`/library?tab=${t.key}`}
                aria-current={tab === t.key ? "page" : undefined}
                className={cn(
                  "tap inline-flex items-center rounded-full border px-4 text-sm whitespace-nowrap",
                  tab === t.key ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-foreground/30",
                )}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === "words" && (
        <section className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
          <span className="grid size-12 place-items-center rounded-2xl bg-vocabulary/12 text-vocabulary-ink">
            <BookOpenText className="size-6" aria-hidden />
          </span>
          <h2 className="mt-4 text-2xl font-medium">Find the language you need</h2>
          <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">
            Search all {VOCAB.length.toLocaleString("en-US")} vocabulary items and {PHRASES.length.toLocaleString("en-US")} client phrases by category, stage, topic, or register. Open any item for examples, pronunciation, and one-tap learning.
          </p>
          <Link href="/words" className={cn(buttonVariants({ size: "lg" }), "tap mt-5 h-11 rounded-xl")}>
            Browse words & phrases <ArrowRight aria-hidden />
          </Link>
        </section>
      )}

      {tab === "phrases" && (
        <section className="mt-6">
          <p className="text-sm font-medium">Situation</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
              {CLIENT_SITUATIONS.map((s) => (
                <Link
                  key={s}
                  href={`/library?tab=phrases&situation=${s}`}
                  scroll={false}
                  className={cn("tap inline-flex items-center rounded-full border px-3 text-sm capitalize", situation === s ? "border-client bg-client/12 text-client-ink" : "bg-card")}
                >
                  {s.replaceAll("-", " ")}
                </Link>
              ))}
          </div>
          <ul className="mt-5 grid gap-2.5">
            {PHRASES.filter((p) => p.situation === situation).map((p) => (
              <li key={p.id} className="rounded-2xl border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-heading text-lg leading-snug">{p.phrase}</p>
                  <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs capitalize", TONE[p.tone])}>{p.tone}</span>
                </div>
                <p className="mt-1.5 text-sm text-muted-foreground">{p.example}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === "scenarios" && (
        <ul className="mt-6 grid gap-2.5">
          {SCENARIOS.map((s) => (
            <li key={s.id} className="rounded-2xl border bg-card p-4">
              <p className="text-xs font-medium tracking-wide text-client-ink uppercase">
                Stage {s.stage} · {s.difficulty} · {s.situation.replaceAll("-", " ")}
              </p>
              <p className="mt-1 font-medium">{s.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.context}</p>
              <p className="mt-1 text-sm">
                <span className="font-medium">Goal:</span> {s.goal}
              </p>
            </li>
          ))}
        </ul>
      )}

      {tab === "grammar" && (
        <ul className="mt-6 grid gap-2 sm:grid-cols-2">
          {GRAMMAR.map((u) => (
            <li key={u.id}>
              <Link href={`/library/grammar/${u.id}`} className="flex h-full items-center gap-3 rounded-2xl border bg-card p-4 outline-none hover:border-grammar focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="numeral grid size-10 shrink-0 place-items-center rounded-xl bg-grammar/15 text-grammar-ink">{u.order}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{u.title}</span>
                  <span className="block text-xs text-muted-foreground">{u.categories.map((c) => c.replaceAll("_", " ")).join(", ")}</span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {tab === "accent" && (
        <>
          <p className="mt-6 text-sm text-muted-foreground">
            IELTS does not mark accent. It marks speech that is easy to understand, with good stress, rhythm and intonation. Use these units for clarity first, American sound second.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {ACCENT.map((u) => (
              <li key={u.id}>
                <Link href={`/library/accent/${u.id}`} className="flex h-full items-center gap-3 rounded-2xl border bg-card p-4 outline-none hover:border-accent-track focus-visible:ring-3 focus-visible:ring-ring/50">
                  <span className="numeral grid size-10 shrink-0 place-items-center rounded-xl bg-accent-track/12 text-accent-track-ink">{u.order}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{u.title}</span>
                    <span className="block text-xs text-muted-foreground">{u.focus}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === "sources" && (
        <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
          {SOURCES.map((s) => (
            <li key={s.id} className="flex flex-col rounded-2xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{s.name}</p>
                <span className="shrink-0 text-xs text-muted-foreground capitalize">
                  {s.kind} · {s.level}
                </span>
              </div>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{s.why}</p>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="tap mt-2 inline-flex items-center gap-1 self-start text-sm font-medium underline underline-offset-4">
                Open <ExternalLink className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      )}

      {tab === "models" && (
        <section className="mt-6">
          <p className="text-sm text-muted-foreground">Original C2 answers to real tasks from your plan, with notes on why they work. Read one after you write your own.</p>
          {MODELS.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">Model answers are on their way.</p>
          ) : (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {[...MODELS].sort((a, b) => a.stage - b.stage || a.writingType.localeCompare(b.writingType)).map((m) => (
                <li key={m.id}>
                  <Link href={`/library/models/${m.id}`} className="flex h-full flex-col rounded-2xl border bg-card p-4 outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50">
                    <span className="text-xs font-medium tracking-wide text-client-ink uppercase">
                      Stage {m.stage} · {m.writingType.replaceAll("_", " ")}
                    </span>
                    <span className="mt-1 font-medium">{getWriting(m.promptId)?.title ?? m.id}</span>
                    <span className="mt-1 text-xs text-muted-foreground">{m.wordCount} words</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === "prompts" && (
        <>
          <p className="mt-6 text-sm text-muted-foreground">
            The exact prompts the app uses. Copy one for free use: replace each {"{{variable}}"} with your own text. Keep the RESULT block at the end if you want to paste the reply back.
          </p>
          <ul className="mt-4 grid gap-3">
            {PROMPT_KINDS.map((k) => (
              <li key={k} className="rounded-2xl border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{PROMPT_INFO[k].title}</p>
                    <p className="text-sm text-muted-foreground">{PROMPT_INFO[k].use}</p>
                  </div>
                  <CopyButton text={PROMPT_TEMPLATES[k]} />
                </div>
                <details className="mt-2">
                  <summary className="tap flex cursor-pointer items-center text-sm text-muted-foreground">Show template</summary>
                  <pre className="mt-2 max-h-80 overflow-auto rounded-xl bg-muted/50 p-3 text-xs whitespace-pre-wrap">{PROMPT_TEMPLATES[k]}</pre>
                </details>
              </li>
            ))}
          </ul>
        </>
      )}
    </PageShell>
  );
}
