import Link from "next/link";
import { Check } from "lucide-react";
import { STAGES, type StageNum } from "@/lib/domain/stages";
import { cn } from "@/lib/utils";

export type LibraryListItem = {
  id: string;
  stage: StageNum;
  title: string;
  subtitle: string;
  topic: string;
  minutes: number;
  done: { quiz: string | null } | null;
};

/** Grouped by stage, the learner's stage first; finished items show a check and the quiz score. */
export function LibraryList({
  items,
  basePath,
  currentStage,
  stageFilter,
  topicFilter,
  topics,
}: {
  items: LibraryListItem[];
  basePath: string;
  currentStage: StageNum;
  stageFilter: StageNum | null;
  topicFilter: string | null;
  topics: string[];
}) {
  const stages = ([1, 2, 3, 4] as StageNum[]).filter((s) => !stageFilter || s === stageFilter);
  const ordered = [currentStage, ...stages.filter((s) => s !== currentStage)].filter((s) => stages.includes(s));
  const chip = (active: boolean) =>
    cn("tap inline-flex items-center rounded-full border px-3 text-sm whitespace-nowrap", active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-foreground/30");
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
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Stage">
        <Link href={href({ stage: null })} className={chip(!stageFilter)}>
          All stages
        </Link>
        {([1, 2, 3, 4] as StageNum[]).map((s) => (
          <Link key={s} href={href({ stage: String(s) })} className={chip(stageFilter === s)}>
            Stage {s}
            {s === currentStage ? " · yours" : ""}
          </Link>
        ))}
      </div>
      {topics.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Topic">
          {topics.map((t) => (
            <Link key={t} href={href({ topic: topicFilter === t ? null : t })} className={chip(topicFilter === t)}>
              {t.replaceAll("-", " ")}
            </Link>
          ))}
        </div>
      )}
      {ordered.map((s) => {
        const list = items.filter((i) => i.stage === s && (!topicFilter || i.topic === topicFilter));
        if (!list.length) return null;
        return (
          <section key={s} className="mt-8">
            <h2 className="text-xl font-medium">
              Stage {s} · {STAGES[s].name}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {list.filter((i) => i.done).length} of {list.length} done
              </span>
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {list.map((i) => (
                <li key={i.id}>
                  <Link href={`${basePath}/${i.id}`} className="flex h-full gap-3 rounded-2xl border bg-card p-4 outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{i.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{i.subtitle}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {i.minutes} min · {i.topic.replaceAll("-", " ")}
                      </span>
                    </span>
                    {i.done && (
                      <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-success">
                        <Check className="size-5" aria-label="Done" />
                        {i.done.quiz}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
