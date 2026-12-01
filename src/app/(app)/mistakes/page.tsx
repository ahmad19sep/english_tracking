import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Repeat2 } from "lucide-react";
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

  return (
    <PageShell>
      <PageHeader
        title="Mistake Bank"
        subtitle={rows.length ? `${activeTotal} active · ${fixedTotal} fixed. A mistake is fixed after 3 correct reviews in a row and 14 days without coming back.` : undefined}
        actions={
          activeTotal > 0 ? (
            <Button asChild variant="outline" className="tap rounded-xl">
              <Link href="/mistakes/review">Review now</Link>
            </Button>
          ) : null
        }
      />
      {groups.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={Repeat2} title="No mistakes yet" body="Every mistake found by a check lands here. Then it comes back in your daily review until it is fixed." />
        </div>
      ) : (
        <ul className="mt-6 grid gap-2.5">
          {groups.map((g) => {
            const unit = GRAMMAR.find((u) => u.categories.includes(g.category));
            const isOpen = open === g.category;
            return (
              <li key={g.category} className={cn("rounded-2xl border bg-card", isOpen && "ring-1 ring-grammar")}>
                <Link
                  href={isOpen ? "/mistakes" : `/mistakes?category=${g.category}`}
                  scroll={false}
                  aria-expanded={isOpen}
                  className="flex items-center gap-4 px-4 py-3.5 outline-none focus-visible:bg-muted"
                >
                  <span className="numeral w-12 text-3xl tabular-nums">{g.total}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium capitalize">{g.category.replaceAll("_", " ")}</span>
                    <span className="block text-sm text-muted-foreground">
                      {g.active} active · {g.fixed} fixed{g.lastSeen && ` · last seen ${formatLocalDate(g.lastSeen, "MMM d")}`}
                    </span>
                  </span>
                  <ArrowRight className={cn("size-4 text-muted-foreground transition-transform", isOpen && "rotate-90")} aria-hidden />
                </Link>
                {isOpen && (
                  <div className="border-t px-4 py-4">
                    <ul className="grid gap-3">
                      {g.items.slice(0, 30).map((m) => (
                        <li key={m.id} className="text-sm">
                          <p>
                            <span className="text-muted-foreground line-through decoration-destructive/50">{m.wrong}</span> →{" "}
                            <span className="font-medium">{m.right}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {m.why && `${m.why} · `}
                            {m.occurrences}× · {m.state === "fixed" ? "fixed" : `${m.correct_streak}/3 correct in a row`}
                          </p>
                        </li>
                      ))}
                    </ul>
                    {unit && (
                      <Button asChild variant="outline" className="tap mt-4 rounded-xl">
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
      )}
    </PageShell>
  );
}
