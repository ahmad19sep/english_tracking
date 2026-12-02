import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BookOpenText,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  GraduationCap,
  Headphones,
  Info,
  type LucideIcon,
  MessageSquareText,
  MessagesSquare,
  Newspaper,
  Podcast,
  ShieldCheck,
  Smile,
  SpellCheck,
  Target,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { ACCENT, GRAMMAR, LISTENING, MODELS, PHRASES, READING, SCENARIOS, SENTENCES, SOURCES, VOCAB, getWriting } from "@/content";
import { CLIENT_SITUATIONS } from "@/content/schemas";
import { PROMPT_INFO, PROMPT_KINDS, PROMPT_TEMPLATES } from "../../../../content/prompts";
import { CopyButton } from "@/components/copy-button";
import { PageHeader, PageShell } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { WORD_TYPE_LABEL } from "@/lib/domain/word-catalog";
import { requireLearner } from "@/lib/server/auth";
import { cn } from "@/lib/utils";
import { FACETS } from "../words/catalog";
import { situationLabel, tintVar, WRITING_TYPE_LABEL } from "./labels";
import { ScrollRow } from "./scroll-row";

export const metadata: Metadata = { title: "Library" };

const TABS = [
  { key: "words", label: "Words & phrases" },
  { key: "phrases", label: "Client phrases" },
  { key: "scenarios", label: "Scenarios" },
  { key: "grammar", label: "Grammar" },
  { key: "accent", label: "Accent guide" },
  { key: "sources", label: "Sources" },
  { key: "models", label: "Model answers" },
  { key: "prompts", label: "Prompts" },
] as const;

const HUB: Array<{ href: string; label: string; count: number; unit: string; blurb: string; icon: LucideIcon; tint: string; ink: string }> = [
  { href: "/words", label: "Words & phrases", count: VOCAB.length + PHRASES.length, unit: "items", blurb: "Search it, hear it, learn it.", icon: BookOpenText, tint: "var(--vocabulary)", ink: "text-vocabulary-ink" },
  { href: "/read", label: "Reading", count: READING.length, unit: "articles", blurb: "Articles with a glossary and questions.", icon: BookOpen, tint: "var(--reading)", ink: "text-reading-ink" },
  { href: "/listen", label: "Listening", count: LISTENING.length, unit: "recordings", blurb: "Dialogues and talks in American English.", icon: Headphones, tint: "var(--listening)", ink: "text-listening-ink" },
  { href: "/sentences", label: "Sentence bank", count: SENTENCES.length, unit: "patterns", blurb: "Ready sentences for what you mean.", icon: MessageSquareText, tint: "var(--writing)", ink: "text-writing-ink" },
  { href: "/library?tab=models#shelf", label: "Model answers", count: MODELS.length, unit: "answers", blurb: "C2 answers to real tasks, with notes.", icon: FileText, tint: "var(--client)", ink: "text-client-ink" },
  { href: "/library?tab=grammar#shelf", label: "Grammar", count: GRAMMAR.length, unit: "units", blurb: "One rule, ten questions per unit.", icon: SpellCheck, tint: "var(--grammar)", ink: "text-grammar-ink" },
];

const TONE: Record<string, { cls: string; icon: LucideIcon | null }> = {
  neutral: { cls: "bg-muted text-muted-foreground", icon: null },
  warm: { cls: "bg-client/12 text-client-ink", icon: Smile },
  firm: { cls: "bg-foreground/10 text-foreground", icon: ShieldCheck },
};

const DIFFICULTY = ["easy", "medium", "hard", "expert"] as const;

const SOURCE_ICON: Record<string, LucideIcon> = { podcast: Podcast, video: Video, article: FileText, news: Newspaper, ielts: GraduationCap };
const SOURCE_SKILL: Record<string, { tint: string; ink: string; label: string }> = {
  listening: { tint: "var(--listening)", ink: "text-listening-ink", label: "Listening" },
  reading: { tint: "var(--reading)", ink: "text-reading-ink", label: "Reading" },
  both: { tint: "var(--primary)", ink: "text-foreground", label: "Listening and reading" },
};
const SOURCE_ACCENT: Record<string, string | null> = { american: "American", british: "British", mixed: "Mixed accents", none: null };

const focusRing = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const metaChip = "inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground";

function chip(active: boolean) {
  return cn(
    "tap inline-flex shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
    focusRing,
    active ? "border-primary bg-primary text-primary-foreground shadow-card" : "bg-card hover:border-foreground/30",
  );
}

