import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getGrammarUnit } from "@/content";
import { PageShell } from "@/components/page-header";
import { GrammarUnitView } from "@/components/task/grammar-unit";
import { requireLearner } from "@/lib/server/auth";
import { tintVar } from "../../labels";

export const metadata: Metadata = { title: "Grammar unit" };

export default async function GrammarUnitPage({ params }: PageProps<"/library/grammar/[id]">) {
  await requireLearner();
  const { id } = await params;
  const unit = getGrammarUnit(id);
  if (!unit) notFound();
  return (
    <PageShell>
      <Link
        href="/library?tab=grammar#shelf"
        className="tap -ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Library
      </Link>
      <header className="mt-2 flex items-start gap-4" style={tintVar("var(--grammar)")}>
        <span className="tint-icon numeral mt-1 size-14 shrink-0 text-2xl font-medium text-grammar-ink" aria-hidden>
          {unit.order}
        </span>
        <div className="min-w-0">
          <p className="eyebrow">Grammar unit {unit.order}</p>
          <h1 className="mt-1 text-[1.75rem] leading-[1.12] font-medium tracking-tight text-balance md:text-[2.4rem]">{unit.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Fixes mistakes in:</span> {unit.categories.map((c) => c.replaceAll("_", " ")).join(", ")}
          </p>
        </div>
      </header>
      <div className="mt-6">
        <GrammarUnitView unit={unit} taskId={null} />
      </div>
    </PageShell>
  );
}
