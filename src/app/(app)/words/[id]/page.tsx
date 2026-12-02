import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, ChevronDown, ExternalLink, MessageSquareQuote } from "lucide-react";
import { PHRASES, getClientPhrase, getVocab } from "@/content/words";
import { vocabCefr, vocabKind } from "@/content/schemas";
import { WORD_TYPE_LABEL } from "@/lib/domain/word-catalog";
import { PageShell, Section } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";
import { situationLabel, tintVar } from "../../library/labels";
import { CATALOG } from "../catalog";
import { LearnButton, LearnProvider, SpeakButton } from "../word-controls";

export async function generateMetadata({ params }: PageProps<"/words/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = getVocab(id) ?? getClientPhrase(id);
  return { title: item?.phrase ?? "Word not found" };
}

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const pill = "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium";

/** Bolds the headword where an example uses it, with its ending ("abandoned", "abandons"). */
function emphasize(text: string, phrase: string) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`\\b${escaped}[a-z]*`, "i").exec(text);
  if (!m) return text;
  return (
    <>
      {text.slice(0, m.index)}
      <strong className="font-semibold">{m[0]}</strong>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

export default async function WordDetailPage({ params }: PageProps<"/words/[id]">) {
  const { id } = await params;
  const vocab = getVocab(id);
  const clientPhrase = getClientPhrase(id);
  if (!vocab && !clientPhrase) notFound();

  const item = vocab ?? clientPhrase!;
  const { supabase, userId } = await requireLearner();
  const { data: card, error } = await supabase
    .from("vocab_cards")
    .select("id")
    .eq("user_id", userId)
    .eq("content_id", item.id)
    .maybeSingle();
  if (error) throw new Error("Could not check this item in your deck.");

  const youglish = `https://youglish.com/pronounce/${encodeURIComponent(item.phrase.toLowerCase())}/english/us`;
  const index = CATALOG.findIndex((entry) => entry.id === item.id);
  const previous = index > 0 ? CATALOG[index - 1] : null;
  const next = index >= 0 && index < CATALOG.length - 1 ? CATALOG[index + 1] : null;
  const letter = item.phrase.replace(/^(a|an|the|to) /i, "").replace(/[^a-z]/gi, "")[0]?.toLowerCase();
  const long = item.phrase.length > 14;
  const siblings = clientPhrase ? PHRASES.filter((p) => p.situation === clientPhrase.situation && p.id !== clientPhrase.id).slice(0, 4) : [];
  const [clozeBefore, clozeAfter] = vocab ? vocab.cloze.split("____") : ["", ""];
  const relatedGroups = [vocab?.family, vocab?.synonyms, vocab?.opposites].filter((group) => group?.length).length;

  return (
    <PageShell>
      <LearnProvider initialLearned={Boolean(card)}>
        <Link href="/words" className={cn("tap -ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground", focusRing)}>
          <ArrowLeft className="size-4" aria-hidden /> Back to words and phrases
        </Link>

        <header style={tintVar(vocab ? "var(--vocabulary)" : "var(--client)")} className="tint relative mt-2 overflow-hidden rounded-3xl! p-5 shadow-raised! sm:p-8">
          <span
            aria-hidden
            data-letter={letter}
            className={cn(
              "pointer-events-none absolute -right-2 -bottom-14 font-heading text-[13rem] leading-none font-medium select-none before:content-[attr(data-letter)] sm:right-5 sm:-bottom-20 sm:text-[18rem]",
              vocab ? "text-vocabulary/10" : "text-client/10",
            )}
          />
          <div className="relative">
            <ul className="flex flex-wrap gap-1.5" aria-label="About this entry">
              {vocab ? (
                <>
                  <li className={cn(pill, "bg-vocabulary/14 text-vocabulary-ink")}>{WORD_TYPE_LABEL[vocabKind(vocab)].replace(/s$/, "")}</li>
                  <li className={cn(pill, "bg-primary text-primary-foreground")}>{vocabCefr(vocab)}</li>
                  <li className={cn(pill, "border bg-card capitalize")}>{vocab.category}</li>
                  {vocab.register !== vocab.category && <li className={cn(pill, "border bg-card capitalize")}>{vocab.register}</li>}
                </>
              ) : (
                <>
                  <li className={cn(pill, "bg-client/14 text-client-ink")}>Client phrase</li>
                  <li className={cn(pill, "border bg-card")}>{situationLabel(clientPhrase!.situation)}</li>
                  <li className={cn(pill, "border bg-card")}>{clientPhrase!.tone[0].toUpperCase() + clientPhrase!.tone.slice(1)} tone</li>
                </>
              )}
            </ul>

            <h1
              className={cn(
                "mt-4 leading-[1.06] font-medium tracking-tight text-balance break-words",
                !vocab ? "text-[1.85rem] sm:text-[2.5rem]" : long ? "text-[2.1rem] sm:text-5xl" : "text-[3rem] sm:text-[4rem]",
              )}
            >
              {item.phrase}
            </h1>

            <div className="mt-3.5 flex items-center gap-3">
              <SpeakButton phrase={item.phrase} compact />
              {vocab ? (
                <p className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-muted-foreground">
                  <span className="font-serif text-[17px] italic">{vocab.pos}</span>
                  <span className="text-[15px]">{vocab.ipa}</span>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Hear it in American English.</p>
              )}
            </div>

            {vocab && <p className="mt-5 max-w-[60ch] text-[1.2rem] leading-relaxed text-pretty sm:text-[1.3rem]">{vocab.meaning}</p>}
            {clientPhrase && (
              <p className="mt-5 max-w-[60ch] border-l-2 border-client pl-4 font-serif text-[1.1rem] leading-relaxed sm:text-[1.2rem]">{clientPhrase.example}</p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <LearnButton contentId={item.id} slot="entry" />
              <a href={youglish} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "tap h-12 rounded-2xl bg-card px-4 text-[15px] shadow-card")}>
                Hear on YouGlish <ExternalLink aria-hidden />
              </a>
            </div>
          </div>
        </header>

        {vocab ? (
          <>
            {vocab.family?.length || vocab.synonyms?.length || vocab.opposites?.length ? (
              <section className={cn("mt-8 grid gap-3", relatedGroups === 3 ? "sm:grid-cols-3" : relatedGroups === 2 && "sm:grid-cols-2")}>
                {vocab.family?.length ? (
                  <div className="surface p-4">
                    <h2 className="eyebrow font-sans">Word family</h2>
                    <ul className="mt-2.5 grid gap-1.5">
                      {vocab.family.map((w) => {
                        const m = /^(.*?)\s*\((.+)\)$/.exec(w);
                        return (
                          <li key={w} className="leading-snug">
                            <span className="font-medium">{m ? m[1] : w}</span>
                            {m && <span className="ml-1.5 font-serif text-sm text-muted-foreground italic">{m[2]}</span>}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
                {vocab.synonyms?.length ? (
                  <div className="surface p-4">
                    <h2 className="eyebrow font-sans">Similar meaning</h2>
                    <ul className="mt-2.5 flex flex-wrap gap-1.5">
                      {vocab.synonyms.map((w) => (
                        <li key={w} className="rounded-full bg-muted px-2.5 py-1 text-sm">
                          {w}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {vocab.opposites?.length ? (
                  <div className="surface p-4">
                    <h2 className="eyebrow font-sans">Opposite</h2>
                    <ul className="mt-2.5 flex flex-wrap gap-1.5">
                      {vocab.opposites.map((w) => (
                        <li key={w} className="rounded-full border border-dashed px-2.5 py-1 text-sm">
                          {w}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            ) : null}

            <Section title="Common combinations" description="Natural words that often appear with this item.">
              <ul className="flex flex-wrap gap-2">
                {vocab.collocations.map((collocation) => (
                  <li key={collocation} className="rounded-full border border-vocabulary/25 bg-vocabulary/10 px-3.5 py-1.5 text-[15px] text-vocabulary-ink">
                    {collocation}
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="Examples">
              <ul className="surface grid gap-5 p-5 sm:p-6">
                {vocab.examples.map((example) => (
                  <li key={example} className="max-w-[68ch] border-l-[3px] border-vocabulary pl-4 font-serif text-[1.1rem] leading-[1.7]">
                    {emphasize(example, vocab.phrase)}
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="Quick practice" description="Say the missing words before you look.">
              <div className="surface p-5 sm:p-6">
                <p className="max-w-[68ch] font-serif text-[1.1rem] leading-[1.9]">
                  {clozeBefore}
                  <span className="mx-1 inline-block w-24 translate-y-0.5 rounded-t-md border-b-2 border-vocabulary bg-vocabulary/10 align-baseline">
                    <span className="sr-only">blank</span>&nbsp;
                  </span>
                  {clozeAfter}
                </p>
                <details className="group mt-3">
                  <summary className={cn("tap inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-medium text-vocabulary-ink [&::-webkit-details-marker]:hidden", focusRing)}>
                    Show answer <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="mt-1 inline-block rounded-xl bg-success/10 px-3.5 py-2 text-[15px]">
                    <span className="font-medium">Answer:</span> {vocab.clozeAnswer}
                  </p>
                </details>
              </div>
            </Section>

            <Section title="Watch out">
              <div className="tint flex items-start gap-3 p-4 sm:p-5" style={tintVar("var(--grammar)")}>
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-grammar-ink" aria-hidden />
                <p className="leading-relaxed">
                  <span className="font-semibold">Common mistake:</span> {vocab.commonMistake}
                </p>
              </div>
            </Section>

            <Section title="Topics" description="See more items on the same topic.">
              <ul className="flex flex-wrap gap-2">
                {vocab.tags.map((tag) => (
                  <li key={tag}>
                    <Link href={`/words?tag=${encodeURIComponent(tag)}`} className={cn("tap inline-flex items-center rounded-full border bg-card px-4 text-sm font-medium hover:border-foreground/30", focusRing)}>
                      #{tag}
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        ) : (
          siblings.length > 0 && (
            <Section
              title="More for this situation"
              action={
                <Link href={`/library?tab=phrases&situation=${clientPhrase!.situation}#shelf`} className={cn("tap -my-2 inline-flex shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-medium hover:bg-muted", focusRing)}>
                  See all <ArrowRight className="size-4" aria-hidden />
                </Link>
              }
            >
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {siblings.map((p) => (
                  <li key={p.id}>
                    <Link href={`/words/${p.id}`} className={cn("surface lift flex h-full items-start gap-3 p-4", focusRing)}>
                      <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-client-ink" aria-hidden />
                      <span className="font-heading text-[1.05rem] leading-snug">{p.phrase}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )
        )}

        {(previous || next) && (
          <nav aria-label="Nearby entries" className="mt-10 grid grid-cols-2 gap-3 border-t pt-5">
            {previous ? (
              <Link href={`/words/${previous.id}`} className={cn("surface lift flex min-w-0 flex-col p-3.5", focusRing)}>
                <span className="eyebrow flex items-center gap-1">
                  <ArrowLeft className="size-3" aria-hidden /> Previous
                </span>
                <span className="mt-1 truncate font-heading text-[1.05rem]">{previous.phrase}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/words/${next.id}`} className={cn("surface lift flex min-w-0 flex-col items-end p-3.5 text-right", focusRing)}>
                <span className="eyebrow flex items-center gap-1">
                  Next <ArrowRight className="size-3" aria-hidden />
                </span>
                <span className="mt-1 max-w-full truncate font-heading text-[1.05rem]">{next.phrase}</span>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}

        <LearnButton contentId={item.id} slot="floating" />
      </LearnProvider>
    </PageShell>
  );
}
