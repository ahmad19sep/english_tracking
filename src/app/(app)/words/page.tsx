import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookMarked, Check, Search } from "lucide-react";
import { PHRASES, VOCAB } from "@/content";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildWordCatalog,
  filterWordCatalog,
  wordCatalogFacets,
  type WordCategory,
  type WordRegister,
} from "@/lib/domain/word-catalog";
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

  const filtered = filterWordCatalog(CATALOG, { query: q, category, stage, tag, register });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const requestedPage = Number.parseInt(single(sp.page), 10);
  const page = Number.isFinite(requestedPage) ? Math.min(Math.max(1, requestedPage), totalPages) : 1;
  const offset = (page - 1) * PAGE_SIZE;
  const entries = filtered.slice(offset, offset + PAGE_SIZE);

  const { supabase, userId } = await requireLearner();
  const { data: learnedRows, error } = entries.length
    ? await supabase
        .from("vocab_cards")
        .select("content_id")
        .eq("user_id", userId)
        .in("content_id", entries.map((entry) => entry.id))
    : { data: [], error: null };
  if (error) throw new Error("Could not check your deck.");
  const learned = new Set((learnedRows ?? []).flatMap((row) => (row.content_id ? [row.content_id] : [])));

  const queryParams = (targetPage: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (stage) params.set("stage", String(stage));
    if (tag) params.set("tag", tag);
    if (register) params.set("register", register);
    if (targetPage > 1) params.set("page", String(targetPage));
    return `/words${params.size ? `?${params}` : ""}`;
  };

  const activeFilters = Boolean(q || category || stage || tag || register);
  const from = filtered.length ? offset + 1 : 0;
  const to = Math.min(offset + PAGE_SIZE, filtered.length);

  return (
    <PageShell wide>
      <PageHeader
        title="Words & phrases"
        subtitle={`Browse ${VOCAB.length.toLocaleString("en-US")} vocabulary items and ${PHRASES.length.toLocaleString("en-US")} client phrases. Learn any item without waiting for it in the course.`}
        actions={
          <Link href="/deck" className={cn(buttonVariants({ variant: "outline" }), "tap rounded-xl")}>
            <BookMarked aria-hidden /> My deck
          </Link>
        }
      />

      <form action="/words" className="mt-6 rounded-2xl border bg-card p-4">
        <div className="grid gap-3 lg:grid-cols-[minmax(15rem,2fr)_repeat(4,minmax(8rem,1fr))]">
          <label className="grid gap-1.5">
            <span className="text-sm font-medium">Search</span>
            <span className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input type="search" name="q" defaultValue={q} maxLength={120} placeholder="Phrase, meaning, example…" className="h-11 rounded-xl pl-10" />
            </span>
          </label>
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
          <p className="text-xs text-muted-foreground">Stage and register apply to vocabulary items; client phrases use situation and tone.</p>
          <div className="flex gap-2">
            {activeFilters && (
              <Link href="/words" className={cn(buttonVariants({ variant: "ghost" }), "tap rounded-xl")}>
                Clear
              </Link>
            )}
            <Button type="submit" className="tap rounded-xl">Apply filters</Button>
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
                    <span className="rounded-full bg-muted px-2 py-0.5 capitalize">{entry.category}</span>
                    {entry.stage && <span className="rounded-full bg-muted px-2 py-0.5">Stage {entry.stage}</span>}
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
