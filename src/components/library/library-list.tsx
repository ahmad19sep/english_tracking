import Link from "next/link";
import { ArrowRight, BookOpen, Check, Clock, Headphones, type LucideIcon, Play, Sparkles, Users } from "lucide-react";
import { STAGES, type StageNum } from "@/lib/domain/stages";
import { cn } from "@/lib/utils";
import { ChipRow } from "./chip-row";
import { topicIcon, topicLabel } from "./topic";

export type LibraryListItem = {
  id: string;
  stage: StageNum;
  title: string;
  subtitle: string;
  topic: string;
  minutes: number;
  done: { quiz: string | null } | null;
  /** Listening only: "Dialogue" or "Talk", and how many people speak. */
  kind?: string;
  speakers?: number;
};

type TrackKey = "reading" | "listening";

const TRACK: Record<TrackKey, { cssVar: string; ink: string; soft: string; icon: LucideIcon; featureLabel: string; cta: string; allDone: string }> = {
  reading: {
    cssVar: "var(--reading)",
    ink: "text-reading-ink",
    soft: "bg-reading/12",
    icon: BookOpen,
    featureLabel: "Next article for you",
    cta: "Start reading",
    allDone: "You have read every article here. Read one again to keep the phrases fresh.",
  },
  listening: {
    cssVar: "var(--listening)",
    ink: "text-listening-ink",
    soft: "bg-listening/12",
    icon: Headphones,
    featureLabel: "Next listening for you",
    cta: "Start listening",
    allDone: "You have heard everything here. Listen to one again at a faster speed.",
  },
};

const LABEL = "text-[0.72rem] leading-4 font-semibold tracking-[0.12em] uppercase";
/** Other stages show a short preview; the learner opens the full list with one tap. */
const PREVIEW = 3;

