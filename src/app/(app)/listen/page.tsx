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
  return (
    <PageShell>
      <PageHeader title="Listening" subtitle={`${LISTENING.length} dialogues and talks: client calls, meetings, everyday life and short lectures. Read aloud by your device.`} />
      {LISTENING.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={Headphones} title="Listening is on its way" body="The listening library is being written. Use the podcasts in the Library for now." />
        </div>
      ) : (
        <LibraryList
          basePath="/listen"
          currentStage={stages.speaking.stage}
          stageFilter={stageFilter}
          topicFilter={topicFilter}
          topics={[...new Set(LISTENING.map((l) => l.topic))]}
          items={LISTENING.map((l) => {
            const d = done.get(l.id);
            const words = l.lines.reduce((n, x) => n + x.text.split(/\s+/).length, 0);
            return {
              id: l.id,
              stage: l.stage,
              title: l.title,
              subtitle: `${l.kind === "dialogue" ? "Dialogue" : "Talk"} · ${l.setting}`,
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
