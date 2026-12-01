import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAccentUnit } from "@/content";
import { PageHeader, PageShell } from "@/components/page-header";
import { AccentDrill } from "@/components/task/accent-drill";
import { requireLearner } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Accent unit" };

export default async function AccentUnitPage({ params }: PageProps<"/library/accent/[id]">) {
  await requireLearner();
  const { id } = await params;
  const unit = getAccentUnit(id);
  if (!unit) notFound();
  return (
    <PageShell>
      <Link href="/library?tab=accent" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Library
      </Link>
      <PageHeader className="mt-2" eyebrow={`Accent unit ${unit.order}`} title={unit.title} />
      <div className="mt-6">
        <AccentDrill unit={unit} taskId={null} estMinutes={10} />
      </div>
    </PageShell>
  );
}
