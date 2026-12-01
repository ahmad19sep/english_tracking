import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader, PageShell } from "@/components/page-header";
import { CheckHistory } from "@/components/task/check-history";
import { formatLocalDate, isLocalDate } from "@/lib/domain/dates";
import { requireLearner } from "@/lib/server/auth";
import { getTaskHistory } from "@/lib/server/task-data";
import { trackOf } from "@/lib/tracks";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Day" };

export default async function JournalDay({ params }: PageProps<"/journal/[date]">) {
  const { date } = await params;
  if (!isLocalDate(date)) notFound();
  const { supabase, userId, profile } = await requireLearner();
  const [{ data: plan }, { data: tasks }, { data: logs }, { data: subs }] = await Promise.all([
    supabase.from("daily_plans").select("*").eq("user_id", userId).eq("local_date", date).maybeSingle(),
    supabase.from("tasks").select("*").eq("user_id", userId).eq("local_date", date).order("sort_order"),
    supabase.from("input_logs").select("*").eq("user_id", userId).eq("local_date", date),
    supabase.from("submissions").select("task_id, kind, text, self_checks").eq("user_id", userId).eq("local_date", date).in("kind", ["accent", "reflection"]),
  ]);
  const histories = await Promise.all((tasks ?? []).map((t) => getTaskHistory(supabase, t.id)));

  return (
    <PageShell>
      <Link href="/journal" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Journal
      </Link>
      <PageHeader
        className="mt-2"
        eyebrow={plan ? `Day ${plan.day_number}${plan.is_rest_day ? " · rest day" : ""}` : "No plan"}
        title={formatLocalDate(date, "EEEE, MMMM d, yyyy")}
        subtitle={plan ? `${(tasks ?? []).filter((t) => t.status === "done").length} of ${(tasks ?? []).length} tasks done · ${(tasks ?? []).reduce((s, t) => s + t.minutes_spent, 0)} of ${plan.planned_minutes} minutes` : "This day was not opened."}
      />
      <ol className="mt-6 grid gap-4">
        {(tasks ?? []).map((t, i) => {
          const tr = trackOf(t.track);
          const Icon = tr.icon;
          const log = (logs ?? []).find((l) => l.task_id === t.id);
          const sub = (subs ?? []).find((s) => s.task_id === t.id);
          return (
            <li key={t.id} className="rounded-2xl border bg-card p-4">
              <div className="flex items-center gap-3">
                <span className={cn("grid size-9 place-items-center rounded-xl", tr.soft)}>
                  <Icon className={cn("size-4", tr.text)} aria-hidden />
                </span>
                <Link href={`/task/${t.id}`} className="min-w-0 flex-1 font-medium underline-offset-4 hover:underline">
                  {t.title}
                </Link>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs", t.status === "done" ? "bg-success/12 text-success" : "bg-muted text-muted-foreground")}>
                  {t.status === "done" ? `Done · ${t.minutes_spent} min` : "Not done"}
                </span>
              </div>
              {log && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {log.title} · {log.minutes} min{log.noticed.length ? ` · noticed: ${log.noticed.join(", ")}` : ""}
                </p>
              )}
              {sub?.kind === "accent" && <p className="mt-2 text-sm text-muted-foreground">Self-rating: {(sub.self_checks as { rating?: number })?.rating}/5</p>}
              {histories[i].length > 0 && (
                <div className="mt-4">
                  <CheckHistory items={histories[i]} timeZone={profile.timezone} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </PageShell>
  );
}
