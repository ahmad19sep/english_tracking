import { Check, Minus, Moon } from "lucide-react";
import { addDays, weekStart, WEEKDAYS, weekday, type LocalDate } from "@/lib/domain/dates";
import { dayState, type DaySummary } from "@/lib/domain/streak";
import { cn } from "@/lib/utils";

const LABEL: Record<string, string> = {
  active: "active",
  rest: "rest day",
  missed: "missed",
  "today-open": "today, in progress",
  future: "not yet",
  "before-start": "before you started",
};

/** This week at a glance, Monday to Sunday. Missed days stay visible. Sits on the hero panel. */
export function WeekStrip({
  days,
  today,
  startDate,
  restWeekday,
}: {
  days: DaySummary[];
  today: LocalDate;
  startDate: LocalDate;
  restWeekday: number;
}) {
  const byDate = new Map(days.map((d) => [d.local_date, d]));
  const monday = weekStart(today);
  return (
    <ol className="flex gap-1.5 sm:gap-2" aria-label="This week">
      {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => {
        const st = dayState(d, byDate, { today, startDate, restWeekday });
        const isToday = d === today;
        return (
          <li key={d} className="grid justify-items-center gap-1.5" aria-label={`${WEEKDAYS[weekday(d)]}: ${LABEL[st]}`}>
            <span className={cn("text-[11px] font-medium", isToday ? "text-hero-foreground" : "text-hero-muted")} aria-hidden>
              {WEEKDAYS[weekday(d)][0]}
            </span>
            <span
              aria-hidden
              className={cn(
                "grid size-8 place-items-center rounded-full text-hero-muted sm:size-9",
                st === "active" && "bg-flame text-on-color",
                st === "today-open" && "ring-2 ring-flame ring-offset-2 ring-offset-hero",
                st === "rest" && "border border-dashed border-hero-muted/60",
                st === "missed" && "bg-hero-foreground/10",
                (st === "future" || st === "before-start") && "bg-hero-foreground/[0.06]",
                isToday && st === "active" && "ring-2 ring-flame/50 ring-offset-2 ring-offset-hero",
              )}
            >
              {st === "active" && <Check className="size-4" strokeWidth={3} />}
              {st === "rest" && <Moon className="size-3.5" />}
              {st === "missed" && <Minus className="size-3.5" />}
              {st === "today-open" && <span className="size-2 rounded-full bg-flame" />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
