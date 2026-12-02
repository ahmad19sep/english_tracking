import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookMarked, BookOpenText, CalendarClock, Check, CheckCircle2, Layers, Search, Sparkles } from "lucide-react";
import { VOCAB } from "@/content";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { diffDays, formatLocalDate } from "@/lib/domain/dates";
import { requireLearner } from "@/lib/server/auth";
import { countDue } from "@/lib/server/vocab";
import { cn, plural } from "@/lib/utils";
import { tintVar } from "../library/labels";
import { ScrollRow } from "../library/scroll-row";
import { AddCardForm } from "./add-card-form";
import { DeleteCardButton } from "./delete-card-button";

export const metadata: Metadata = { title: "Deck" };

const STATES = ["new", "learning", "review", "mature"] as const;
const SOURCES = ["seed", "custom", "upgrade", "noticed"] as const;
const SOURCE_LABEL: Record<string, string> = { seed: "Course", custom: "Mine", upgrade: "Upgrades", noticed: "Noticed" };

/** How far along a card is: one swatch and badge style per state. Labels always go with the color. */
const STATE_STYLE: Record<string, { dot: string; badge: string; hint: string }> = {
  new: { dot: "bg-foreground/30", badge: "bg-muted text-muted-foreground", hint: "Not studied yet" },
  learning: { dot: "bg-flame", badge: "bg-flame/14 text-flame-ink", hint: "First reviews" },
  review: { dot: "bg-vocabulary", badge: "bg-vocabulary/14 text-vocabulary-ink", hint: "Longer gaps each time" },
  mature: { dot: "bg-success", badge: "bg-success/12 text-success", hint: "Gaps of 3 weeks or more" },
  waiting: { dot: "bg-transparent", badge: "border border-dashed text-muted-foreground", hint: "" },
};

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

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
    cn(
      "tap inline-flex shrink-0 items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors",
      focusRing,
      active ? "border-primary bg-primary text-primary-foreground shadow-card" : "bg-card hover:border-foreground/30",
    );
  const shown = (cards ?? []).length;
  const filtering = Boolean(q || state || source || tag || used);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Spaced repetition"
        actions={
          <Link href="/words" className={cn(buttonVariants({ variant: "outline" }), "tap rounded-xl bg-card px-3.5 shadow-card")}>
            <BookOpenText aria-hidden /> Browse all
          </Link>
        }
        title="Deck"
        subtitle={`${totalCards} phrases in your deck · ${waiting.toLocaleString("en-US")} waiting in the course${pending?.length ? ` · ${pending.length} of yours to learn` : ""}`}
      />

      {due > 0 ? (
        <Link href="/today" style={tintVar("var(--vocabulary)")} className={cn("tint lift mt-6 flex items-center gap-3.5 p-4 shadow-raised! sm:gap-4 sm:p-5", focusRing)}>
          <span className="tint-icon size-12 shrink-0">
            <Layers className="size-[22px] text-vocabulary-ink" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-heading text-[1.35rem] leading-tight font-medium">
              <span className="numeral">{due}</span> due today
            </span>
            <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">Review them in today&apos;s vocabulary task.</span>
          </span>
          <span className="inline-flex size-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary text-sm font-medium text-primary-foreground sm:size-auto sm:px-3.5 sm:py-2">
            <span className="max-sm:sr-only">Review</span> <ArrowRight className="size-4" aria-hidden />
          </span>
        </Link>
      ) : (
        <div className="surface mt-6 flex items-center gap-3.5 p-4">
          <CheckCircle2 className="size-6 shrink-0 text-success" aria-hidden />
          <p className="text-sm leading-snug">
            <span className="block font-medium">Nothing due today.</span>
            <span className="text-muted-foreground">{totalCards ? "Cards come back here when it is time to review them." : "New phrases join your deck as you learn them."}</span>
          </p>
        </div>
      )}

      <section aria-label="Cards by stage" className="mt-4">
        {totalCards > 0 && (
          <div className="mb-2.5 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {STATES.map((s) => (counts[s] ? <span key={s} className={cn("h-full min-w-1.5 rounded-full", STATE_STYLE[s].dot)} style={{ flexGrow: counts[s] }} /> : null))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {STATES.map((s) => (
            <Link
              key={s}
              href={href({ state: state === s ? "" : s })}
              aria-current={state === s ? "true" : undefined}
              className={cn("surface lift block p-3.5", focusRing, state === s && "border-primary ring-1 ring-primary")}
            >
              <span className="eyebrow flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", STATE_STYLE[s].dot)} aria-hidden />
                {s}
              </span>
              <span className="numeral mt-1 block text-[2rem] leading-none font-medium">{counts[s]}</span>
              <span className="mt-1.5 block text-xs leading-snug text-muted-foreground">{STATE_STYLE[s].hint}</span>
            </Link>
          ))}
        </div>
      </section>

      <form className="relative mt-6" action="/deck">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input name="q" type="search" defaultValue={q} placeholder="Search phrases and meanings" aria-label="Search the deck" className="h-13 rounded-2xl bg-card pl-11 shadow-card md:text-base dark:bg-card" />
        {state && <input type="hidden" name="state" value={state} />}
        {source && <input type="hidden" name="source" value={source} />}
      </form>

      <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Filter by source">
        {SOURCES.map((s) => (
          <Link key={s} href={href({ source: source === s ? "" : s })} aria-current={source === s ? "true" : undefined} className={chip(source === s)}>
            {SOURCE_LABEL[s]}
          </Link>
        ))}
        <Link href={href({ used: used ? "" : "1" })} aria-current={used ? "true" : undefined} className={chip(used)}>
          <Sparkles className="mr-1.5 size-3.5" aria-hidden /> Used in the wild
        </Link>
      </div>
      {tags.length > 0 && (
        <ScrollRow activeKey={tag} className="mt-1">
          <div className="flex gap-2 md:flex-wrap" role="group" aria-label="Filter by topic">
            {tags.map((t) => (
              <Link key={t} href={href({ tag: tag === t ? "" : t })} aria-current={tag === t ? "true" : undefined} className={chip(tag === t)}>
                #{t}
              </Link>
            ))}
          </div>
        </ScrollRow>
      )}

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">{filtering ? "Matching cards" : "Your cards"}</h2>
        <div className="flex items-center gap-3">
          {shown > 0 && <p className="text-sm text-muted-foreground">{shown === 150 ? "Showing the newest 150" : plural(shown, "card")}</p>}
          {filtering && (
            <Link href="/deck" className={cn("tap -my-2 inline-flex items-center rounded-lg px-2 text-sm font-medium hover:bg-muted", focusRing)}>
              Clear
            </Link>
          )}
        </div>
      </div>

      <div className="mt-3">
        <AddCardForm />
      </div>

      {shown === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={BookMarked}
            title={totalCards === 0 ? "Your deck is empty" : "Nothing matches"}
            body={totalCards === 0 ? "Open today's vocabulary task. New phrases join your deck as you learn them." : "Try another filter or search."}
          />
        </div>
      ) : (
        <ul className="surface mt-4 divide-y overflow-hidden">
          {(cards ?? []).map((c) => {
            const st = (c.vocab_state as unknown as { state: string; due_date: string | null }) ?? { state: "new", due_date: null };
            const stateKey = c.introduced_date ? st.state : "waiting";
            const style = STATE_STYLE[stateKey] ?? STATE_STYLE.new;
            const showDue = st.due_date && st.state !== "new";
            const dueToday = showDue && st.due_date! <= today;
            const inDays = showDue && !dueToday ? diffDays(today, st.due_date!) : 0;
            return (
              <li key={c.id} className="flex items-start gap-2 py-3.5 pr-2 pl-4 sm:pl-5">
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-[1.1rem] leading-snug font-medium">{c.phrase}</p>
                  {c.meaning && <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{c.meaning}</p>}
                  <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium capitalize", style.badge)}>
                      {stateKey === "mature" && <Check className="size-3" strokeWidth={3} aria-hidden />}
                      {stateKey}
                    </span>
                    {showDue && (
                      <span className={cn("inline-flex items-center gap-1", dueToday && "font-medium text-flame-ink")}>
                        <CalendarClock className="size-3.5" aria-hidden />
                        {dueToday ? "due today" : inDays === 1 ? "due tomorrow" : inDays <= 6 ? `due in ${inDays} days` : `due ${formatLocalDate(st.due_date!, "MMM d")}`}
                      </span>
                    )}
                    <span>{SOURCE_LABEL[c.source]}</span>
                    {c.used_count > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-vocabulary/14 px-2 py-0.5 font-medium text-vocabulary-ink">
                        <Sparkles className="size-3" aria-hidden /> used {c.used_count}×
                      </span>
                    )}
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
