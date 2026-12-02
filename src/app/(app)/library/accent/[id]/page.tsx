import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAccentUnit } from "@/content";
import { PageShell } from "@/components/page-header";
import { AccentDrill } from "@/components/task/accent-drill";
import { requireLearner } from "@/lib/server/auth";
import { tintVar } from "../../labels";

export const metadata: Metadata = { title: "Accent unit" };

export default async function AccentUnitPage({ params }: PageProps<"/library/accent/[id]">) {
  await requireLearner();
  const { id } = await params;
  const unit = getAccentUnit(id);
  if (!unit) notFound();
  return (
    <PageShell>
      <Link
        href="/library?tab=accent#shelf"
        className="tap -ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Library
      </Link>
      <header className="mt-2 flex items-start gap-4" style={tintVar("var(--accent-track)")}>
        <span className="tint-icon numeral mt-1 size-14 shrink-0 text-2xl font-medium text-accent-track-ink" aria-hidden>
          {unit.order}
        </span>
        <div className="min-w-0">
          <p className="eyebrow">Accent unit {unit.order}</p>
          <h1 className="mt-1 text-[1.75rem] leading-[1.12] font-medium tracking-tight text-balance md:text-[2.4rem]">{unit.title}</h1>
        </div>
      </header>
      <div className="mt-6">
        <AccentDrill unit={unit} taskId={null} estMinutes={10} />
      </div>
    </PageShell>
  );
}
