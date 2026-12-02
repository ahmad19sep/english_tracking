"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, Check, ChevronRight, Clock, Footprints, Focus } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { setOnTheGo } from "@/app/(app)/me/actions";
import { trackOf } from "@/lib/tracks";
import { cn, formatScore } from "@/lib/utils";
import { setTaskDone } from "./actions";

export type TaskView = {
  id: string;
  track: string;
  task_type: string;
  title: string;
  label: string;
  context: "anywhere" | "focus";
  est_minutes: number;
  status: "todo" | "in_progress" | "done";
  score: number | null;
  is_bonus: boolean;
};

const NEEDS_CHECK = new Set(["writing", "speaking", "roleplay", "real_work_check", "lesson", "revision", "lesson_review"]);

/** The day reads like a teacher's lesson plan: revise, learn, practise, then read and listen. */
const PHASE: Record<string, string> = {
  revision: "Revise",
  mistake_review: "Revise",
  lesson: "Learn",
  lesson_review: "Learn",
  listening: "Read and listen",
  reading: "Read and listen",
  weekly_review: "Reflect",
};
const phaseOf = (t: TaskView) => (t.is_bonus ? "Extra" : (PHASE[t.task_type] ?? "Practise"));

export function TaskList({ tasks, onTheGo: initialOnTheGo }: { tasks: TaskView[]; onTheGo: boolean }) {
  const [onTheGo, setOtg] = useState(initialOnTheGo);
  const [, start] = useTransition();
  const [optimistic, applyOptimistic] = useOptimistic(tasks, (state, u: { id: string; done: boolean }) =>
    state.map((t) => (t.id === u.id ? { ...t, status: u.done ? ("done" as const) : ("todo" as const) } : t)),
  );
  const reduce = useReducedMotion();

  const visible = optimistic.filter((t) => !onTheGo || t.context === "anywhere");
  const hidden = optimistic.length - visible.length;
  const nextId = visible.find((t) => t.status !== "done")?.id;
  const minutesLeft = visible.filter((t) => t.status !== "done").reduce((s, t) => s + t.est_minutes, 0);

  const toggle = (t: TaskView) => {
    const done = t.status !== "done";
    start(async () => {
      applyOptimistic({ id: t.id, done });
      const res = await setTaskDone(t.id, done);
      if (res.error) toast.error(res.error);
    });
  };

  return (
    <section aria-label="Today's tasks">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div>
          <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">Your plan</h2>
          <p className="text-sm text-muted-foreground">
            {minutesLeft > 0 ? `About ${minutesLeft} minutes left.` : "Nothing left in this view."}
            {onTheGo && hidden > 0 ? ` ${hidden} hidden.` : ""}
          </p>
        </div>
        <label
          htmlFor="otg"
          className={cn(
            "tap flex cursor-pointer items-center gap-2.5 rounded-full border py-1 pr-1.5 pl-3.5 text-sm font-medium transition-colors",
            onTheGo ? "border-primary bg-primary text-primary-foreground" : "bg-card shadow-card",
          )}
        >
          <Footprints className="size-4" aria-hidden />
          <span>On the go</span>
          <Switch
            id="otg"
            checked={onTheGo}
            aria-describedby="otg-hint"
            onCheckedChange={(v) => {
              setOtg(v);
              start(() => setOnTheGo(v));
            }}
          />
        </label>
        <span id="otg-hint" className="sr-only">
          Hide tasks that need a quiet place.
        </span>
      </div>

      <ul className="grid gap-3">
        <AnimatePresence initial={false}>
          {visible.flatMap((t, k) => {
            const phase = phaseOf(t);
            const heading =
              k === 0 || phaseOf(visible[k - 1]) !== phase ? (
                <motion.li key={`phase-${phase}`} layout={!reduce} className={cn("flex items-center gap-2.5 px-1", k > 0 && "mt-2")}>
                  <span className="numeral grid size-6 place-items-center rounded-full bg-foreground/8 text-xs font-medium" aria-hidden>
                    {new Set(visible.slice(0, k + 1).map(phaseOf)).size}
                  </span>
                  <span className="text-sm font-medium">{phase}</span>
                  <span className="h-px flex-1 bg-border" aria-hidden />
                </motion.li>
              ) : null;
            const tr = trackOf(t.track);
            const Icon = tr.icon;
            const done = t.status === "done";
            const next = t.id === nextId;
            const tickable = !NEEDS_CHECK.has(t.task_type);
            const item = (
              <motion.li
                key={t.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, marginBottom: -12 }}
                transition={{ duration: 0.22 }}
                style={{ "--tint": tr.cssVar } as React.CSSProperties}
                className={cn("lift relative flex items-stretch overflow-hidden", next ? "tint shadow-raised" : "surface", done && "bg-card/60 shadow-none")}
              >
                <Link
                  href={`/task/${t.id}`}
                  className="flex min-w-0 flex-1 items-center gap-3.5 p-3.5 outline-none focus-visible:bg-muted/60 sm:p-4"
                >
                  <span className={cn("tint-icon size-12 shrink-0", done && "opacity-50")}>
                    <Icon className={cn("size-[22px]", tr.text)} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold tracking-wide uppercase", tr.text)}>
                      {next && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] tracking-wider whitespace-nowrap text-primary-foreground">Up next</span>}
                      <span className="truncate">
                        {t.is_bonus ? "Bonus · " : ""}
                        {t.label}
                      </span>
                    </span>
                    <span className={cn("mt-0.5 line-clamp-2 block text-[17px] leading-snug font-medium", done && "text-muted-foreground line-through decoration-1")}>
                      {t.title}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="size-3" aria-hidden />
                        {t.est_minutes} min
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {t.context === "focus" ? <Focus className="size-3" aria-hidden /> : <Footprints className="size-3" aria-hidden />}
                        {t.context === "focus" ? "Focus" : "Anywhere"}
                      </span>
                      {t.status === "in_progress" && <span className="font-medium text-flame-ink">In progress</span>}
                    </span>
                  </span>
                  {t.score != null ? (
                    <span className="numeral shrink-0 rounded-xl bg-primary px-3 py-1.5 text-lg font-medium text-primary-foreground" aria-label={`Score ${t.score}`}>
                      {formatScore(t.score)}
                    </span>
                  ) : next && !tickable ? (
                    <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground sm:inline-flex" aria-hidden>
                      Start <ArrowRight className="size-4" />
                    </span>
                  ) : (
                    !tickable && <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  )}
                </Link>
                {tickable && (
                  <button
                    type="button"
                    onClick={() => toggle(t)}
                    aria-pressed={done}
                    aria-label={done ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
                    className="tap grid w-16 shrink-0 place-items-center border-l outline-none hover:bg-muted/60 focus-visible:bg-muted"
                  >
                    <motion.span
                      initial={false}
                      animate={done ? { scale: [0.6, 1.15, 1] } : { scale: 1 }}
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 15 }}
                      className={cn(
                        "grid size-8 place-items-center rounded-full border-2 transition-colors",
                        done ? "border-success bg-success text-card" : "border-foreground/25",
                      )}
                    >
                      {done && <Check className="size-4" strokeWidth={3} aria-hidden />}
                    </motion.span>
                  </button>
                )}
              </motion.li>
            );
            return heading ? [heading, item] : [item];
          })}
        </AnimatePresence>
      </ul>
      {visible.length === 0 && (
        <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          Every task left today needs a quiet place. Switch off &ldquo;On the go&rdquo; when you are ready.
        </p>
      )}
    </section>
  );
}
