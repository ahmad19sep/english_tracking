import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { getReading } from "@/content";
import { Reader } from "@/components/library/reader";
import { topicLabel } from "@/components/library/topic";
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
      <Link href="/read" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <ArrowLeft className="size-4" aria-hidden /> Reading
      </Link>
      <div className="mx-auto mt-3 max-w-[68ch]">
        <PageHeader
          eyebrow={
            <span className="inline-flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-full bg-reading/14">
                <BookOpen className="size-3.5 text-reading-ink" aria-hidden />
              </span>
              <span className="text-reading-ink">{topicLabel(article.topic)}</span>
              <span aria-hidden>·</span>
              <span>
                Stage {article.stage} · {STAGES[article.stage].name}
              </span>
            </span>
          }
          title={article.title}
        />
      </div>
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
