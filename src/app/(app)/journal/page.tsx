import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { PageHeader, PageShell } from "@/components/page-header";
import { Input } from "@/components/ui/input";
import { addDays, formatLocalDate } from "@/lib/domain/dates";
import { dayState, type DaySummary } from "@/lib/domain/streak";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Journal" };

const STATE_LABEL: Record<string, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-success/12 text-success" },
  rest: { label: "Rest", cls: "bg-muted text-muted-foreground" },
  missed: { label: "Missed", cls: "bg-destructive/10 text-destructive" },
  "today-open": { label: "Today", cls: "bg-flame/15 text-flame-ink" },
};

export default async function JournalPage({ searchParams }: PageProps<"/journal">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const { supabase, userId, profile, today, startDate } = await requireLearner();

  if (q) {
    const safe = q.replace(/[%_]/g, (m) => `\\${m}`);
    const { data: hits } = await supabase
      .from("submissions")
      .select("id, local_date, kind, text, tasks(title)")
      .eq("user_id", userId)
      .ilike("text", `%${safe}%`)
      .order("created_at", { ascending: false })
      .limit(50);
    return (
      <PageShell>
        <PageHeader title="Journal" subtitle={`${hits?.length ?? 0} results for "${q}"`} />
        <SearchBox q={q} />
        <ul className="mt-6 grid gap-2">
          {(hits ?? []).map((h) => {
            const i = h.text.toLowerCase().indexOf(q.toLowerCase());
            const snip = h.text.slice(Math.max(0, i - 60), i + q.length + 80);
            return (
              <li key={h.id}>
                <Link href={`/journal/${h.local_date}`} className="block rounded-2xl border bg-card p-4 outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50">
                  <p className="text-xs text-muted-foreground">
                    {formatLocalDate(h.local_date, "EEE, MMM d, yyyy")} · {(h.tasks as unknown as { title: string } | null)?.title ?? h.kind}
                  </p>
                  <p className="mt-1 font-serif text-[15px]">
                    {i > 60 && "…"}
                    {snip.slice(0, Math.max(0, Math.min(60, i)))}
                    <mark className="rounded bg-flame/25 px-0.5 text-foreground">{snip.slice(Math.min(60, Math.max(0, i)), Math.min(60, Math.max(0, i)) + q.length)}</mark>
                    {snip.slice(Math.min(60, Math.max(0, i)) + q.length)}…
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </PageShell>
    );
  }

  const { data } = await supabase.from("v_day_summary").select("*").eq("user_id", userId).order("local_date", { ascending: false }).limit(400);
  const rows = (data ?? []) as unknown as Array<DaySummary & { day_number: number }>;
  const byDate = new Map(rows.map((r) => [r.local_date, r]));
  const dates: string[] = [];
  for (let d = today; d >= startDate && dates.length < 120; d = addDays(d, -1)) dates.push(d);
  const opts = { today, startDate, restWeekday: profile.rest_weekday };

  return (
    <PageShell>
      <PageHeader title="Journal" subtitle="Every day since you started. Tap a day to see each task, text, score and piece of feedback." />
      <SearchBox q="" />
      <ol className="mt-6 grid gap-2">
        {dates.map((d) => {
          const r = byDate.get(d);
          const st = dayState(d, byDate, opts);
          const s = STATE_LABEL[st] ?? STATE_LABEL.missed;
          return (
            <li key={d}>
              <Link href={`/journal/${d}`} className="flex items-center gap-4 rounded-2xl border bg-card px-4 py-3 outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="w-16 shrink-0">
                  <span className="block text-xs text-muted-foreground">{formatLocalDate(d, "EEE")}</span>
                  <span className="numeral block text-xl">{formatLocalDate(d, "MMM d")}</span>
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  {r ? (
                    <>
                      Day {r.day_number} · {r.done_planned_tasks}/{r.planned_tasks} tasks · {r.minutes_done} min
                    </>
                  ) : (
                    <span className="text-muted-foreground">Not opened</span>
                  )}
                </span>
                <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", s.cls)}>{s.label}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </PageShell>
  );
}

function SearchBox({ q }: { q: string }) {
  return (
    <form action="/journal" className="relative mt-6">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input name="q" defaultValue={q} placeholder="Search all your past writing" aria-label="Search your writing" className="h-12 rounded-xl bg-card pl-10" />
    </form>
  );
}
