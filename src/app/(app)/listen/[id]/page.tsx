import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Headphones } from "lucide-react";
import { getListening } from "@/content";
import { ListeningPlayer } from "@/components/library/listening-player";
import { topicLabel } from "@/components/library/topic";
import { PageHeader, PageShell } from "@/components/page-header";
import { STAGES } from "@/lib/domain/stages";
import { requireLearner } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Listening" };

export default async function ListenItemPage({ params }: PageProps<"/listen/[id]">) {
  const { id } = await params;
  const item = getListening(id);
  if (!item) notFound();
  await requireLearner();
  return (
    <PageShell>
      <Link href="/listen" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <ArrowLeft className="size-4" aria-hidden /> Listening
      </Link>
      <PageHeader
        className="mt-3"
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-full bg-listening/14">
              <Headphones className="size-3.5 text-listening-ink" aria-hidden />
            </span>
            <span className="text-listening-ink">{topicLabel(item.topic)}</span>
            <span aria-hidden>·</span>
            <span>
              Stage {item.stage} · {STAGES[item.stage].name}
            </span>
          </span>
        }
        title={item.title}
      />
      <div className="mt-6">
        <ListeningPlayer item={item} taskId={null} logged={null} />
      </div>
    </PageShell>
  );
}
