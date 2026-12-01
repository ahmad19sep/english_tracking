import type { Metadata } from "next";
import { PageHeader, PageShell, Section } from "@/components/page-header";
import { formatLocalDate } from "@/lib/domain/dates";
import { requireLearner } from "@/lib/server/auth";
import { MockForm } from "./mock-form";

export const metadata: Metadata = { title: "IELTS mock log" };

export default async function IeltsPage() {
  const { supabase, userId, profile, today } = await requireLearner();
  const [{ data: tests }, { data: bands }] = await Promise.all([
    supabase.from("ielts_tests").select("*").eq("user_id", userId).order("local_date", { ascending: false }).limit(50),
    supabase
      .from("checks")
      .select("track, ielts_band, created_at, tasks!inner(meta, task_type)")
      .eq("user_id", userId)
      .eq("is_first", true)
      .not("ielts_band", "is", null)
      .in("track", ["writing", "speaking"])
      .order("created_at", { ascending: false })
      .limit(40),
  ]);
  const latest = (track: string) => {
    const rows = (bands ?? []).filter((b) => b.track === track);
    const mock = rows.find((b) => {
      const m = ((b.tasks as unknown as { meta: Record<string, unknown> })?.meta ?? {}) as { mock?: boolean; speakingType?: string };
      return m.mock || m.speakingType === "mock";
    });
    const pick = mock ?? rows[0];
    return pick?.ielts_band == null ? null : Number(pick.ielts_band);
  };

  return (
    <PageShell>
      <PageHeader title="IELTS mock log" subtitle={`Target: band ${Number(profile.ielts_target).toFixed(1)}. Log full practice tests here.`} />
      <div className="mt-6">
        <MockForm today={today} module={profile.ielts_module as "academic"} writingBand={latest("writing")} speakingBand={latest("speaking")} />
      </div>
      <Section title="History">
        {(tests ?? []).length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No mocks yet. Try the free official practice tests in Library → Sources, then log your scores here.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border bg-card">
            <table className="w-full text-sm">
              <caption className="sr-only">IELTS mock results</caption>
              <thead className="text-left text-muted-foreground">
                <tr className="border-b">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-2 py-3 font-medium">L</th>
                  <th className="px-2 py-3 font-medium">R</th>
                  <th className="px-2 py-3 font-medium">W</th>
                  <th className="px-2 py-3 font-medium">S</th>
                  <th className="px-4 py-3 text-right font-medium">Overall</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {(tests ?? []).map((t) => (
                  <tr key={t.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      {formatLocalDate(t.local_date, "MMM d, yyyy")}
                      <span className="block text-xs text-muted-foreground">{t.module === "academic" ? "Academic" : "General"}</span>
                    </td>
                    <td className="px-2 py-3">
                      {Number(t.listening_band).toFixed(1)}
                      <span className="block text-xs text-muted-foreground">{t.listening_raw}/40</span>
                    </td>
                    <td className="px-2 py-3">
                      {Number(t.reading_band).toFixed(1)}
                      <span className="block text-xs text-muted-foreground">{t.reading_raw}/40</span>
                    </td>
                    <td className="px-2 py-3">{Number(t.writing_band).toFixed(1)}</td>
                    <td className="px-2 py-3">{Number(t.speaking_band).toFixed(1)}</td>
                    <td className="numeral px-4 py-3 text-right text-xl">{Number(t.overall).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </PageShell>
  );
}
