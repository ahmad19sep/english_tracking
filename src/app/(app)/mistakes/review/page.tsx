import type { Metadata } from "next";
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
      <PageHeader title="Review mistakes" subtitle="Extra practice. Correct each sentence, then check." />
      <div className="mt-6">
        <MistakeReview taskId={null} cards={cards} alreadyDone />
      </div>
    </PageShell>
  );
}
