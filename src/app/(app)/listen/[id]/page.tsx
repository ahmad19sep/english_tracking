import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getListening } from "@/content";
import { ListeningPlayer } from "@/components/library/listening-player";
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
      <Link href="/listen" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Listening
      </Link>
      <PageHeader className="mt-2" eyebrow={`Stage ${item.stage} · ${STAGES[item.stage].name} · ${item.kind === "dialogue" ? "Dialogue" : "Talk"}`} title={item.title} />
      <div className="mt-6">
        <ListeningPlayer item={item} taskId={null} logged={null} />
      </div>
    </PageShell>
  );
}
