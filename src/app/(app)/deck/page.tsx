import type { Metadata } from "next";
import Link from "next/link";
import { BookMarked, BookOpenText, Search, Sparkles } from "lucide-react";
import { VOCAB } from "@/content";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireLearner } from "@/lib/server/auth";
import { countDue } from "@/lib/server/vocab";
import { cn } from "@/lib/utils";
import { AddCardForm } from "./add-card-form";
import { DeleteCardButton } from "./delete-card-button";

export const metadata: Metadata = { title: "Deck" };

const STATES = ["new", "learning", "review", "mature"] as const;
const SOURCES = ["seed", "custom", "upgrade", "noticed"] as const;
const SOURCE_LABEL: Record<string, string> = { seed: "Course", custom: "Mine", upgrade: "Upgrades", noticed: "Noticed" };

export default async function DeckPage({ searchParams }: PageProps<"/deck">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const state = typeof sp.state === "string" && (STATES as readonly string[]).includes(sp.state) ? sp.state : "";
  const source = typeof sp.source === "string" && (SOURCES as readonly string[]).includes(sp.source) ? sp.source : "";
  const tag = typeof sp.tag === "string" ? sp.tag : "";
  const used = sp.used === "1";
  const { supabase, userId, today } = await requireLearner();

  let query = supabase
    .from("vocab_cards")
    .select(state ? "id, phrase, meaning, source, tags, used_count, last_used_date, introduced_date, vocab_state!inner(state, due_date, interval_days)" : "id, phrase, meaning, source, tags, used_count, last_used_date, introduced_date, vocab_state(state, due_date, interval_days)")
    .eq("user_id", userId)
    .order("introduced_date", { ascending: false, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(150);
  if (q) query = query.or(`phrase.ilike.%${q.replace(/[%,()]/g, "")}%,meaning.ilike.%${q.replace(/[%,()]/g, "")}%`);
  if (state) query = query.eq("vocab_state.state", state);
  if (source) query = query.eq("source", source);
  if (tag) query = query.contains("tags", [tag]);
  if (used) query = query.gt("used_count", 0);

  const [{ data: cards }, { data: allStates }, due, { data: pending }] = await Promise.all([
    query,
    supabase.from("vocab_state").select("state").eq("user_id", userId),
    countDue(supabase, userId, today),
    supabase.from("vocab_cards").select("id").eq("user_id", userId).is("introduced_date", null),
  ]);
  const counts = Object.fromEntries(STATES.map((s) => [s, (allStates ?? []).filter((r) => r.state === s).length]));
  const totalCards = (allStates ?? []).length;
  const { data: seededCards } = await supabase
    .from("vocab_cards")
    .select("content_id")
    .eq("user_id", userId)
    .eq("source", "seed");
  const courseIds = new Set(VOCAB.map((item) => item.id));
  const learnedCourseIds = new Set((seededCards ?? []).flatMap((card) => card.content_id && courseIds.has(card.content_id) ? [card.content_id] : []));
  const waiting = VOCAB.length - learnedCourseIds.size;
  const tags = [...new Set((cards ?? []).flatMap((c) => c.tags))].slice(0, 16);

  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(q && { q }), ...(state && { state }), ...(source && { source }), ...(tag && { tag }), ...(used && { used: "1" }), ...patch });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `/deck${p.size ? `?${p}` : ""}`;
  };
  const chip = (active: boolean) =>
    cn("tap inline-flex items-center rounded-full border px-3 text-sm transition-colors", active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-foreground/30");

  return (
    <PageShell>
      <PageHeader
        actions={
          <Link href="/words" className={cn(buttonVariants({ variant: "outline" }), "tap rounded-xl")}>
            <BookOpenText aria-hidden /> Browse all
          </Link>
        }
        title="Deck"
        subtitle={`${totalCards} phrases in your deck · ${due} due today · ${waiting} waiting in the course${pending?.length ? ` · ${pending.length} of yours to learn` : ""}`}
      />

      <div className="mt-6 grid grid-cols-4 gap-2">
        {STATES.map((s) => (
          <Link key={s} href={href({ state: state === s ? "" : s })} className={cn("rounded-2xl border bg-card p-3 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50", state === s && "border-primary ring-1 ring-primary")}>
            <span className="numeral block text-2xl">{counts[s]}</span>
            <span className="text-xs text-muted-foreground capitalize">{s}</span>
          </Link>
        ))}
      </div>

      <form className="relative mt-4" action="/deck">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input name="q" defaultValue={q} placeholder="Search phrases and meanings" aria-label="Search the deck" className="h-12 rounded-xl bg-card pl-10" />
        {state && <input type="hidden" name="state" value={state} />}
        {source && <input type="hidden" name="source" value={source} />}
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {SOURCES.map((s) => (
          <Link key={s} href={href({ source: source === s ? "" : s })} className={chip(source === s)}>
            {SOURCE_LABEL[s]}
          </Link>
        ))}
        <Link href={href({ used: used ? "" : "1" })} className={chip(used)}>
          <Sparkles className="mr-1 size-3.5" aria-hidden /> Used in the wild
        </Link>
        {tags.map((t) => (
          <Link key={t} href={href({ tag: tag === t ? "" : t })} className={chip(tag === t)}>
            #{t}
          </Link>
        ))}
      </div>

      <div className="mt-6">
        <AddCardForm />
      </div>

      {(cards ?? []).length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={BookMarked}
            title={totalCards === 0 ? "Your deck is empty" : "Nothing matches"}
            body={totalCards === 0 ? "Open today's vocabulary task. New phrases join your deck as you learn them." : "Try another filter or search."}
          />
        </div>
      ) : (
        <ul className="mt-6 divide-y rounded-2xl border bg-card">
          {(cards ?? []).map((c) => {
            const st = (c.vocab_state as unknown as { state: string; due_date: string | null }) ?? { state: "new", due_date: null };
            return (
              <li key={c.id} className="flex items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {c.phrase}
                    {c.used_count > 0 && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-vocabulary/12 px-2 py-0.5 align-middle text-xs text-vocabulary-ink">
                        <Sparkles className="size-3" aria-hidden /> used {c.used_count}×
                      </span>
                    )}
                  </p>
                  {c.meaning && <p className="text-sm text-muted-foreground">{c.meaning}</p>}
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span className="capitalize">{c.introduced_date ? st.state : "waiting"}</span>
                    {st.due_date && st.state !== "new" && ` · due ${st.due_date <= today ? "today" : st.due_date}`}
                    {" · "}
                    {SOURCE_LABEL[c.source]}
                  </p>
                </div>
                {c.source !== "seed" && <DeleteCardButton id={c.id} phrase={c.phrase} />}
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
