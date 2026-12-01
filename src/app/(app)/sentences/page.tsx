import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { SENTENCES } from "@/content";
import { SENTENCE_FUNCTIONS, type SentenceFunction } from "@/content/schemas";
import { SentenceDrills } from "@/components/library/sentence-drills";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sentence bank" };

const LABEL = (f: string) => f.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase());

export default async function SentencesPage({ searchParams }: PageProps<"/sentences">) {
  await requireLearner();
  const sp = await searchParams;
  const present = SENTENCE_FUNCTIONS.filter((f) => SENTENCES.some((s) => s.function === f));
  const fn = (present as readonly string[]).includes(String(sp.fn)) ? (sp.fn as SentenceFunction) : present[0];
  const practice = sp.practice === "1";
  const list = SENTENCES.filter((s) => s.function === fn).sort((a, b) => a.stage - b.stage || (a.id < b.id ? -1 : 1));

  return (
    <PageShell>
      <PageHeader
        title="Sentence bank"
        subtitle={`${SENTENCES.length} patterns that C1–C2 writers and speakers use, grouped by what you want to do. Each has three short drills.`}
      />
      {SENTENCES.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={MessageSquareText} title="The sentence bank is on its way" body="Patterns are being written. Check back soon." />
        </div>
      ) : (
        <>
          <nav aria-label="Functions" className="-mx-4 mt-6 overflow-x-auto px-4 pb-1">
            <ul className="flex gap-2">
              {present.map((f) => (
                <li key={f}>
                  <Link
                    href={`/sentences?fn=${f}`}
                    scroll={false}
                    aria-current={f === fn ? "page" : undefined}
                    className={cn(
                      "tap inline-flex items-center rounded-full border px-3 text-sm whitespace-nowrap",
                      f === fn ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-foreground/30",
                    )}
                  >
                    {LABEL(f)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-6 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-medium">{LABEL(fn)}</h2>
            <Button asChild variant={practice ? "outline" : "default"} className="tap rounded-xl">
              <Link href={practice ? `/sentences?fn=${fn}` : `/sentences?fn=${fn}&practice=1`}>{practice ? "Show the patterns" : "Practice"}</Link>
            </Button>
          </div>
          {practice ? (
            <div className="mt-4">
              <SentenceDrills patterns={list} />
            </div>
          ) : (
            <ul className="mt-4 grid gap-3">
              {list.map((p) => (
                <li key={p.id} className="rounded-2xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-heading text-lg leading-snug">{p.pattern}</p>
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                      Stage {p.stage} · {p.register}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{p.use}</p>
                  <ul className="mt-3 grid gap-1.5 font-serif text-[15px]">
                    {p.examples.map((e) => (
                      <li key={e} className="border-l-2 border-writing/50 pl-3">
                        {e}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 rounded-xl bg-grammar/10 px-3 py-2 text-sm">{p.note}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageShell>
  );
}
