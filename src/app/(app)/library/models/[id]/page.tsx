import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getModel, getWriting } from "@/content";
import { CopyButton } from "@/components/copy-button";
import { PageHeader, PageShell } from "@/components/page-header";
import { TaskChart } from "@/components/task/task-chart";
import { requireLearner } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Model answer" };

const TYPE_LABEL: Record<string, string> = {
  opinion: "Opinion",
  client_email: "Client email",
  ielts_task2: "IELTS Task 2",
  ielts_task1_academic: "IELTS Task 1 (Academic)",
  ielts_task1_gt: "IELTS Task 1 (General Training)",
};

export default async function ModelAnswerPage({ params }: PageProps<"/library/models/[id]">) {
  await requireLearner();
  const { id } = await params;
  const m = getModel(id);
  if (!m) notFound();
  const prompt = getWriting(m.promptId);
  return (
    <PageShell>
      <Link href="/library?tab=models" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Model answers
      </Link>
      <PageHeader className="mt-2" eyebrow={`${TYPE_LABEL[m.writingType]} · Stage ${m.stage} · ${m.wordCount} words`} title={prompt?.title ?? "Model answer"} />
      {prompt && (
        <section className="mt-6 grid gap-3 rounded-2xl border bg-card p-5">
          <p className="text-sm font-medium text-muted-foreground">The task</p>
          <p className="font-serif leading-7 whitespace-pre-wrap">{prompt.prompt}</p>
          {prompt.chart && <TaskChart chart={prompt.chart} />}
        </section>
      )}
      <section className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-medium">A C2 answer</h2>
          <CopyButton text={m.paragraphs.join("\n\n")} label="Copy" />
        </div>
        <div className="mt-3 grid gap-4 rounded-2xl border bg-card p-5 font-serif text-[17px] leading-8">
          {m.paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-wrap">
              {p}
            </p>
          ))}
        </div>
      </section>
      <section className="mt-6 grid gap-3 sm:grid-cols-2">
        {m.notes.map((n, i) => (
          <div key={i} className="rounded-2xl border bg-card p-4">
            <p className="text-sm font-medium">{n.label}</p>
            <p className="mt-1 text-sm text-muted-foreground">{n.text}</p>
          </div>
        ))}
      </section>
      <section className="mt-6 rounded-2xl border bg-card p-4">
        <p className="font-medium">Phrases to reuse</p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {m.keyPhrases.map((k) => (
            <li key={k} className="rounded-full bg-writing/12 px-3 py-1 text-sm text-writing-ink">
              {k}
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-6 text-xs text-muted-foreground">Read it after you write your own answer, not before. Compare the structure first, then the language.</p>
    </PageShell>
  );
}
