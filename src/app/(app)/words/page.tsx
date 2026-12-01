import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookMarked, Check, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { PHRASES, VOCAB } from "@/content";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildWordCatalog,
  filterWordCatalog,
  listProgress,
  WORD_TYPE_LABEL,
  WORD_TYPES,
  wordCatalogFacets,
  wordOfTheDay,
  type WordCategory,
  type WordCefr,
  type WordRegister,
  type WordType,
} from "@/lib/domain/word-catalog";
import { LearnButton, SpeakButton } from "./word-controls";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Words & phrases" };

const PAGE_SIZE = 36;
const CATALOG = buildWordCatalog(VOCAB, PHRASES);
const FACETS = wordCatalogFacets(CATALOG);

const selectClass =
  "h-11 w-full rounded-xl border bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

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
  const moreFilters = Boolean(category || stage || tag || register);
  const listHref = (patch: { type?: WordType | null; cefr?: WordCefr | null }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    const t = "type" in patch ? patch.type : type;
    const c = "cefr" in patch ? patch.cefr : cefr;
    if (t) p.set("type", t);
    if (c) p.set("cefr", c);
    return `/words${p.size ? `?${p}` : ""}`;
  };
  const chip = (active: boolean) =>
    cn("tap inline-flex items-center gap-2 rounded-full border px-3.5 text-sm whitespace-nowrap", active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-foreground/30");
  const from = filtered.length ? offset + 1 : 0;
  const to = Math.min(offset + PAGE_SIZE, filtered.length);

  return (
    <PageShell wide>
      <PageHeader
        title="Words & phrases"
        subtitle={`${(VOCAB.length + PHRASES.length).toLocaleString("en-US")} words, collocations, phrasal verbs, idioms and client phrases, each with American pronunciation, examples and the common mistake. Learn any of them now.`}
        actions={
          <Link href="/deck" className={cn(buttonVariants({ variant: "outline" }), "tap rounded-xl")}>
            <BookMarked aria-hidden /> My deck
          </Link>
        }
      />

      {wotd && wotd.kind === "vocab" && !activeFilters && (
        <section aria-label="Word of the day" className="mt-6 rounded-3xl border bg-card p-5 sm:p-6">
          <p className="flex items-center gap-2 text-sm font-medium text-flame-ink">
            <Sparkles className="size-4" aria-hidden /> Word of the day · {wotd.cefr}
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <Link href={`/words/${wotd.id}`} className="font-heading text-3xl font-medium underline-offset-4 hover:underline">
              {wotd.phrase}
            </Link>
            <span className="text-muted-foreground">
              {wotd.item.pos} · {wotd.item.ipa}
            </span>
          </div>
          <p className="mt-2 text-lg">{wotd.item.meaning}</p>
          <p className="mt-2 border-l-2 border-vocabulary pl-3 font-serif text-[16px] text-muted-foreground">{wotd.item.examples[0]}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <SpeakButton phrase={wotd.phrase} />
            <LearnButton contentId={wotd.id} initialLearned={learned.has(wotd.id)} />
          </div>
        </section>
      )}

      <nav aria-label="Word lists" className="-mx-4 mt-6 overflow-x-auto px-4 pb-1">
        <ul className="flex gap-2">
          <li>
            <Link href={listHref({ type: null })} className={chip(!type)} aria-current={!type ? "page" : undefined}>
              All <span className="opacity-70">{CATALOG.length.toLocaleString("en-US")}</span>
            </Link>
          </li>
          {WORD_TYPES.map((t) => {
            const p = progress.get(t)!;
            if (!p.total) return null;
            return (
              <li key={t}>
                <Link href={listHref({ type: t })} className={chip(type === t)} aria-current={type === t ? "page" : undefined}>
                  {WORD_TYPE_LABEL[t]}
                  <span className="opacity-70">
                    {p.learned}/{p.total.toLocaleString("en-US")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Level">
        {([null, "B2", "C1", "C2"] as const).map((c) => (
          <Link key={c ?? "all"} href={listHref({ cefr: c })} className={chip(cefr === (c ?? undefined))}>
            {c ?? "All levels"}
          </Link>
        ))}
      </div>

      <form action="/words" className="mt-4 rounded-2xl border bg-card p-4">
        {type && <input type="hidden" name="type" value={type} />}
        {cefr && <input type="hidden" name="cefr" value={cefr} />}
        <div className="grid gap-3">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Search</span>
            <span className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input type="search" name="q" defaultValue={q} maxLength={120} placeholder="Phrase, meaning, example…" className="h-11 rounded-xl pl-10" />
            </span>
          </label>
        </div>
        <details className="mt-3" open={moreFilters}>
          <summary className="tap flex cursor-pointer items-center gap-2 text-sm font-medium">
            <SlidersHorizontal className="size-4" aria-hidden /> More filters
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
        </details>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">Stage and register apply to vocabulary items; client phrases use situation and tone.</p>
          <div className="flex gap-2">
            {activeFilters && (
              <Link href="/words" className={cn(buttonVariants({ variant: "ghost" }), "tap rounded-xl")}>
                Clear
              </Link>
            )}
            <Button type="submit" className="tap rounded-xl">Search</Button>
          </div>
        </div>
      </form>

      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-medium">{filtered.length.toLocaleString("en-US")} results</h2>
        <p className="text-sm text-muted-foreground">Showing {from.toLocaleString("en-US")}–{to.toLocaleString("en-US")}</p>
      </div>

      {entries.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={Search} title="No matching items" body="Try a broader search or clear one of the filters." action={<Link href="/words" className={buttonVariants({ variant: "outline" })}>Clear filters</Link>} />
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {entries.map((entry) => {
            const isVocab = entry.kind === "vocab";
            const description = isVocab ? entry.item.meaning : entry.item.example;
            return (
              <li key={entry.id}>
                <Link
                  href={`/words/${entry.id}`}
                  className="group flex h-full min-h-44 flex-col rounded-2xl border bg-card p-4 outline-none transition-colors hover:border-vocabulary/70 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-heading text-xl leading-snug group-hover:text-vocabulary-ink">{entry.phrase}</p>
                    {learned.has(entry.id) && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-vocabulary/12 px-2 py-1 text-xs text-vocabulary-ink">
                        <Check className="size-3" aria-hidden /> In deck
                      </span>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="rounded-full bg-muted px-2 py-0.5">{WORD_TYPE_LABEL[entry.type].replace(/s$/, "")}</span>
                    {entry.cefr && <span className="rounded-full bg-vocabulary/12 px-2 py-0.5 font-medium text-vocabulary-ink">{entry.cefr}</span>}
                    {isVocab && entry.type === "word" && <span className="rounded-full bg-muted px-2 py-0.5">{entry.item.pos}</span>}
                    {entry.register && <span className="rounded-full bg-muted px-2 py-0.5 capitalize">{entry.register}</span>}
                    {!isVocab && <span className="rounded-full bg-client/12 px-2 py-0.5 text-client-ink capitalize">{entry.item.tone}</span>}
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 self-end text-sm font-medium text-vocabulary-ink">
                    View <ArrowRight className="size-4" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <nav aria-label="Words pages" className="mt-6 flex items-center justify-between gap-3 border-t pt-5">
          {page > 1 ? (
            <Link href={queryParams(page - 1)} className={cn(buttonVariants({ variant: "outline" }), "tap rounded-xl")}>
              <ArrowLeft aria-hidden /> Previous
            </Link>
          ) : <span />}
          <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
          {page < totalPages ? (
            <Link href={queryParams(page + 1)} className={cn(buttonVariants({ variant: "outline" }), "tap rounded-xl")}>
              Next <ArrowRight aria-hidden />
            </Link>
          ) : <span />}
        </nav>
      )}
    </PageShell>
  );
}
