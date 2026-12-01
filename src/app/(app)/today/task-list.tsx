"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { Check, ChevronRight, Footprints, Focus } from "lucide-react";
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

const NEEDS_CHECK = new Set(["writing", "speaking", "roleplay", "real_work_check"]);

export function TaskList({ tasks, onTheGo: initialOnTheGo }: { tasks: TaskView[]; onTheGo: boolean }) {
  const [onTheGo, setOtg] = useState(initialOnTheGo);
  const [, start] = useTransition();
  const [optimistic, applyOptimistic] = useOptimistic(tasks, (state, u: { id: string; done: boolean }) =>
    state.map((t) => (t.id === u.id ? { ...t, status: u.done ? ("done" as const) : ("todo" as const) } : t)),
  );
  const reduce = useReducedMotion();

  const visible = optimistic.filter((t) => !onTheGo || t.context === "anywhere");
  const hidden = optimistic.length - visible.length;

  const toggle = (t: TaskView) => {
    const done = t.status !== "done";
    start(async () => {
      applyOptimistic({ id: t.id, done });
      const res = await setTaskDone(t.id, done);
      if (res.error) toast.error(res.error);
    });
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3">
        <label htmlFor="otg" className="flex min-w-0 items-center gap-3">
          <Footprints className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <span className="min-w-0">
            <span className="block font-medium">On the go</span>
            <span className="block text-sm text-muted-foreground">
              {onTheGo ? `Showing tasks you can do anywhere. ${hidden} hidden.` : "Hide tasks that need a quiet place."}
            </span>
          </span>
        </label>
        <Switch
          id="otg"
          checked={onTheGo}
          onCheckedChange={(v) => {
            setOtg(v);
            start(() => setOnTheGo(v));
          }}
        />
      </div>

      <ul className="grid gap-2.5">
        <AnimatePresence initial={false}>
          {visible.map((t) => {
            const tr = trackOf(t.track);
            const Icon = tr.icon;
            const done = t.status === "done";
            const tickable = !NEEDS_CHECK.has(t.task_type);
            return (
              <motion.li
                key={t.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, marginBottom: -10 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "group relative flex items-stretch overflow-hidden rounded-2xl border bg-card transition-colors",
                  done && "bg-card/60",
                )}
              >
                <span className={cn("w-1.5 shrink-0", tr.bg, done && "opacity-40")} aria-hidden />
                <Link
                  href={`/task/${t.id}`}
                  className="flex min-w-0 flex-1 items-center gap-3 py-3.5 pr-2 pl-3.5 outline-none focus-visible:bg-muted"
                >
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tr.soft)}>
                    <Icon className={cn("size-5", tr.text)} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-xs font-medium", tr.text)}>
                      {t.is_bonus ? "Bonus · " : ""}
                      {t.label}
                    </span>
                    <span className={cn("line-clamp-2 block font-medium", done && "text-muted-foreground line-through decoration-1")}>
                      {t.title}
                    </span>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="tabular-nums">{t.est_minutes} min</span>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1">
                        {t.context === "focus" ? <Focus className="size-3" aria-hidden /> : <Footprints className="size-3" aria-hidden />}
                        {t.context === "focus" ? "Focus" : "Anywhere"}
                      </span>
                      {t.status === "in_progress" && (
                        <>
                          <span aria-hidden>·</span>
                          <span className="font-medium text-flame-ink">In progress</span>
                        </>
                      )}
                    </span>
                  </span>
                  {t.score != null ? (
                    <span className="numeral shrink-0 rounded-xl bg-muted px-2.5 py-1 text-lg font-medium" aria-label={`Score ${t.score}`}>
                      {formatScore(t.score)}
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
                    className="tap grid w-16 shrink-0 place-items-center border-l outline-none focus-visible:bg-muted"
                  >
                    <motion.span
                      initial={false}
                      animate={done ? { scale: [0.6, 1.15, 1] } : { scale: 1 }}
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 15 }}
                      className={cn(
                        "grid size-8 place-items-center rounded-full border-2 transition-colors",
                        done ? "border-success bg-success text-card" : "border-border",
                      )}
                    >
                      {done && <Check className="size-4" strokeWidth={3} aria-hidden />}
                    </motion.span>
                  </button>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {visible.length === 0 && (
        <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          Every task left today needs a quiet place. Switch off &ldquo;On the go&rdquo; when you are ready.
        </p>
      )}
    </div>
  );
}
