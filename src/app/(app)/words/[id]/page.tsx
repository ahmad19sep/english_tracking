import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getClientPhrase, getVocab } from "@/content";
import { vocabCefr, vocabKind } from "@/content/schemas";
import { WORD_TYPE_LABEL } from "@/lib/domain/word-catalog";
import { PageHeader, PageShell, Section } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";
import { LearnButton, SpeakButton } from "../word-controls";

export async function generateMetadata({ params }: PageProps<"/words/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = getVocab(id) ?? getClientPhrase(id);
  return { title: item?.phrase ?? "Word not found" };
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

  return (
    <PageShell>
      <Link
        href="/words"
        className="tap mb-5 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Back to words and phrases
      </Link>

      <PageHeader
        eyebrow={vocab ? `${WORD_TYPE_LABEL[vocabKind(vocab)].replace(/s$/, "")} · ${vocabCefr(vocab)} · ${vocab.category}` : `Client phrase · ${clientPhrase!.situation.replaceAll("-", " ")}`}
        title={item.phrase}
        subtitle={vocab ? [vocab.pos, vocab.ipa, vocab.register].join(" · ") : `${clientPhrase!.tone} tone`}
      />

      <div className="mt-5 flex flex-wrap gap-2">
        <SpeakButton phrase={item.phrase} />
        <a href={youglish} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "tap h-11 rounded-xl")}>
          Hear on YouGlish <ExternalLink aria-hidden />
        </a>
        <LearnButton contentId={item.id} initialLearned={Boolean(card)} />
      </div>

      {vocab ? (
        <>
          <Section title="Meaning">
            <p className="rounded-2xl border bg-card p-5 text-lg leading-relaxed">{vocab.meaning}</p>
          </Section>

          {(vocab.family?.length || vocab.synonyms?.length || vocab.opposites?.length) ? (
            <section className="mt-8 grid gap-3 sm:grid-cols-3">
              {vocab.family?.length ? (
                <div className="rounded-2xl border bg-card p-4 sm:col-span-1">
                  <h2 className="text-sm font-medium text-muted-foreground">Word family</h2>
                  <ul className="mt-2 grid gap-1">
                    {vocab.family.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {vocab.synonyms?.length ? (
                <div className="rounded-2xl border bg-card p-4">
                  <h2 className="text-sm font-medium text-muted-foreground">Similar meaning</h2>
                  <p className="mt-2">{vocab.synonyms.join(", ")}</p>
                </div>
              ) : null}
              {vocab.opposites?.length ? (
                <div className="rounded-2xl border bg-card p-4">
                  <h2 className="text-sm font-medium text-muted-foreground">Opposite</h2>
                  <p className="mt-2">{vocab.opposites.join(", ")}</p>
                </div>
              ) : null}
            </section>
          ) : null}

          <Section title="Common combinations" description="Natural words that often appear with this item.">
            <ul className="flex flex-wrap gap-2">
              {vocab.collocations.map((collocation) => (
                <li key={collocation} className="rounded-full bg-vocabulary/12 px-3 py-1.5 text-sm text-vocabulary-ink">
                  {collocation}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Examples">
            <ul className="grid gap-3">
              {vocab.examples.map((example) => (
                <li key={example} className="rounded-2xl border-l-4 border-vocabulary bg-card px-5 py-4 font-serif text-lg leading-relaxed">
                  {example}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Quick practice">
            <div className="rounded-2xl border bg-card p-5">
              <p className="font-serif text-lg leading-relaxed">{vocab.cloze}</p>
              <details className="mt-3">
                <summary className="tap cursor-pointer text-sm font-medium text-vocabulary-ink">Show answer</summary>
                <p className="mt-2 text-sm">
                  <span className="font-medium">Answer:</span> {vocab.clozeAnswer}
                </p>
              </details>
            </div>
          </Section>

          <Section title="Watch out">
            <p className="rounded-2xl bg-grammar/10 px-5 py-4 leading-relaxed">
              <span className="font-medium">Common mistake:</span> {vocab.commonMistake}
            </p>
          </Section>

          <Section title="Topics">
            <ul className="flex flex-wrap gap-2">
              {vocab.tags.map((tag) => (
                <li key={tag} className="rounded-full border bg-card px-3 py-1 text-sm">
                  #{tag}
                </li>
              ))}
            </ul>
          </Section>
        </>
      ) : (
        <>
          <Section title="Use it like this">
            <p className="rounded-2xl border-l-4 border-client bg-card px-5 py-4 font-serif text-lg leading-relaxed">{clientPhrase!.example}</p>
          </Section>
          <Section title="Where it fits">
            <dl className="grid gap-3 rounded-2xl border bg-card p-5 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Situation</dt>
                <dd className="mt-0.5 font-medium capitalize">{clientPhrase!.situation.replaceAll("-", " ")}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Tone</dt>
                <dd className="mt-0.5 font-medium capitalize">{clientPhrase!.tone}</dd>
              </div>
            </dl>
          </Section>
        </>
      )}
    </PageShell>
  );
}