function TabHead({ title, note, count }: { title: string; note?: React.ReactNode; count?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
      <div className="min-w-0">
        <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">{title}</h2>
        {note && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground">{note}</p>}
      </div>
      {count && <p className="eyebrow shrink-0">{count}</p>}
    </div>
  );
}

function ToneChip({ tone }: { tone: string }) {
  const t = TONE[tone] ?? TONE.neutral;
  const Icon = t.icon;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", t.cls)}>
      {Icon ? <Icon className="size-3" aria-hidden /> : <span className="size-1.5 rounded-full bg-current opacity-60" aria-hidden />}
      {tone}
    </span>
  );
}

export default async function LibraryPage({ searchParams }: PageProps<"/library">) {
  await requireLearner();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "words";
  const situation = typeof sp.situation === "string" && (CLIENT_SITUATIONS as readonly string[]).includes(sp.situation) ? sp.situation : CLIENT_SITUATIONS[0];
  const phrases = tab === "phrases" ? PHRASES.filter((p) => p.situation === situation) : [];

  return (
    <PageShell wide>
      <PageHeader eyebrow="Your reference shelf" title="Library" subtitle="Everything the app teaches, in one place. Use it any time." />

      <ul className="stagger mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        {HUB.map(({ href, label, count, unit, blurb, icon: Icon, tint, ink }) => (
          <li key={href}>
            <Link href={href} style={tintVar(tint)} className={cn("tint lift group flex h-full flex-col p-3.5 sm:p-5", focusRing)}>
              <span className="flex items-start justify-between gap-2">
                <span className="tint-icon size-11 shrink-0 sm:size-12">
                  <Icon className={cn("size-[22px]", ink)} aria-hidden />
                </span>
                <span className="text-right">
                  <span className="numeral block text-[1.6rem] leading-none font-medium sm:text-[2rem]">{count.toLocaleString("en-US")}</span>
                  <span className="mt-1 block text-[11px] leading-none font-medium tracking-wide text-muted-foreground uppercase">{unit}</span>
                </span>
              </span>
              <span className="mt-3.5 flex items-center gap-1 font-heading text-[1.1rem] leading-tight font-medium sm:mt-5 sm:text-xl">
                {label}
                <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
              </span>
              <span className="mt-1 text-[13px] leading-snug text-muted-foreground sm:text-sm">{blurb}</span>
            </Link>
          </li>
        ))}
      </ul>

      <nav id="shelf" aria-label="Library sections" className="mt-8 scroll-mt-3">
        <ScrollRow activeKey={tab}>
          <ul className="flex gap-2 md:flex-wrap">
            {TABS.map((t) => (
              <li key={t.key}>
                <Link href={`/library?tab=${t.key}`} scroll={false} aria-current={tab === t.key ? "page" : undefined} className={chip(tab === t.key)}>
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </ScrollRow>
      </nav>

      <div key={tab} className="rise mt-5">
        {tab === "words" && (
          <section className="surface-raised grid overflow-hidden md:grid-cols-[1.15fr_1fr]">
            <div className="p-5 sm:p-8">
              <span className="tint-icon size-12" style={tintVar("var(--vocabulary)")}>
                <BookOpenText className="size-6 text-vocabulary-ink" aria-hidden />
              </span>
              <h2 className="mt-4 text-[1.75rem] leading-tight font-medium tracking-tight sm:text-3xl">Find the language you need</h2>
              <p className="mt-2.5 max-w-xl leading-relaxed text-pretty text-muted-foreground">
                Search all {VOCAB.length.toLocaleString("en-US")} vocabulary items and {PHRASES.length.toLocaleString("en-US")} client phrases by category, stage, topic, or register. Open any item for examples, pronunciation, and one-tap learning.
              </p>
              <Link href="/words" className={cn(buttonVariants({ size: "lg" }), "tap mt-6 h-12 w-full rounded-2xl px-5 text-[15px] sm:w-auto")}>
                Browse words & phrases <ArrowRight aria-hidden />
              </Link>
            </div>
            <div className="border-t bg-muted/40 p-2.5 sm:p-4 md:border-t-0 md:border-l">
              <p className="eyebrow px-3 pt-2 pb-1.5">Go straight to a list</p>
              <ul>
                {FACETS.types.map((f) => (
                  <li key={f.value}>
                    <Link href={`/words?type=${f.value}`} className={cn("tap flex items-center gap-3 rounded-xl px-3 text-[15px] font-medium hover:bg-card", focusRing)}>
                      <span className="flex-1">{WORD_TYPE_LABEL[f.value]}</span>
                      <span className="numeral text-muted-foreground">{f.count.toLocaleString("en-US")}</span>
                      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {tab === "phrases" && (
          <section>
            <p className="eyebrow">Situation</p>
            <ScrollRow activeKey={situation} className="mt-1">
              <div className="flex gap-2 md:flex-wrap">
                {CLIENT_SITUATIONS.map((s) => (
                  <Link key={s} href={`/library?tab=phrases&situation=${s}`} scroll={false} aria-current={situation === s ? "true" : undefined} className={chip(situation === s)}>
                    {situationLabel(s)}
                  </Link>
                ))}
              </div>
            </ScrollRow>
            <div className="mt-6">
              <TabHead title={situationLabel(situation)} note="Tap a phrase to hear it and add it to your deck." count={`${phrases.length} phrases`} />
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {phrases.map((p) => (
                <li key={p.id}>
                  <Link href={`/words/${p.id}`} className={cn("surface lift group flex h-full flex-col p-4", focusRing)}>
                    <span className="font-heading text-[1.15rem] leading-snug font-medium">&ldquo;{p.phrase}&rdquo;</span>
                    <span className="mt-2 flex-1 border-l-2 border-client/50 pl-3 text-sm leading-relaxed text-muted-foreground">{p.example}</span>
                    <span className="mt-3 flex items-center justify-between gap-2">
                      <ToneChip tone={p.tone} />
                      <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "scenarios" && (
          <section>
            <TabHead title="Client scenarios" note="The situations behind your client role-plays. Read the goal, then say your first lines out loud." count={`${SCENARIOS.length} scenarios`} />
            <ul className="grid gap-3 lg:grid-cols-2">
              {SCENARIOS.map((s) => {
                const level = DIFFICULTY.indexOf(s.difficulty) + 1;
                return (
                  <li key={s.id} className="surface flex flex-col p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                      <p className="text-xs font-semibold tracking-wide text-client-ink uppercase">
                        Stage {s.stage} · {situationLabel(s.situation)}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium capitalize">
                        <span className="flex items-end gap-0.5" aria-hidden>
                          {DIFFICULTY.map((d, i) => (
                            <span key={d} style={{ height: 6 + i * 3 }} className={cn("w-1.5 rounded-sm", i < level ? "bg-client" : "bg-foreground/15")} />
                          ))}
                        </span>
                        {s.difficulty}
                      </p>
                    </div>
                    <h3 className="mt-2 text-[1.2rem] leading-snug font-medium">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.context}</p>
                    <p className="mt-2 flex flex-1 items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                      <UserRound className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <span>{s.clientPersonality}</span>
                    </p>
                    <p className="mt-3 flex items-start gap-2.5 rounded-xl bg-client/10 p-3 text-sm leading-relaxed">
                      <Target className="mt-0.5 size-4 shrink-0 text-client-ink" aria-hidden />
                      <span>
                        <span className="font-semibold">Goal:</span> {s.goal}
                      </span>
                    </p>
                    <details className="group mt-2">
                      <summary className={cn("tap flex cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-medium [&::-webkit-details-marker]:hidden", focusRing)}>
                        Useful phrases
                        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      <ul className="grid gap-1.5 pb-1">
                        {s.usefulPhrases.map((u) => (
                          <li key={u} className="border-l-2 border-client/50 pl-3 font-serif text-[15px] leading-relaxed">
                            {u}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {tab === "grammar" && (
          <section>
            <TabHead title="Grammar units" note="Each unit has one rule in simple English, three examples and ten questions. Pick the one that matches your mistakes." count={`${GRAMMAR.length} units`} />
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {GRAMMAR.map((u) => (
                <li key={u.id}>
                  <Link href={`/library/grammar/${u.id}`} style={tintVar("var(--grammar)")} className={cn("surface lift group flex h-full items-start gap-3.5 p-4", focusRing)}>
                    <span className="tint-icon numeral size-11 shrink-0 text-lg font-medium text-grammar-ink">{u.order}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug font-medium">{u.title}</span>
                      <span className="mt-1 line-clamp-2 block text-sm leading-snug text-muted-foreground">
                        <X className="mr-1 inline size-3.5 -translate-y-px text-destructive" aria-hidden />
                        <span className="line-through decoration-destructive/60">{u.typicalError.wrong}</span>
                      </span>
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        {u.categories.map((c) => (
                          <span key={c} className={metaChip}>
                            {c.replaceAll("_", " ")}
                          </span>
                        ))}
                        <span className={metaChip}>{u.items.length} questions</span>
                      </span>
                    </span>
                    <ChevronRight className="mt-3 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "accent" && (
          <section>
            <TabHead title="Accent guide" count={`${ACCENT.length} units`} />
            <p className="tint mb-4 flex items-start gap-3 p-4 text-sm leading-relaxed" style={tintVar("var(--accent-track)")}>
              <Info className="mt-0.5 size-5 shrink-0 text-accent-track-ink" aria-hidden />
              <span>IELTS does not mark accent. It marks speech that is easy to understand, with good stress, rhythm and intonation. Use these units for clarity first, American sound second.</span>
            </p>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {ACCENT.map((u) => (
                <li key={u.id}>
                  <Link href={`/library/accent/${u.id}`} style={tintVar("var(--accent-track)")} className={cn("surface lift group flex h-full items-start gap-3.5 p-4", focusRing)}>
                    <span className="tint-icon numeral size-11 shrink-0 text-lg font-medium text-accent-track-ink">{u.order}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug font-medium">{u.title}</span>
                      <span className="mt-1 block text-sm leading-snug text-muted-foreground">{u.focus}</span>
                      <span className="mt-2 block text-xs font-medium text-muted-foreground">
                        {u.words.length} words · {u.minimalPairs.length} pairs · {u.sentences.length} sentences
                      </span>
                    </span>
                    <ChevronRight className="mt-3 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "sources" && (
          <section>
            <TabHead title="Sources" note="Real English outside the app. Pick one for your listening or reading task and log what you noticed." count={`${SOURCES.length} sources`} />
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {SOURCES.map((s) => {
                const Icon = SOURCE_ICON[s.kind] ?? FileText;
                const skill = SOURCE_SKILL[s.skill] ?? SOURCE_SKILL.both;
                const accent = SOURCE_ACCENT[s.accent];
                return (
                  <li key={s.id} className="surface flex flex-col p-4" style={tintVar(skill.tint)}>
                    <div className="flex items-start gap-3">
                      <span className="tint-icon size-11 shrink-0">
                        <Icon className={cn("size-5", skill.ink)} aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="leading-snug font-medium">{s.name}</p>
                        <p className={cn("mt-0.5 text-xs font-semibold tracking-wide uppercase", skill.ink)}>{skill.label}</p>
                      </div>
                    </div>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{s.why}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <p className="flex flex-wrap gap-1.5">
                        <span className={cn(metaChip, "capitalize")}>{s.kind === "ielts" ? "IELTS" : s.kind}</span>
                        <span className={metaChip}>{s.level}</span>
                        {accent && <span className={metaChip}>{accent}</span>}
                      </p>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn("tap -my-1.5 -mr-2 inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium hover:bg-muted", focusRing)}
                      >
                        Open <span className="sr-only">{s.name} in a new tab</span>
                        <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {tab === "models" && (
          <section>
            <TabHead title="Model answers" note="Original C2 answers to real tasks from your plan, with notes on why they work. Read one after you write your own." count={MODELS.length ? `${MODELS.length} answers` : undefined} />
            {MODELS.length === 0 ? (
              <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">Model answers are on their way.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {[...MODELS].sort((a, b) => a.stage - b.stage || a.writingType.localeCompare(b.writingType)).map((m) => (
                  <li key={m.id}>
                    <Link href={`/library/models/${m.id}`} style={tintVar("var(--client)")} className={cn("surface lift group flex h-full items-start gap-3.5 p-4", focusRing)}>
                      <span className="tint-icon size-11 shrink-0">
                        <FileText className="size-5 text-client-ink" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold tracking-wide text-client-ink uppercase">{WRITING_TYPE_LABEL[m.writingType] ?? m.writingType.replaceAll("_", " ")}</span>
                        <span className="mt-1 block leading-snug font-medium">{getWriting(m.promptId)?.title ?? m.id}</span>
                        <span className="mt-2 flex flex-wrap gap-1.5">
                          <span className={metaChip}>Stage {m.stage}</span>
                          <span className={metaChip}>{m.wordCount} words</span>
                        </span>
                      </span>
                      <ChevronRight className="mt-3 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === "prompts" && (
          <section>
            <TabHead
              title="Prompts"
              note={
                <>
                  The exact prompts the app uses. Copy one for free use: replace each {"{{variable}}"} with your own text. Keep the RESULT block at the end if you want to paste the reply back.
                </>
              }
              count={`${PROMPT_KINDS.length} prompts`}
            />
            <ul className="grid items-start gap-3 lg:grid-cols-2">
              {PROMPT_KINDS.map((k) => (
                <li key={k} className="surface min-w-0 p-4">
                  <div className="flex items-start gap-3">
                    <span className="tint-icon size-11 shrink-0" style={tintVar("var(--primary)")}>
                      <MessagesSquare className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="leading-snug font-medium">{PROMPT_INFO[k].title}</p>
                      <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{PROMPT_INFO[k].use}</p>
                    </div>
                    <CopyButton text={PROMPT_TEMPLATES[k]} />
                  </div>
                  <details className="group mt-2">
                    <summary className={cn("tap flex cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden", focusRing)}>
                      Show template
                      <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
                    </summary>
                    <pre tabIndex={0} className={cn("mt-1 max-h-80 overflow-auto rounded-xl bg-muted/60 p-3.5 font-mono text-xs leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap", focusRing)}>{PROMPT_TEMPLATES[k]}</pre>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageShell>
  );
}