/** A feature card for the next unread item, filters, then cards grouped by stage (the learner's stage first). */
export function LibraryList({
  items,
  basePath,
  track,
  currentStage,
  stageFilter,
  topicFilter,
  topics,
}: {
  items: LibraryListItem[];
  basePath: string;
  track: TrackKey;
  currentStage: StageNum;
  stageFilter: StageNum | null;
  topicFilter: string | null;
  topics: string[];
}) {
  const T = TRACK[track];
  const tint = { "--tint": T.cssVar } as React.CSSProperties;
  const sameTopic = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const stages = ([1, 2, 3, 4] as StageNum[]).filter((s) => !stageFilter || s === stageFilter);
  const ordered = [currentStage, ...stages.filter((s) => s !== currentStage)].filter((s) => stages.includes(s));
  const inView = (s: StageNum) => items.filter((i) => i.stage === s && (!topicFilter || sameTopic(i.topic, topicFilter)));
  const groups = ordered.map((s) => ({ stage: s, list: inView(s) })).filter((g) => g.list.length > 0);
  // The feature card: the first unread piece at the learner's stage, then the next stages in view.
  const next = groups.flatMap((g) => g.list).find((i) => !i.done) ?? null;
  const filtered = !!stageFilter || !!topicFilter;

  const chip = (active: boolean) =>
    cn(
      "tap inline-flex items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
      active ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground shadow-card hover:border-foreground/30 hover:text-foreground",
    );
  const href = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const stage = "stage" in patch ? patch.stage : stageFilter ? String(stageFilter) : null;
    const topic = "topic" in patch ? patch.topic : topicFilter;
    if (stage) p.set("stage", stage);
    if (topic) p.set("topic", topic);
    return `${basePath}${p.size ? `?${p}` : ""}`;
  };

  return (
    <div>
      {next ? (
        <Link
          href={`${basePath}/${next.id}`}
          style={tint}
          className="tint lift group relative mt-6 block overflow-hidden rounded-3xl p-5 shadow-raised outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-7"
        >
          {track === "reading" ? <ReadingArt /> : <ListeningArt />}
          <span className="relative block sm:max-w-[62%]">
            <span className={cn(LABEL, T.ink, "flex items-center gap-1.5")}>
              <Sparkles className="size-3.5" aria-hidden />
              {T.featureLabel}
            </span>
            <span className="mt-3 block font-heading text-[1.7rem] leading-[1.12] font-medium tracking-tight text-balance sm:text-[2.25rem]">{next.title}</span>
            <span className={cn("mt-2.5 line-clamp-3 text-[15px] leading-relaxed text-pretty text-muted-foreground", track === "reading" && "font-serif text-base italic")}>
              {next.subtitle}
            </span>
            <span className="mt-4 flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className={cn("rounded-full px-2.5 py-1", T.soft, T.ink)}>
                Stage {next.stage} · {STAGES[next.stage].name}
              </span>
              {next.kind && (
                <span className="inline-flex items-center gap-1 rounded-full bg-foreground/6 px-2.5 py-1 text-muted-foreground">
                  {next.kind}
                  {next.speakers && next.speakers > 1 ? ` · ${next.speakers} speakers` : ""}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-foreground/6 px-2.5 py-1 text-muted-foreground tabular-nums">
                <Clock className="size-3" aria-hidden />
                {next.minutes} min
              </span>
              <span className="rounded-full bg-foreground/6 px-2.5 py-1 text-muted-foreground">{topicLabel(next.topic)}</span>
            </span>
            <span className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-[15px] font-medium text-primary-foreground shadow-card transition-transform group-hover:translate-x-0.5 sm:inline-flex sm:w-auto">
              {track === "listening" && <Play className="size-4 fill-current" aria-hidden />}
              {T.cta}
              {track === "reading" && <ArrowRight className="size-4" aria-hidden />}
            </span>
          </span>
        </Link>
      ) : (
        groups.length > 0 && (
          <div style={tint} className="tint mt-6 flex items-center gap-3.5 rounded-3xl p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success text-card">
              <Check className="size-5" strokeWidth={3} aria-hidden />
            </span>
            <p className="text-[15px] leading-relaxed">{T.allDone}</p>
          </div>
        )
      )}

      <div className="mt-6 grid gap-2">
        <ChipRow label="Stage" activeKey={stageFilter ? String(stageFilter) : null}>
          <>
            <Link href={href({ stage: null })} scroll={false} aria-current={!stageFilter ? "true" : undefined} className={chip(!stageFilter)}>
              All stages
            </Link>
            {([1, 2, 3, 4] as StageNum[]).map((s) => (
              <Link key={s} href={href({ stage: String(s) })} scroll={false} aria-current={stageFilter === s ? "true" : undefined} className={chip(stageFilter === s)}>
                Stage {s}
                {s === currentStage ? " · yours" : ""}
              </Link>
            ))}
          </>
        </ChipRow>
        {topics.length > 1 && (
          <ChipRow label="Topic" activeKey={topicFilter}>
            {topics.map((t) => {
              const active = !!topicFilter && sameTopic(topicFilter, t);
              return (
                <Link key={t} href={href({ topic: active ? null : t })} scroll={false} aria-current={active ? "true" : undefined} className={chip(active)}>
                  {topicLabel(t)}
                </Link>
              );
            })}
          </ChipRow>
        )}
      </div>

      {groups.length === 0 && (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed bg-card/60 px-6 py-12 text-center">
          <span className="tint-icon size-14" style={tint}>
            <T.icon className={cn("size-6", T.ink)} aria-hidden />
          </span>
          <p className="mt-4 font-medium">Nothing matches these filters.</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">Try another stage or topic.</p>
          {filtered && (
            <Link href={basePath} className="tap mt-4 inline-flex items-center rounded-xl border bg-card px-4 text-sm font-medium shadow-card outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50">
              Clear filters
            </Link>
          )}
        </div>
      )}

      {groups.map(({ stage: s, list }) => {
        const doneCount = list.filter((i) => i.done).length;
        // The learner's own stage and any filtered view show everything.
        const preview = !filtered && s !== currentStage && list.length > PREVIEW;
        const shown = preview ? list.slice(0, PREVIEW) : list;
        return (
          <section key={s} className="mt-9">
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="eyebrow flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>
                    {STAGES[s].from} to {STAGES[s].to}
                  </span>
                  {s === currentStage && <span className="rounded-full bg-flame/15 px-2 py-0.5 text-[0.65rem] tracking-[0.1em] text-flame-ink">Your stage</span>}
                </p>
                <h2 className="mt-1 text-[1.45rem] leading-tight font-medium tracking-tight">
                  Stage {s} · {STAGES[s].name}
                </h2>
              </div>
              <div className="w-28 shrink-0 text-right sm:w-36">
                <span className="text-sm text-muted-foreground tabular-nums">
                  {doneCount} of {list.length} done
                </span>
                <div className="meter mt-1.5 h-1.5" aria-hidden>
                  <div style={{ width: `${(doneCount / list.length) * 100}%` }} />
                </div>
              </div>
            </div>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((i) => {
                const Icon = topicIcon(i.topic, T.icon);
                return (
                  <li key={i.id}>
                    <Link
                      href={`${basePath}/${i.id}`}
                      style={tint}
                      className="surface lift flex h-full gap-3.5 p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <span className={cn("tint-icon size-12 shrink-0", i.done && "opacity-60")}>
                        <Icon className={cn("size-[22px]", T.ink)} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading text-[1.1rem] leading-snug font-medium text-pretty">{i.title}</span>
                        <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{i.subtitle}</span>
                        <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          {i.kind && <span className={cn("rounded-full px-2 py-0.5 font-medium", T.soft, T.ink)}>{i.kind}</span>}
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="size-3" aria-hidden />
                            {i.minutes} min
                          </span>
                          {i.speakers != null && i.speakers > 1 && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Users className="size-3" aria-hidden />
                              {i.speakers} speakers
                            </span>
                          )}
                          <span>{topicLabel(i.topic)}</span>
                        </span>
                      </span>
                      {i.done && (
                        <span className="flex shrink-0 flex-col items-center gap-1">
                          <span role="img" aria-label="Done" className="grid size-7 place-items-center rounded-full bg-success text-card">
                            <Check className="size-4" strokeWidth={3} aria-hidden />
                          </span>
                          {i.done.quiz && <span className="numeral text-xs font-medium text-success">{i.done.quiz}</span>}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {preview && (
              <Link
                href={href({ stage: String(s) })}
                className="tap mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed bg-card/50 px-4 text-sm font-medium text-muted-foreground outline-none transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                See all {list.length} in Stage {s}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** A small stack of printed pages. Decoration only. */
function ReadingArt() {
  const lines = ["w-full", "w-11/12", "w-full", "w-4/5", "w-full", "w-10/12", "w-full", "w-2/3"];
  return (
    <>
      <BookOpen className="pointer-events-none absolute -top-4 -right-5 size-32 text-reading/10 sm:hidden" strokeWidth={1.25} aria-hidden />
      <span className="pointer-events-none absolute top-1/2 right-8 hidden h-60 w-48 -translate-y-[42%] sm:block lg:right-14" aria-hidden>
        <span className="absolute inset-0 -rotate-[9deg] rounded-2xl border bg-card/70 shadow-card" />
        <span className="absolute inset-0 block rotate-[5deg] rounded-2xl border bg-card p-5 shadow-raised">
          <span className="block h-1.5 w-12 rounded-full bg-reading/60" />
          <span className="mt-3 block h-2.5 w-32 rounded-full bg-foreground/75" />
          <span className="mt-1.5 block h-2.5 w-24 rounded-full bg-foreground/75" />
          <span className="mt-4 grid gap-[7px]">
            {lines.map((w, i) => (
              <span key={i} className={cn("relative block h-1.5 rounded-full bg-foreground/12", w)}>
                {i === 2 && <span className="absolute inset-y-0 left-1/4 w-2/5 rounded-full bg-vocabulary/70" />}
                {i === 5 && <span className="absolute inset-y-0 left-[10%] w-1/3 rounded-full bg-vocabulary/70" />}
              </span>
            ))}
          </span>
          <span className="absolute -top-1.5 right-6 block h-9 w-4 rounded-b-sm bg-flame" />
        </span>
      </span>
    </>
  );
}

/** A small player with a waveform. Decoration only. */
function ListeningArt() {
  const bars = [30, 55, 80, 45, 95, 60, 35, 75, 100, 50, 70, 40, 85, 55, 30, 65, 90, 45, 60, 35, 75, 50];
  return (
    <>
      <Headphones className="pointer-events-none absolute -top-4 -right-5 size-32 text-listening/12 sm:hidden" strokeWidth={1.25} aria-hidden />
      <span className="pointer-events-none absolute top-1/2 right-8 hidden w-64 -translate-y-1/2 rotate-[3deg] sm:block lg:right-12" aria-hidden>
        <span className="hero block rounded-3xl p-5">
          <span className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-listening text-on-color">
              <Play className="size-5 fill-current" />
            </span>
            <span className="grid flex-1 gap-1.5">
              <span className="block h-2 w-24 rounded-full bg-hero-foreground/80" />
              <span className="block h-1.5 w-16 rounded-full bg-hero-foreground/30" />
            </span>
          </span>
          <span className="mt-5 flex h-14 items-center gap-[3px]">
            {bars.map((h, i) => (
              <span key={i} style={{ height: `${h}%` }} className={cn("block flex-1 rounded-full", i < 9 ? "bg-listening" : "bg-hero-foreground/25")} />
            ))}
          </span>
        </span>
      </span>
    </>
  );
}
