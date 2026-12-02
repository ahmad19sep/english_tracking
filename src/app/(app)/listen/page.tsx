import type { Metadata } from "next";
import { Headphones } from "lucide-react";
import { LISTENING } from "@/content";
import { LibraryList } from "@/components/library/library-list";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import type { StageNum } from "@/lib/domain/stages";
import { requireLearner } from "@/lib/server/auth";
import { librarySessions } from "@/lib/server/library";
import { getCurrentStages } from "@/lib/server/stages";

export const metadata: Metadata = { title: "Listening" };

export default async function ListenPage({ searchParams }: PageProps<"/listen">) {
  const sp = await searchParams;
  const { supabase, userId } = await requireLearner();
  const [stages, done] = await Promise.all([getCurrentStages(supabase, userId), librarySessions(supabase, userId, "listening")]);
  const stageFilter = ["1", "2", "3", "4"].includes(String(sp.stage)) ? (Number(sp.stage) as StageNum) : null;
  const topicFilter = typeof sp.topic === "string" ? sp.topic : null;
  const heardCount = LISTENING.filter((l) => done.has(l.id)).length;
  // The pack spells some topics two ways ("housing", "Housing"): show each once.
  const topics = [...new Map(LISTENING.map((l) => [l.topic.toLowerCase(), l.topic])).values()].sort((a, b) => a.localeCompare(b));
  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Library"
        title="Listening"
        subtitle={`${LISTENING.length} dialogues and talks: client calls, meetings, everyday life and short lectures. Read aloud by your device.`}
        actions={
          LISTENING.length > 0 && (
            <div className="surface hidden items-baseline gap-2 px-4 py-2.5 sm:flex" role="img" aria-label={`${heardCount} of ${LISTENING.length} heard`}>
              <span className="numeral text-2xl leading-none font-medium">{heardCount}</span>
              <span className="numeral text-sm text-muted-foreground">/ {LISTENING.length}</span>
              <span className="eyebrow ml-1">heard</span>
            </div>
          )
        }
      />
      {LISTENING.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={Headphones} title="Listening is on its way" body="The listening library is being written. Use the podcasts in the Library for now." />
        </div>
      ) : (
        <LibraryList
          basePath="/listen"
          track="listening"
          currentStage={stages.speaking.stage}
          stageFilter={stageFilter}
          topicFilter={topicFilter}
          topics={topics}
          items={LISTENING.map((l) => {
            const d = done.get(l.id);
            const words = l.lines.reduce((n, x) => n + x.text.split(/\s+/).length, 0);
            return {
              id: l.id,
              stage: l.stage,
              title: l.title,
              subtitle: l.setting,
              kind: l.kind === "dialogue" ? "Dialogue" : "Talk",
              speakers: l.speakers.length,
              topic: l.topic,
              minutes: Math.max(2, Math.round(words / 150) + 3),
              done: d ? { quiz: d.quiz_correct != null ? `${d.quiz_correct}/${d.quiz_total}` : null } : null,
            };
          })}
        />
      )}
    </PageShell>
  );
}
