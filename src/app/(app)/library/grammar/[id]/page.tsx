import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getGrammarUnit } from "@/content";
import { PageHeader, PageShell } from "@/components/page-header";
import { GrammarUnitView } from "@/components/task/grammar-unit";
import { requireLearner } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Grammar unit" };

export default async function GrammarUnitPage({ params }: PageProps<"/library/grammar/[id]">) {
  await requireLearner();
  const { id } = await params;
  const unit = getGrammarUnit(id);
  if (!unit) notFound();
  return (
    <PageShell>
      <Link href="/library?tab=grammar" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Library
      </Link>
      <PageHeader className="mt-2" eyebrow={`Grammar unit ${unit.order}`} title={unit.title} />
      <div className="mt-6">
        <GrammarUnitView unit={unit} taskId={null} />
      </div>
    </PageShell>
  );
}
