import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Check, ChevronLeft, ChevronRight, CircleDashed, NotebookText, Star } from "lucide-react";
import { EmptyState, PageHeader, PageShell } from "@/components/page-header";
import { CheckHistory } from "@/components/task/check-history";
import { Button } from "@/components/ui/button";
import { addDays, formatLocalDate, isLocalDate } from "@/lib/domain/dates";
import { requireLearner } from "@/lib/server/auth";
import { getTaskHistory } from "@/lib/server/task-data";
import { trackOf } from "@/lib/tracks";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Day" };

export default async function JournalDay({ params }: PageProps<"/journal/[date]">) {
  const { date } = await params;
  if (!isLocalDate(date)) notFound();
  const { supabase, userId, profile, today, startDate } = await requireLearner();
  const [{ data: plan }, { data: tasks }, { data: logs }, { data: subs }] = await Promise.all([
    supabase.from("daily_plans").select("*").eq("user_id", userId).eq("local_date", date).maybeSingle(),
    supabase.from("tasks").select("*").eq("user_id", userId).eq("local_date", date).order("sort_order"),
    supabase.from("input_logs").select("*").eq("user_id", userId).eq("local_date", date),
    supabase.from("submissions").select("task_id, kind, text, self_checks").eq("user_id", userId).eq("local_date", date).in("kind", ["accent", "reflection"]),
  ]);
  const histories = await Promise.all((tasks ?? []).map((t) => getTaskHistory(supabase, t.id)));

  const all = tasks ?? [];
  const done = all.filter((t) => t.status === "done").length;
  const minutes = all.reduce((s, t) => s + t.minutes_spent, 0);
  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  const navBtn = "tap size-11 rounded-xl bg-card shadow-card";

  return (
    <PageShell>
      <div className="flex items-center justify-between gap-3">
        <Link href="/journal" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
          <ArrowLeft className="size-4" aria-hidden /> Journal
        </Link>
        <div className="flex gap-1.5">
          {prev >= startDate && (
            <Button asChild variant="outline" size="icon" className={navBtn}>
              <Link href={`/journal/${prev}`} aria-label="Previous day">
                <ChevronLeft />
              </Link>
            </Button>
          )}
          {next <= today && (
            <Button asChild variant="outline" size="icon" className={navBtn}>
              <Link href={`/journal/${next}`} aria-label="Next day">
                <ChevronRight />
              </Link>
            </Button>
          )}
        </div>
      </div>
      <PageHeader
        className="mt-3"
        eyebrow={plan ? `Day ${plan.day_number}${plan.is_rest_day ? " · rest day" : ""}` : "No plan"}
        title={formatLocalDate(date, "EEEE, MMMM d, yyyy")}
        subtitle={plan ? `${done} of ${all.length} tasks done · ${minutes} of ${plan.planned_minutes} minutes` : "This day was not opened."}
      />

      {plan && (
        <div className="surface mt-6 grid grid-cols-2 divide-x">
          {[
            { label: "Tasks", value: done, of: all.length },
            { label: "Minutes", value: minutes, of: plan.planned_minutes },
          ].map((s) => (
            <div key={s.label} className="p-4 sm:px-5">
              <p className="eyebrow">{s.label}</p>
              <p className="numeral mt-1.5 text-[2rem] leading-none font-medium">
                {s.value}
                <span className="text-lg text-muted-foreground">/{s.of}</span>
              </p>
              <div className="meter mt-3 h-1.5" aria-hidden>
                <div style={{ width: `${s.of > 0 ? Math.min(100, (s.value / s.of) * 100) : 0}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {all.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={NotebookText} title="Nothing saved for this day" body="A day you did not open has no tasks. It stays in the journal so the record is honest." />
        </div>
      ) : (
        <ol className="stagger mt-6 grid gap-4">
          {all.map((t, i) => {
            const tr = trackOf(t.track);
            const Icon = tr.icon;
            const log = (logs ?? []).find((l) => l.task_id === t.id);
            const sub = (subs ?? []).find((s) => s.task_id === t.id);
            const isDone = t.status === "done";
            const rating = (sub?.self_checks as { rating?: number } | null)?.rating;
            return (
              <li key={t.id} className="surface overflow-hidden">
                <div className="flex items-start gap-3.5 p-4 sm:p-5" style={{ "--tint": tr.cssVar } as React.CSSProperties}>
                  <span className="tint-icon size-11 shrink-0" aria-hidden>
                    <Icon className={cn("size-5", tr.text)} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={cn("text-xs font-semibold", tr.text)}>{tr.label}</span>
                      {t.is_bonus && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">Bonus</span>}
                    </p>
                    <Link
                      href={`/task/${t.id}`}
                      className="-my-2 flex min-h-11 items-center rounded-sm text-[17px] leading-snug font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {t.title}
                    </Link>
                    <p
                      className={cn(
                        "relative mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-medium",
                        isDone ? "bg-success/12 text-success" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {isDone ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : <CircleDashed className="size-3.5" aria-hidden />}
                      {isDone ? `Done · ${t.minutes_spent} min` : "Not done"}
                    </p>
                  </div>
                </div>
                {(log || (sub?.kind === "accent" && rating != null)) && (
                  <div className="grid gap-2 border-t bg-muted/30 px-4 py-3 text-sm text-muted-foreground sm:px-5">
                    {log && (
                      <p className="flex items-start gap-2">
                        <BookOpen className="mt-0.5 size-4 shrink-0" aria-hidden />
                        <span>
                          <span className="text-foreground">{log.title}</span> · {log.minutes} min{log.noticed.length ? ` · noticed: ${log.noticed.join(", ")}` : ""}
                        </span>
                      </p>
                    )}
                    {sub?.kind === "accent" && rating != null && (
                      <p className="flex items-center gap-2">
                        <Star className="size-4 shrink-0" aria-hidden />
                        Self-rating: {rating}/5
                      </p>
                    )}
                  </div>
                )}
                {histories[i].length > 0 && (
                  <div className="border-t px-4 py-4 sm:px-5">
                    <CheckHistory items={histories[i]} timeZone={profile.timezone} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </PageShell>
  );
}
