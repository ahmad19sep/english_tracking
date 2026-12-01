import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getReading } from "@/content";
import { Reader } from "@/components/library/reader";
import { PageHeader, PageShell } from "@/components/page-header";
import { STAGES } from "@/lib/domain/stages";
import { requireLearner } from "@/lib/server/auth";
import { levelForPrompts } from "@/lib/server/levels";

export const metadata: Metadata = { title: "Article" };

/** Reading outside the plan. Saving logs it as a bonus session on today's plan. */
export default async function ReadArticlePage({ params }: PageProps<"/read/[id]">) {
  const { id } = await params;
  const article = getReading(id);
  if (!article) notFound();
  const { supabase, userId, profile } = await requireLearner();
  const level = await levelForPrompts(supabase, userId, profile.current_level);
  return (
    <PageShell>
      <Link href="/read" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Reading
      </Link>
      <PageHeader className="mt-2" eyebrow={`Stage ${article.stage} · ${STAGES[article.stage].name} · ${article.topic.replaceAll("-", " ")}`} title={article.title} />
      <div className="mt-6">
        <Reader
          article={article}
          taskId={null}
          logged={null}
          defaultProvider={profile.ai_provider as "chatgpt"}
          baseVars={{ current_level: level, ielts_target: Number(profile.ielts_target).toFixed(1) }}
        />
      </div>
    </PageShell>
  );
}
