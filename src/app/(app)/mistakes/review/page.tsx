import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader, PageShell } from "@/components/page-header";
import { MistakeReview } from "@/components/task/mistake-review";
import { requireLearner } from "@/lib/server/auth";
import { getMistakeCards } from "@/lib/server/mistakes";

export const metadata: Metadata = { title: "Review mistakes" };

/** Extra practice outside the daily plan. */
export default async function MistakeReviewPage() {
  const { supabase, userId, today } = await requireLearner();
  const cards = await getMistakeCards(supabase, userId, today, 12);
  return (
    <PageShell>
      <Link href="/mistakes" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <ArrowLeft className="size-4" aria-hidden /> Mistake Bank
      </Link>
      <PageHeader
        className="mt-2"
        eyebrow={cards.length ? `${cards.length} ${cards.length === 1 ? "card" : "cards"}` : undefined}
        title="Review mistakes"
        subtitle="Extra practice. Correct each sentence, then check."
      />
      <div className="mt-6">
        <MistakeReview taskId={null} cards={cards} alreadyDone />
      </div>
    </PageShell>
  );
}
