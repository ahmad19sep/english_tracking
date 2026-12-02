import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { READING } from "@/content";
import { LibraryList } from "@/components/library/library-list";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import type { StageNum } from "@/lib/domain/stages";
import { requireLearner } from "@/lib/server/auth";
import { librarySessions } from "@/lib/server/library";
import { getCurrentStages } from "@/lib/server/stages";

export const metadata: Metadata = { title: "Reading" };

export default async function ReadPage({ searchParams }: PageProps<"/read">) {
  const sp = await searchParams;
  const { supabase, userId } = await requireLearner();
  const [stages, done] = await Promise.all([getCurrentStages(supabase, userId), librarySessions(supabase, userId, "reading")]);
  const stageFilter = ["1", "2", "3", "4"].includes(String(sp.stage)) ? (Number(sp.stage) as StageNum) : null;
  const topicFilter = typeof sp.topic === "string" ? sp.topic : null;
  const readCount = READING.filter((r) => done.has(r.id)).length;
  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Library"
        title="Reading"
        subtitle={`${READING.length} original articles for native-level reading. Tap underlined phrases to learn them.`}
        actions={
          READING.length > 0 && (
            <div className="surface hidden items-baseline gap-2 px-4 py-2.5 sm:flex" role="img" aria-label={`${readCount} of ${READING.length} read`}>
              <span className="numeral text-2xl leading-none font-medium">{readCount}</span>
              <span className="numeral text-sm text-muted-foreground">/ {READING.length}</span>
              <span className="eyebrow ml-1">read</span>
            </div>
          )
        }
      />
      {READING.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={BookOpen} title="Articles are on their way" body="The reading library is being written. Use the recommended sources in the Library for now." />
        </div>
      ) : (
        <LibraryList
          basePath="/read"
          track="reading"
          currentStage={stages.writing.stage}
          stageFilter={stageFilter}
          topicFilter={topicFilter}
          topics={[...new Set(READING.map((r) => r.topic))]}
          items={READING.map((r) => {
            const d = done.get(r.id);
            return {
              id: r.id,
              stage: r.stage,
              title: r.title,
              subtitle: r.dek,
              topic: r.topic,
              minutes: Math.max(2, Math.round(r.wordCount / 200)),
              done: d ? { quiz: d.quiz_correct != null ? `${d.quiz_correct}/${d.quiz_total}` : null } : null,
            };
          })}
        />
      )}
    </PageShell>
  );
}
