import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import { PageHeader, PageShell, Section } from "@/components/page-header";
import { formatLocalDate } from "@/lib/domain/dates";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";
import { MockForm } from "./mock-form";

export const metadata: Metadata = { title: "IELTS mock log" };

const SECTIONS = [
  { short: "L", long: "Listening", dot: "bg-listening" },
  { short: "R", long: "Reading", dot: "bg-reading" },
  { short: "W", long: "Writing", dot: "bg-writing" },
  { short: "S", long: "Speaking", dot: "bg-speaking" },
] as const;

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

  const target = Number(profile.ielts_target);
  const list = tests ?? [];
  const best = list.reduce<number | null>((a, t) => (a == null || Number(t.overall) > a ? Number(t.overall) : a), null);
  const cell = "px-1.5 py-3 align-top sm:px-3";

  return (
    <PageShell>
      <PageHeader title="IELTS mock log" subtitle={`Target: band ${target.toFixed(1)}. Log full practice tests here.`} />
      <div className="rise mt-6">
        <MockForm today={today} module={profile.ielts_module as "academic"} writingBand={latest("writing")} speakingBand={latest("speaking")} target={target} />
      </div>
      <Section title="History" description={list.length ? `${list.length} ${list.length === 1 ? "mock" : "mocks"} logged. Newest first.` : undefined}>
        {list.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed bg-card/60 px-6 py-10 text-center">
            <span className="tint-icon size-12" aria-hidden>
              <GraduationCap className="size-5 text-flame-ink" />
            </span>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              No mocks yet. Try the free official practice tests in Library → Sources, then log your scores here.
            </p>
          </div>
        ) : (
          <>
            <dl className="mb-3 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: "Latest", value: Number(list[0].overall) },
                { label: "Best", value: best ?? 0 },
                { label: "Target", value: target },
              ].map((s) => (
                <div key={s.label} className="surface px-3 py-3 sm:px-4">
                  <dt className="eyebrow">{s.label}</dt>
                  <dd className="numeral mt-1 text-[1.75rem] leading-none font-medium">{s.value.toFixed(1)}</dd>
                </div>
              ))}
            </dl>
            <div className="surface overflow-hidden">
              <table className="w-full text-[13px] sm:text-sm">
                <caption className="sr-only">IELTS mock results</caption>
                <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th scope="col" className="py-2.5 pr-1.5 pl-3.5 font-medium sm:pl-5">
                      Date
                    </th>
                    {SECTIONS.map((s) => (
                      <th key={s.short} scope="col" className="px-1.5 py-2.5 font-medium sm:px-3">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={cn("size-2 rounded-full", s.dot)} aria-hidden />
                          <abbr title={s.long} className="no-underline sm:hidden">
                            {s.short}
                          </abbr>
                          <span className="hidden sm:inline">{s.long}</span>
                        </span>
                      </th>
                    ))}
                    <th scope="col" className="py-2.5 pr-3.5 pl-1.5 text-right font-medium sm:pr-5">
                      Overall
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {list.map((t) => {
                    const overall = Number(t.overall);
                    return (
                      <tr key={t.id} className="border-b last:border-0">
                        <td className="py-3 pr-1.5 pl-3.5 align-top sm:pl-5">
                          <span className="font-medium whitespace-nowrap">{formatLocalDate(t.local_date, "MMM d")}</span>
                          <span className="block text-[11px] whitespace-nowrap text-muted-foreground">
                            {formatLocalDate(t.local_date, "yyyy")} · {t.module === "academic" ? "Academic" : "General"}
                          </span>
                        </td>
                        <td className={cell}>
                          {Number(t.listening_band).toFixed(1)}
                          <span className="block text-[11px] text-muted-foreground">{t.listening_raw}/40</span>
                        </td>
                        <td className={cell}>
                          {Number(t.reading_band).toFixed(1)}
                          <span className="block text-[11px] text-muted-foreground">{t.reading_raw}/40</span>
                        </td>
                        <td className={cell}>{Number(t.writing_band).toFixed(1)}</td>
                        <td className={cell}>{Number(t.speaking_band).toFixed(1)}</td>
                        <td className="py-2.5 pr-3.5 pl-1.5 text-right align-top sm:pr-5">
                          <span className={cn("numeral inline-block rounded-lg px-2 py-0.5 text-xl font-medium", overall >= target ? "bg-success/12 text-success" : "bg-muted")}>{overall.toFixed(1)}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Section>
    </PageShell>
  );
}
