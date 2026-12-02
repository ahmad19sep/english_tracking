import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Repeat2 } from "lucide-react";
import { GRAMMAR } from "@/content";
import { MISTAKE_CATEGORIES } from "@/content/schemas";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { formatLocalDate } from "@/lib/domain/dates";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Mistake Bank" };

export default async function MistakesPage({ searchParams }: PageProps<"/mistakes">) {
  const sp = await searchParams;
  const open = typeof sp.category === "string" && (MISTAKE_CATEGORIES as readonly string[]).includes(sp.category) ? sp.category : null;
  const { supabase, userId } = await requireLearner();
  const { data } = await supabase
    .from("mistakes")
    .select("id, category, wrong, right, why, occurrences, last_seen, state, correct_streak")
    .eq("user_id", userId)
    .order("last_seen", { ascending: false })
    .limit(1000);
  const rows = data ?? [];

  const groups = MISTAKE_CATEGORIES.map((c) => {
    const items = rows.filter((r) => r.category === c);
    return {
      category: c,
      items,
      total: items.reduce((s, r) => s + r.occurrences, 0),
      active: items.filter((r) => r.state === "active").length,
      fixed: items.filter((r) => r.state === "fixed").length,
      lastSeen: items[0]?.last_seen ?? null,
    };
  })
    .filter((g) => g.items.length > 0)
    .sort((a, b) => b.total - a.total);

  const fixedTotal = rows.filter((r) => r.state === "fixed").length;
  const activeTotal = rows.length - fixedTotal;
  const grandTotal = groups.reduce((s, g) => s + g.total, 0);
  const fixedPct = rows.length ? Math.round((fixedTotal / rows.length) * 100) : 0;

  return (
    <PageShell>
      <PageHeader
        title="Mistake Bank"
        subtitle={rows.length ? `${activeTotal} active · ${fixedTotal} fixed. A mistake is fixed after 3 correct reviews in a row and 14 days without coming back.` : undefined}
      />
      {groups.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={Repeat2} title="No mistakes yet" body="Every mistake found by a check lands here. Then it comes back in your daily review until it is fixed." />
        </div>
      ) : (
        <>
          {/* The feature card: where the bank stands, and the one action. */}
          <section className="tint rise mt-6 p-5 sm:p-6" style={{ "--tint": "var(--grammar)" } as React.CSSProperties} aria-label="Summary">
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <dl className="flex gap-7 sm:gap-10">
                <div>
                  <dt className="eyebrow">Active</dt>
                  <dd className="numeral mt-1.5 text-[2.75rem] leading-none font-medium">{activeTotal}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Fixed</dt>
                  <dd className="numeral mt-1.5 text-[2.75rem] leading-none font-medium">{fixedTotal}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Times seen</dt>
                  <dd className="numeral mt-1.5 text-[2.75rem] leading-none font-medium">{grandTotal}</dd>
                </div>
              </dl>
              {activeTotal > 0 && (
                <Button asChild className="tap order-last h-12 w-full rounded-2xl px-6 text-[15px] sm:order-none sm:w-auto">
                  <Link href="/mistakes/review">
                    <Repeat2 /> Review now
                  </Link>
                </Button>
              )}
              <div className="sm:col-span-2">
                <div className="meter" aria-hidden>
                  <div style={{ width: `${fixedPct}%` }} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {fixedPct}% fixed · {rows.length} different {rows.length === 1 ? "mistake" : "mistakes"} in the bank
                </p>
              </div>
            </div>
          </section>

          <div className="mt-8 mb-3 flex items-end justify-between gap-3">
            <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">By category</h2>
            <p className="text-sm text-muted-foreground">Most common first</p>
          </div>
          <ul className="stagger grid gap-3">
            {groups.map((g) => {
              const unit = GRAMMAR.find((u) => u.categories.includes(g.category));
              const isOpen = open === g.category;
              const share = grandTotal ? (g.total / grandTotal) * 100 : 0;
              return (
                <li key={g.category} className={cn("surface overflow-hidden", isOpen ? "border-grammar/70 shadow-raised" : "lift")}>
                  <Link
                    href={isOpen ? "/mistakes" : `/mistakes?category=${g.category}`}
                    scroll={false}
                    aria-expanded={isOpen}
                    className="flex items-center gap-4 px-4 py-4 outline-none focus-visible:bg-muted sm:px-5"
                  >
                    <span className="numeral w-12 shrink-0 text-center text-[2.25rem] leading-none font-medium tabular-nums">{g.total}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="block text-[17px] leading-tight font-medium capitalize">{g.category.replaceAll("_", " ")}</span>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{Math.round(share)}%</span>
                      </span>
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <span className="block h-full rounded-full bg-grammar" style={{ width: `${Math.max(2, share)}%` }} />
                      </span>
                      <span className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="rounded-full bg-grammar/15 px-2 py-1 leading-none font-medium text-grammar-ink">{g.active} active</span>
                        <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 leading-none font-medium", g.fixed > 0 ? "bg-success/12 text-success" : "bg-muted text-muted-foreground")}>
                          {g.fixed > 0 && <Check className="size-3" strokeWidth={3} aria-hidden />}
                          {g.fixed} fixed
                        </span>
                        {g.lastSeen && <span className="text-muted-foreground">last seen {formatLocalDate(g.lastSeen, "MMM d")}</span>}
                      </span>
                    </span>
                    <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} aria-hidden />
                  </Link>
                  {isOpen && (
                    <div className="rise border-t bg-muted/25 px-4 py-4 sm:px-5">
                      <ul className="grid gap-2.5">
                        {g.items.slice(0, 30).map((m) => (
                          <li key={m.id} className="rounded-xl border bg-card px-3.5 py-3 text-sm">
                            <p className="leading-snug">
                              <span className="text-muted-foreground line-through decoration-destructive/50">{m.wrong}</span> <span aria-hidden>→</span>{" "}
                              <span className="font-medium">{m.right}</span>
                            </p>
                            {m.why && <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{m.why}</p>}
                            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span className="tabular-nums">seen {m.occurrences}×</span>
                              {m.state === "fixed" ? (
                                <span className="inline-flex items-center gap-1 font-medium text-success">
                                  <Check className="size-3.5" strokeWidth={3} aria-hidden /> fixed
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5">
                                  <span className="flex gap-1" aria-hidden>
                                    {[0, 1, 2].map((n) => (
                                      <span key={n} className={cn("size-2 rounded-full", n < m.correct_streak ? "bg-success" : "bg-foreground/15")} />
                                    ))}
                                  </span>
                                  {m.correct_streak}/3 correct in a row
                                </span>
                              )}
                            </p>
                          </li>
                        ))}
                      </ul>
                      {g.items.length > 30 && <p className="mt-3 text-xs text-muted-foreground">Showing the 30 most recent of {g.items.length}.</p>}
                      {unit && (
                        <Button asChild variant="outline" className="tap mt-4 h-auto min-h-11 w-full justify-between rounded-xl bg-card px-4 py-2.5 text-left whitespace-normal sm:w-auto sm:justify-center">
                          <Link href={`/library/grammar/${unit.id}`}>
                            Study: {unit.title} <ArrowRight />
                          </Link>
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </PageShell>
  );
}
