import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookMarked, Check, ChevronDown, ChevronRight, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  filterWordCatalog,
  listProgress,
  WORD_TYPE_LABEL,
  WORD_TYPES,
  wordOfTheDay,
  type WordCategory,
  type WordCefr,
  type WordRegister,
  type WordType,
} from "@/lib/domain/word-catalog";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";
import { tintVar } from "../library/labels";
import { ScrollRow } from "../library/scroll-row";
import { CATALOG, FACETS } from "./catalog";
import { LearnButton, SpeakButton } from "./word-controls";

export const metadata: Metadata = { title: "Words & phrases" };

const PAGE_SIZE = 36;

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const selectClass =
  "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
const badge = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium";

function single(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

export default async function WordsPage({ searchParams }: PageProps<"/words">) {
  const sp = await searchParams;
  const q = single(sp.q).trim().slice(0, 120);
  const categoryValue = single(sp.category);
  const category = FACETS.categories.some((facet) => facet.value === categoryValue)
    ? (categoryValue as WordCategory)
    : undefined;
  const stageValue = Number(single(sp.stage));
  const stage = FACETS.stages.find((facet) => facet.value === stageValue)?.value;
  const tagValue = single(sp.tag);
  const tag = FACETS.tags.find((facet) => facet.value === tagValue)?.value;
  const registerValue = single(sp.register);
  const register = FACETS.registers.some((facet) => facet.value === registerValue)
    ? (registerValue as WordRegister)
    : undefined;

  const typeValue = single(sp.type);
  const type = (WORD_TYPES as string[]).includes(typeValue) ? (typeValue as WordType) : undefined;
  const cefrValue = single(sp.cefr);
  const cefr = ["B2", "C1", "C2"].includes(cefrValue) ? (cefrValue as WordCefr) : undefined;

  const filtered = filterWordCatalog(CATALOG, { query: q, category, stage, tag, register, type, cefr });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const requestedPage = Number.parseInt(single(sp.page), 10);
  const page = Number.isFinite(requestedPage) ? Math.min(Math.max(1, requestedPage), totalPages) : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const entries = filtered.slice(offset, offset + PAGE_SIZE);

  const { supabase, userId, today, profile } = await requireLearner();
  const { data: learnedRows, error } = await supabase
    .from("vocab_cards")
    .select("content_id")
    .eq("user_id", userId)
    .not("content_id", "is", null)
    .limit(5000);
  if (error) throw new Error("Could not check your deck.");
  const learned = new Set((learnedRows ?? []).flatMap((row) => (row.content_id ? [row.content_id] : [])));
  const progress = listProgress(CATALOG, learned);
  const levelForToday: WordCefr = profile.current_level === "C2" || profile.current_level === "C1+" ? "C2" : profile.current_level === "C1" || profile.current_level === "B2+" ? "C1" : "B2";
  const wotd = wordOfTheDay(CATALOG, today, levelForToday);

  const queryParams = (targetPage: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (stage) params.set("stage", String(stage));
    if (tag) params.set("tag", tag);
    if (register) params.set("register", register);
    if (type) params.set("type", type);
    if (cefr) params.set("cefr", cefr);
    if (targetPage > 1) params.set("page", String(targetPage));
    return `/words${params.size ? `?${params}` : ""}`;
  };

  const activeFilters = Boolean(q || category || stage || tag || register || type || cefr);
  const moreCount = [category, stage, tag, register].filter(Boolean).length;
  const listHref = (patch: { type?: WordType | null; cefr?: WordCefr | null }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    const t = "type" in patch ? patch.type : type;
    const c = "cefr" in patch ? patch.cefr : cefr;
    if (t) p.set("type", t);
    if (c) p.set("cefr", c);
    return `/words${p.size ? `?${p}` : ""}`;
  };
  const from = filtered.length ? offset + 1 : 0;
  const to = Math.min(offset + PAGE_SIZE, filtered.length);

  const learnedTotal = [...progress.values()].reduce((sum, p) => sum + p.learned, 0);
  const lists: Array<{ key: string; label: string; href: string; active: boolean; learned: number; total: number }> = [
    { key: "all", label: "All", href: listHref({ type: null }), active: !type, learned: learnedTotal, total: CATALOG.length },
    ...WORD_TYPES.flatMap((t) => {
      const p = progress.get(t)!;
      return p.total ? [{ key: t, label: WORD_TYPE_LABEL[t], href: listHref({ type: t }), active: type === t, learned: p.learned, total: p.total }] : [];
    }),
  ];
  const levelChip = (active: boolean) =>
    cn(
      "tap inline-flex shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
      focusRing,
      active ? "border-primary bg-primary text-primary-foreground shadow-card" : "bg-card hover:border-foreground/30",
    );

  const showWotd = wotd && wotd.kind === "vocab" && !activeFilters;

  return (
    <PageShell wide>
      <PageHeader
        eyebrow="Learner's dictionary"
        title="Words & phrases"
        subtitle={`${CATALOG.length.toLocaleString("en-US")} words, collocations, phrasal verbs, idioms and client phrases, each with American pronunciation, examples and the common mistake.`}
        actions={
          <Link href="/deck" className={cn(buttonVariants({ variant: "outline" }), "tap rounded-xl bg-card px-3.5 shadow-card")}>
            <BookMarked aria-hidden /> My deck
            <span className="numeral rounded-full bg-vocabulary/14 px-2 py-0.5 text-xs font-medium text-vocabulary-ink">{learnedTotal.toLocaleString("en-US")}</span>
          </Link>
        }
      />

      {showWotd && (
        <section aria-label="Word of the day" style={tintVar("var(--vocabulary)")} className="tint relative mt-6 overflow-hidden rounded-3xl! p-5 shadow-raised! sm:p-8">
          <span
            aria-hidden
            data-letter={wotd.phrase.replace(/^(a|an|the|to) /i, "")[0]?.toLowerCase()}
            className="pointer-events-none absolute -right-3 -bottom-16 font-heading text-[15rem] leading-none font-medium text-vocabulary/10 select-none before:content-[attr(data-letter)] sm:right-4 sm:-bottom-20 sm:text-[20rem]"
          />
          <div className="relative grid gap-5 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-flame-ink">
                <Sparkles className="size-4" aria-hidden /> Word of the day
                <span className={cn(badge, "bg-vocabulary/14 text-vocabulary-ink")}>{wotd.cefr}</span>
              </p>
              <h2 className={cn("mt-3 leading-[1.05] font-medium tracking-tight text-balance break-words", wotd.phrase.length > 14 ? "text-[2rem] sm:text-[2.6rem]" : "text-[2.75rem] sm:text-6xl")}>
                <Link href={`/words/${wotd.id}`} className={cn("rounded-lg decoration-vocabulary decoration-2 underline-offset-[6px] hover:underline", focusRing)}>
                  {wotd.phrase}
                </Link>
              </h2>
              <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[15px] text-muted-foreground">
                <span className="font-serif text-base italic">{wotd.item.pos}</span>
                <span>{wotd.item.ipa}</span>
              </p>
              <p className="mt-4 max-w-xl text-[1.15rem] leading-relaxed text-pretty">{wotd.item.meaning}</p>
            </div>
            <div className="flex min-w-0 flex-col justify-end gap-5">
              <p className="border-l-2 border-vocabulary pl-4 font-serif text-[17px] leading-relaxed text-foreground/85">{wotd.item.examples[0]}</p>
              <div className="flex flex-wrap gap-2.5">
                <LearnButton contentId={wotd.id} initialLearned={learned.has(wotd.id)} />
                <SpeakButton phrase={wotd.phrase} />
              </div>
            </div>
          </div>
        </section>
      )}

      <form action="/words" className="mt-6">
        {type && <input type="hidden" name="type" value={type} />}
        {cefr && <input type="hidden" name="cefr" value={cefr} />}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={120}
            aria-label="Search"
            placeholder="Phrase, meaning, example…"
            className="h-14 rounded-2xl bg-card pr-28 pl-11 shadow-card md:text-base dark:bg-card"
          />
          <Button type="submit" className="absolute top-1.5 right-1.5 h-11 rounded-xl px-4 text-sm">
            Search
          </Button>
        </div>

        <nav aria-label="Word lists" className="mt-3">
          <ScrollRow activeKey={type ?? "all"}>
            <ul className="flex gap-2 xl:grid xl:grid-flow-col xl:auto-cols-fr">
              {lists.map((l) => (
                <li key={l.key} className="shrink-0 xl:min-w-0">
                  <Link
                    href={l.href}
                    aria-current={l.active ? "page" : undefined}
                    className={cn(
                      "flex h-full min-w-[8.75rem] flex-col justify-between gap-1.5 rounded-2xl border px-3.5 py-2.5 transition-colors xl:min-w-0",
                      focusRing,
                      l.active ? "border-primary bg-primary text-primary-foreground shadow-card" : "bg-card shadow-card hover:border-foreground/30",
                    )}
                  >
                    <span className="text-sm font-medium whitespace-nowrap">{l.label}</span>
                    <span className="flex items-center gap-2.5">
                      <span className={cn("block h-1 min-w-6 flex-1 overflow-hidden rounded-full", l.active ? "bg-primary-foreground/20" : "bg-foreground/10")} aria-hidden>
                        <span className="block h-full rounded-full bg-vocabulary" style={{ width: `${l.learned ? Math.max(6, Math.round((l.learned / l.total) * 100)) : 0}%` }} />
                      </span>
                      <span className={cn("numeral text-xs whitespace-nowrap", l.active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                        {l.learned.toLocaleString("en-US")}/{l.total.toLocaleString("en-US")}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </ScrollRow>
        </nav>

        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Level">
          {([null, "B2", "C1", "C2"] as const).map((c) => (
            <Link key={c ?? "all"} href={listHref({ cefr: c })} aria-current={cefr === (c ?? undefined) ? "true" : undefined} className={levelChip(cefr === (c ?? undefined))}>
              {c ?? "All levels"}
            </Link>
          ))}
        </div>

        <details className="group mt-1" open={moreCount > 0}>
          <summary className={cn("tap inline-flex cursor-pointer list-none items-center gap-2 rounded-lg text-sm font-medium [&::-webkit-details-marker]:hidden", focusRing)}>
            <SlidersHorizontal className="size-4" aria-hidden /> More filters
            {moreCount > 0 && <span className="numeral grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-foreground">{moreCount}</span>}
            <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="surface mt-1 p-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <label className="grid gap-1.5">
                <span className="text-sm font-medium">Category</span>
                <select name="category" defaultValue={category ?? ""} className={selectClass}>
                  <option value="">All categories</option>
                  {FACETS.categories.map((facet) => (
                    <option key={facet.value} value={facet.value}>
                      {facet.value[0].toUpperCase() + facet.value.slice(1)} ({facet.count})
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5">
                <span className="text-sm font-medium">Stage</span>
                <select name="stage" defaultValue={stage ?? ""} className={selectClass}>
                  <option value="">All stages</option>
                  {FACETS.stages.map((facet) => (
                    <option key={facet.value} value={facet.value}>
                      Stage {facet.value} ({facet.count})
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5">
                <span className="text-sm font-medium">Topic</span>
                <select name="tag" defaultValue={tag ?? ""} className={selectClass}>
                  <option value="">All topics</option>
                  {FACETS.tags.map((facet) => (
                    <option key={facet.value} value={facet.value}>
                      {facet.value.replaceAll("-", " ")} ({facet.count})
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5">
                <span className="text-sm font-medium">Register</span>
                <select name="register" defaultValue={register ?? ""} className={selectClass}>
                  <option value="">All registers</option>
                  {FACETS.registers.map((facet) => (
                    <option key={facet.value} value={facet.value}>
                      {facet.value[0].toUpperCase() + facet.value.slice(1)} ({facet.count})
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-md text-xs leading-relaxed text-muted-foreground">Stage and register apply to vocabulary items; client phrases use situation and tone.</p>
              <Button type="submit" variant="outline" className="tap rounded-xl bg-card px-4">
                Apply filters
              </Button>
            </div>
          </div>
        </details>
      </form>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">
          <span className="numeral">{filtered.length.toLocaleString("en-US")}</span> {filtered.length === 1 ? "result" : "results"}
        </h2>
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground">
            Showing {from.toLocaleString("en-US")}–{to.toLocaleString("en-US")}
          </p>
          {activeFilters && (
            <Link href="/words" className={cn("tap -my-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm font-medium hover:bg-muted", focusRing)}>
              <X className="size-3.5" aria-hidden /> Clear
            </Link>
          )}
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={Search} title="No matching items" body="Try a broader search or clear one of the filters." action={<Link href="/words" className={cn(buttonVariants({ variant: "outline" }), "tap rounded-xl px-4")}>Clear filters</Link>} />
        </div>
      ) : (
        <ul className="mt-3 grid gap-2.5 md:grid-cols-2 md:gap-3 xl:grid-cols-3">
          {entries.map((entry) => {
            const isVocab = entry.kind === "vocab";
            const description = isVocab ? entry.item.meaning : entry.item.example;
            const inDeck = learned.has(entry.id);
            return (
              <li key={entry.id}>
                <Link href={`/words/${entry.id}`} className={cn("surface lift group flex h-full flex-col px-4 py-3.5 md:p-4", focusRing)}>
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-heading text-[1.2rem] leading-snug font-medium group-hover:text-vocabulary-ink">{entry.phrase}</span>
                    {inDeck ? (
                      <span className={cn(badge, "mt-0.5 shrink-0 gap-1 bg-vocabulary/14 text-vocabulary-ink")}>
                        <Check className="size-3" strokeWidth={3} aria-hidden /> In deck
                      </span>
                    ) : (
                      <ChevronRight className="mt-1.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                    )}
                  </span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className={cn(badge, "bg-muted text-muted-foreground")}>{WORD_TYPE_LABEL[entry.type].replace(/s$/, "")}</span>
                    {entry.cefr && <span className={cn(badge, "bg-vocabulary/14 text-vocabulary-ink")}>{entry.cefr}</span>}
                    {!isVocab && <span className={cn(badge, "bg-client/12 text-client-ink capitalize")}>{entry.item.tone}</span>}
                    {isVocab && entry.type === "word" && <span className="font-serif text-sm text-muted-foreground italic">{entry.item.pos}</span>}
                    {entry.register && entry.register !== "neutral" && <span className="text-xs text-muted-foreground capitalize">· {entry.register}</span>}
                  </span>
                  <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground md:line-clamp-3">{description}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <nav aria-label="Words pages" className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <span className="justify-self-start">
            {page > 1 && (
              <Link href={queryParams(page - 1)} className={cn(buttonVariants({ variant: "outline" }), "tap h-12 rounded-2xl bg-card px-4 text-[15px] shadow-card")}>
                <ArrowLeft aria-hidden /> Previous
              </Link>
            )}
          </span>
          <span className="text-center text-sm text-muted-foreground">
            Page <span className="numeral text-base font-medium text-foreground">{page}</span> of <span className="numeral">{totalPages}</span>
          </span>
          <span className="justify-self-end">
            {page < totalPages && (
              <Link href={queryParams(page + 1)} className={cn(buttonVariants(), "tap h-12 rounded-2xl px-5 text-[15px]")}>
                Next <ArrowRight aria-hidden />
              </Link>
            )}
          </span>
        </nav>
      )}
    </PageShell>
  );
}
