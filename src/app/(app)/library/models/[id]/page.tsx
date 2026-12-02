import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpenCheck, FileText, Languages, Lightbulb, Link2, ListTree, type LucideIcon, MessageCircle, SpellCheck, Target } from "lucide-react";
import { getModel, getWriting } from "@/content";
import { CopyButton } from "@/components/copy-button";
import { PageShell } from "@/components/page-header";
import { TaskChart } from "@/components/task/task-chart";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";
import { tintVar, WRITING_TYPE_LABEL } from "../../labels";

export const metadata: Metadata = { title: "Model answer" };

const NOTE: Record<string, { icon: LucideIcon; tint: string; ink: string }> = {
  Structure: { icon: ListTree, tint: "var(--writing)", ink: "text-writing-ink" },
  Linking: { icon: Link2, tint: "var(--writing)", ink: "text-writing-ink" },
  Task: { icon: Target, tint: "var(--writing)", ink: "text-writing-ink" },
  Tone: { icon: MessageCircle, tint: "var(--client)", ink: "text-client-ink" },
  Vocabulary: { icon: Languages, tint: "var(--vocabulary)", ink: "text-vocabulary-ink" },
  Grammar: { icon: SpellCheck, tint: "var(--grammar)", ink: "text-grammar-ink" },
};

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Marks the phrases worth reusing where they appear in the answer. */
function highlight(text: string, phrases: readonly string[]) {
  if (!phrases.length) return text;
  const re = new RegExp(`(${phrases.map(escapeRegExp).join("|")})`, "gi");
  const lower = new Set(phrases.map((p) => p.toLowerCase()));
  return text.split(re).map((part, i) =>
    lower.has(part.toLowerCase()) ? (
      <mark key={i} className="rounded-[0.3em] bg-writing/14 box-decoration-clone px-[0.15em] py-[0.05em] text-foreground dark:bg-writing/25">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export default async function ModelAnswerPage({ params }: PageProps<"/library/models/[id]">) {
  await requireLearner();
  const { id } = await params;
  const m = getModel(id);
  if (!m) notFound();
  const prompt = getWriting(m.promptId);
  return (
    <PageShell>
      <Link
        href="/library?tab=models#shelf"
        className="tap -ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Model answers
      </Link>

      <header className="mt-2">
        <p className="eyebrow">Model answer</p>
        <h1 className="mt-1.5 text-[2rem] leading-[1.1] font-medium tracking-tight text-balance md:text-[2.6rem]">{prompt?.title ?? "Model answer"}</h1>
        <ul className="mt-3.5 flex flex-wrap gap-2 text-xs font-medium">
          <li className="inline-flex items-center gap-1.5 rounded-full bg-client/12 px-3 py-1 text-client-ink">
            <FileText className="size-3.5" aria-hidden /> {WRITING_TYPE_LABEL[m.writingType]}
          </li>
          <li className="rounded-full bg-muted px-3 py-1 text-muted-foreground">Stage {m.stage}</li>
          <li className="rounded-full bg-muted px-3 py-1 text-muted-foreground">{m.wordCount} words</li>
        </ul>
      </header>

      {prompt && (
        <section className="surface mt-6 grid gap-3 p-4 sm:p-5">
          <p className="eyebrow">The task</p>
          <p className="max-w-[68ch] font-serif text-[16px] leading-7 whitespace-pre-wrap">{prompt.prompt}</p>
          {prompt.chart && <TaskChart chart={prompt.chart} />}
        </section>
      )}

      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">A C2 answer</h2>
          <CopyButton text={m.paragraphs.join("\n\n")} label="Copy" />
        </div>
        <div className="surface-raised mt-3 px-5 py-6 sm:px-9 sm:py-9">
          <div className="mx-auto grid max-w-[68ch] gap-5 font-serif text-[17px] leading-[1.8] sm:text-[18px]">
            {m.paragraphs.map((p, i) => (
              <p key={i} className="whitespace-pre-wrap">
                {highlight(p, m.keyPhrases)}
              </p>
            ))}
          </div>
          <p className="mx-auto mt-6 flex max-w-[68ch] items-center gap-2 border-t pt-4 text-xs text-muted-foreground">
            <span className="h-3.5 w-6 shrink-0 rounded-[0.3em] bg-writing/14 dark:bg-writing/25" aria-hidden />
            Marked phrases are worth reusing in your own writing.
          </p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">Why it works</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {m.notes.map((n, i) => {
            const meta = NOTE[n.label] ?? NOTE.Structure;
            const Icon = meta.icon;
            return (
              <li key={i} className="surface flex items-start gap-3 p-4" style={tintVar(meta.tint)}>
                <span className="tint-icon size-10 shrink-0">
                  <Icon className={cn("size-[18px]", meta.ink)} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className={cn("text-xs font-semibold tracking-wide uppercase", meta.ink)}>{n.label}</p>
                  <p className="mt-1 text-sm leading-relaxed">{n.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="tint mt-8 p-4 sm:p-5" style={tintVar("var(--writing)")}>
        <p className="flex items-center gap-2 font-medium">
          <BookOpenCheck className="size-5 text-writing-ink" aria-hidden /> Phrases to reuse
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {m.keyPhrases.map((k) => (
            <li key={k} className="rounded-full border border-writing/25 bg-card px-3 py-1.5 font-serif text-[15px] text-writing-ink">
              {k}
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-6 flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
        <Lightbulb className="mt-0.5 size-4 shrink-0 text-flame-ink" aria-hidden />
        Read it after you write your own answer, not before. Compare the structure first, then the language.
      </p>
    </PageShell>
  );
}
