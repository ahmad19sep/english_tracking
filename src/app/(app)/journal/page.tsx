import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Minus, Moon, Search, SearchX } from "lucide-react";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, formatLocalDate } from "@/lib/domain/dates";
import { dayState, type DaySummary } from "@/lib/domain/streak";
import { requireLearner } from "@/lib/server/auth";
import { cn, plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Journal" };

const STATE_LABEL: Record<string, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-success/12 text-success" },
  rest: { label: "Rest", cls: "bg-muted text-muted-foreground" },
  missed: { label: "Missed", cls: "bg-destructive/10 text-destructive" },
  "today-open": { label: "Today", cls: "bg-flame/15 text-flame-ink" },
};

/** The dot on the rail: the day's state, with an icon so it never depends on color. */
function RailNode({ state }: { state: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative z-10 grid size-7 place-items-center rounded-full ring-4 ring-background",
        state === "active" && "bg-flame text-on-color",
        state === "rest" && "border border-dashed border-muted-foreground/60 bg-background text-muted-foreground",
        state === "missed" && "border bg-muted text-muted-foreground",
        state === "today-open" && "border-2 border-flame bg-background",
      )}
    >
      {state === "active" && <Check className="size-3.5" strokeWidth={3} />}
      {state === "rest" && <Moon className="size-3.5" />}
      {state === "missed" && <Minus className="size-3.5" />}
      {state === "today-open" && <span className="size-2 rounded-full bg-flame" />}
    </span>
  );
}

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
        <Link href="/journal" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          <ArrowLeft className="size-4" aria-hidden /> All days
        </Link>
        <PageHeader className="mt-2" eyebrow="Search" title="Journal" subtitle={`${hits?.length ?? 0} results for "${q}"`} />
        <SearchBox q={q} />
        {(hits ?? []).length === 0 ? (
          <div className="mt-6">
            <EmptyState icon={SearchX} title="Nothing found" body="Try a shorter word, or one you know you used in a writing or speaking task." />
          </div>
        ) : (
          <ul className="stagger mt-6 grid gap-3">
            {(hits ?? []).map((h) => {
              const i = h.text.toLowerCase().indexOf(q.toLowerCase());
              const snip = h.text.slice(Math.max(0, i - 60), i + q.length + 80);
              return (
                <li key={h.id}>
                  <Link href={`/journal/${h.local_date}`} className="surface lift block p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-5">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{formatLocalDate(h.local_date, "EEE, MMM d, yyyy")}</span>
                      <span aria-hidden>·</span>
                      <span>{(h.tasks as unknown as { title: string } | null)?.title ?? h.kind}</span>
                    </p>
                    <p className="mt-2 font-serif text-[16px] leading-relaxed">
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
        )}
      </PageShell>
    );
  }

  const { data } = await supabase.from("v_day_summary").select("*").eq("user_id", userId).order("local_date", { ascending: false }).limit(400);
  const rows = (data ?? []) as unknown as Array<DaySummary & { day_number: number }>;
  const byDate = new Map(rows.map((r) => [r.local_date, r]));
  const dates: string[] = [];
  for (let d = today; d >= startDate && dates.length < 120; d = addDays(d, -1)) dates.push(d);
  const opts = { today, startDate, restWeekday: profile.rest_weekday };

  const days = dates.map((d) => ({ date: d, row: byDate.get(d), state: dayState(d, byDate, opts) as string }));
  const count = (s: string) => days.filter((d) => d.state === s).length;
  // Month groups, newest first, so the rail reads as a calendar.
  const months: Array<{ key: string; days: typeof days }> = [];
  for (const d of days) {
    const key = d.date.slice(0, 7);
    const last = months[months.length - 1];
    if (last?.key === key) last.days.push(d);
    else months.push({ key, days: [d] });
  }

  return (
    <PageShell>
      <PageHeader title="Journal" subtitle="Every day since you started. Tap a day to see each task, text, score and piece of feedback." />
      <SearchBox q="" />

      <ul className="mt-4 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Days so far">
        {[
          { label: "Active", n: count("active"), icon: Check, cls: "bg-flame text-on-color" },
          { label: "Rest", n: count("rest"), icon: Moon, cls: "border border-dashed border-muted-foreground/60 text-muted-foreground" },
          { label: "Missed", n: count("missed"), icon: Minus, cls: "border bg-muted text-muted-foreground" },
        ].map(({ label, n, icon: Icon, cls }) => (
          <li key={label} className="surface flex items-center gap-2.5 px-3 py-3 sm:px-4">
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", cls)} aria-hidden>
              <Icon className="size-3.5" strokeWidth={label === "Active" ? 3 : 2} />
            </span>
            <div className="min-w-0">
              <p className="numeral text-xl leading-none font-medium">{n}</p>
              <p className="mt-1 text-xs leading-none text-muted-foreground">{label}</p>
            </div>
          </li>
        ))}
      </ul>

      {months.map((m) => (
        <section key={m.key} className="mt-8" aria-labelledby={`month-${m.key}`}>
          <h2 id={`month-${m.key}`} className="flex items-baseline justify-between gap-3 text-[1.2rem] leading-tight font-medium tracking-tight">
            {formatLocalDate(`${m.key}-01`, "MMMM yyyy")}
            <span className="font-sans text-xs font-normal tracking-normal text-muted-foreground">{plural(m.days.length, "day")}</span>
          </h2>
          <ol className="mt-3">
            {m.days.map(({ date: d, row: r, state: st }, i) => {
              const s = STATE_LABEL[st] ?? STATE_LABEL.missed;
              const quiet = st === "missed" || st === "rest";
              const pct = r && r.planned_tasks > 0 ? Math.min(100, (r.done_planned_tasks / r.planned_tasks) * 100) : 0;
              return (
                <li key={d} className="relative grid grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 pb-2.5 last:pb-0">
                  {/* The rail */}
                  <span
                    aria-hidden
                    className={cn("absolute left-[calc(0.875rem-0.5px)] w-px bg-border", i === 0 ? "top-1/2" : "top-0", i === m.days.length - 1 ? "bottom-1/2" : "bottom-0")}
                  />
                  <RailNode state={st in STATE_LABEL ? st : "missed"} />
                  <Link
                    href={`/journal/${d}`}
                    className={cn(
                      "lift flex min-h-[4.25rem] items-center gap-3 rounded-2xl border px-3.5 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:gap-4 sm:px-4",
                      quiet ? "border-dashed bg-card/50" : "bg-card shadow-card",
                      st === "today-open" && "border-flame/50",
                    )}
                  >
                    <span className="w-10 shrink-0 text-center">
                      <span className="numeral block text-2xl leading-none font-medium">{formatLocalDate(d, "d")}</span>
                      <span className="mt-1 block text-[11px] leading-none text-muted-foreground">{formatLocalDate(d, "EEE")}</span>
                    </span>
                    <span className="min-w-0 flex-1 border-l pl-3 sm:pl-4">
                      {r ? (
                        <>
                          <span className="flex flex-col text-sm leading-snug sm:flex-row sm:items-baseline sm:gap-2">
                            <span className="font-medium whitespace-nowrap">Day {r.day_number}</span>
                            <span className="truncate text-[13px] text-muted-foreground sm:text-sm">
                              {r.done_planned_tasks}/{r.planned_tasks} tasks · {r.minutes_done} min
                            </span>
                          </span>
                          <span className="mt-1.5 block h-1.5 max-w-44 overflow-hidden rounded-full bg-muted sm:mt-2" aria-hidden>
                            <span className={cn("block h-full rounded-full", st === "active" || st === "today-open" ? "bg-flame" : "bg-muted-foreground/50")} style={{ width: `${pct}%` }} />
                          </span>
                        </>
                      ) : (
                        <span className="text-sm text-muted-foreground">Not opened</span>
                      )}
                    </span>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs leading-none font-medium", s.cls)}>{s.label}</span>
                    <ChevronRight className="hidden size-4 shrink-0 text-muted-foreground sm:block" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </PageShell>
  );
}

function SearchBox({ q }: { q: string }) {
  return (
    <form action="/journal" role="search" className="relative mt-6">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Search all your past writing"
        aria-label="Search your writing"
        className="h-14 rounded-2xl bg-card pr-14 pl-11 text-base shadow-card sm:pr-24 md:text-base dark:bg-card"
      />
      <Button type="submit" className="tap absolute top-1/2 right-1.5 h-11 -translate-y-1/2 rounded-xl px-0 sm:px-4">
        <ArrowRight className="sm:hidden" aria-hidden />
        <span className="sr-only sm:not-sr-only">Search</span>
      </Button>
    </form>
  );
}
