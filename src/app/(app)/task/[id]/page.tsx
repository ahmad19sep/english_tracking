import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { weekStart } from "@/lib/domain/dates";
import { ArrowLeft, ArrowRight, Check, Clock, Focus, Footprints, GraduationCap, Lightbulb, MessageCircle, RotateCcw, ScrollText, Target, Timer, Type, UserRound } from "lucide-react";
import { getAccentUnit, getGrammarUnit, getListening, getReading, getScenario, getSpeaking, getWriting, modelFor, SOURCES } from "@/content";
import { ListeningPlayer } from "@/components/library/listening-player";
import { Reader } from "@/components/library/reader";
import { AccentDrill } from "@/components/task/accent-drill";
import { InputTask } from "@/components/task/input-task";
import { GrammarUnitView } from "@/components/task/grammar-unit";
import { MistakeReview } from "@/components/task/mistake-review";
import { VocabSession } from "@/components/task/vocab-session";
import { getMistakeCards } from "@/lib/server/mistakes";
import { getVocabSession } from "@/lib/server/vocab";
import type { PromptKind } from "../../../../../content/prompts";
import { PageShell } from "@/components/page-header";
import { CheckHistory } from "@/components/task/check-history";
import { RealWorkTask } from "@/components/task/real-work-task";
import { RoleplayTask } from "@/components/task/roleplay-task";
import { SpeakingTask } from "@/components/task/speaking-task";
import { TaskChart } from "@/components/task/task-chart";
import { WritingTask } from "@/components/task/writing-task";
import { requireLearner } from "@/lib/server/auth";
import { levelForPrompts } from "@/lib/server/levels";
import { getCurrentStages } from "@/lib/server/stages";
import { getTaskHistory } from "@/lib/server/task-data";
import { scenarioVars, speakingTaskText, writingTaskText } from "@/lib/task-text";
import { trackOf } from "@/lib/tracks";
import { cn, formatScore } from "@/lib/utils";
import { MetaChip, tintOf } from "@/components/task/bits";
import { OtherTask } from "./other-task";
import { getLesson } from "@/content";
import { LessonView } from "@/components/lesson/lesson-view";
import { RevisionView } from "@/components/lesson/revision-view";
import { lessonResources, reviewFor, revisionFor } from "@/lib/server/lessons";

export const metadata: Metadata = { title: "Task" };

type Meta = Record<string, unknown> & { label?: string; promptKind?: string; sourceTaskId?: string; timeLimitMin?: number; stages?: { writing: number; speaking: number } };

export default async function TaskPage({ params, searchParams }: PageProps<"/task/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, userId, profile } = await requireLearner();
  const { data: task } = await supabase.from("tasks").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!task) notFound();

  if (task.task_type === "weekly_review") redirect(`/weekly?week=${weekStart(task.local_date)}`);
  const meta = (task.meta ?? {}) as Meta;
  const tr = trackOf(task.track);
  const Icon = tr.icon;
  const provider = profile.ai_provider as "chatgpt" | "claude";
  const [history, stages, level] = await Promise.all([
    getTaskHistory(supabase, task.id),
    getCurrentStages(supabase, userId),
    levelForPrompts(supabase, userId, profile.current_level),
  ]);
  const { data: plan } = await supabase.from("daily_plans").select("meta").eq("id", task.plan_id).single();
  const planStages = ((plan?.meta ?? {}) as Meta).stages;
  const common = {
    current_level: level,
    ielts_target: Number(profile.ielts_target).toFixed(1),
    ielts_module: profile.ielts_module === "academic" ? "Academic" : "General Training",
    task_type_label: meta.label ?? tr.label,
  };

  let body: React.ReactNode = null;
  let intro: React.ReactNode = null;
  /** One or two plain sentences under the title. */
  let lead: React.ReactNode = null;
  let aside: React.ReactNode = null;

  if (task.task_type === "writing") {
    const stage = planStages?.writing ?? stages.writing.stage;
    if (task.content_id?.startsWith("rewrite:")) {
      const sourceId = task.content_id.slice(8);
      const { data: src } = await supabase.from("tasks").select("id, title, content_id, meta").eq("id", sourceId).single();
      const srcHistory = src ? await getTaskHistory(supabase, src.id) : [];
      const first = srcHistory.find((h) => h.is_first) ?? srcHistory[srcHistory.length - 1];
      const srcPrompt = src?.content_id ? getWriting(src.content_id) : null;
      const feedback = first
        ? [
            first.focus_next ? `Focus: ${first.focus_next}` : "",
            ...first.mistakes.map((m) => `- "${m.wrong}" → "${m.right}" (${m.why})`),
            first.criteria ? `Sub-scores: ${Object.entries(first.criteria).map(([k, v]) => `${k} ${v}`).join(", ")}` : "",
          ]
            .filter(Boolean)
            .join("\n")
        : "No feedback was saved.";
      lead = "Improve your earlier text. Fix every mistake and use the feedback. Then check it again.";
      intro = first?.submission ? (
        <details className="surface group p-4 sm:p-5" open>
          <summary className="tap flex cursor-pointer list-none items-center gap-3 rounded-xl font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            <span className="tint-icon size-9 shrink-0" style={tintOf(tr.cssVar)}>
              <RotateCcw className={cn("size-4", tr.text)} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">Your first version · {first.overall.toFixed(1)}</span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden />
          </summary>
          <p className="mt-4 max-w-[68ch] font-serif text-[17px] leading-[1.75] whitespace-pre-wrap">{first.submission.text}</p>
          <p className="mt-4 rounded-xl bg-muted/60 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">{feedback}</p>
        </details>
      ) : null;
      body = (
        <WritingTask
          taskId={task.id}
          promptKind="rewrite"
          defaultProvider={provider}
          wordRange={srcPrompt?.wordRange ?? [120, 250]}
          timeLimitMin={null}
          initialText={first?.submission?.text ?? ""}
          baseVars={{
            ...common,
            stage,
            task_type_label: `Rewrite of: ${src?.title ?? "earlier text"}`,
            task_prompt: srcPrompt ? writingTaskText(srcPrompt) : src?.title ?? "",
            original_text: first?.submission?.text ?? "",
            previous_score: first ? first.overall.toFixed(1) : "unknown",
            previous_feedback: feedback,
          }}
        />
      );
    } else {
      const w = task.content_id ? getWriting(task.content_id) : null;
      if (!w) notFound();
      const { data: deck } = await supabase
        .from("vocab_cards")
        .select("phrase, vocab_state!inner(state)")
        .eq("user_id", userId)
        .in("vocab_state.state", ["learning", "review"])
        .order("introduced_date", { ascending: false })
        .limit(12);
      const deckPhrases = (deck ?? []).map((d) => d.phrase);
      // Deterministic pick of 3 recent deck phrases, by task id.
      const seed = [...task.id].reduce((a, c) => a + c.charCodeAt(0), 0);
      const tryToUse = deckPhrases.length >= 3 ? [0, 1, 2].map((i) => deckPhrases[(seed + i * 4) % deckPhrases.length]) : w.usefulPhrases;
      const timeLimit = meta.timeLimitMin ?? w.timeLimitMin;
      intro = (
        <div className="grid gap-4">
          <section className="surface p-5 sm:p-7">
            <p className="eyebrow flex items-center gap-2">
              <ScrollText className="size-3.5" aria-hidden /> Your task
            </p>
            <p className="mt-3 max-w-[68ch] font-serif text-[17px] leading-[1.75] whitespace-pre-wrap sm:text-[18px]">{w.prompt}</p>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-dashed pt-4">
              <MetaChip icon={Type}>
                {w.wordRange[0]}–{w.wordRange[1]} words
              </MetaChip>
              <MetaChip icon={Timer}>{timeLimit ? `${timeLimit} minutes` : "no time limit"}</MetaChip>
            </div>
          </section>
          {w.chart && <TaskChart chart={w.chart} />}
        </div>
      );
      const fromDeck = deckPhrases.length >= 3;
      aside = (
        <section className="tint p-4 sm:p-5" style={tintOf(fromDeck ? "var(--vocabulary)" : "var(--flame)")}>
          <h2 className={cn("flex items-center gap-2 font-sans text-sm font-semibold tracking-normal", fromDeck ? "text-vocabulary-ink" : "text-flame-ink")}>
            <Lightbulb className="size-4" aria-hidden /> Try to use
          </h2>
          {fromDeck && <p className="mt-1 text-xs text-muted-foreground">Three phrases from your deck.</p>}
          <ul className="mt-3 flex flex-wrap gap-2 lg:grid">
            {[...new Set(tryToUse)].map((ph) => (
              <li key={ph} className="rounded-xl border bg-card/80 px-3 py-2 font-serif text-[15px] leading-snug shadow-card">
                {ph}
              </li>
            ))}
          </ul>
          {fromDeck && (
            <p className="mt-4 border-t border-dashed pt-3 text-xs leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Useful for this task:</span> {w.usefulPhrases.join(" · ")}
            </p>
          )}
        </section>
      );
      body = (
        <WritingTask
          taskId={task.id}
          promptKind={(meta.promptKind as PromptKind) ?? "writing_general"}
          defaultProvider={provider}
          wordRange={w.wordRange}
          timeLimitMin={timeLimit ?? null}
          baseVars={{
            ...common,
            stage,
            word_range: `${w.wordRange[0]}-${w.wordRange[1]}`,
            task_prompt: writingTaskText(w),
          }}
        />
      );
      const model = modelFor(w.type, stage);
      if (model && history.length > 0) {
        aside = (
          <div className="grid gap-4">
            {aside}
            <Link href={`/library/models/${model.id}`} className="surface lift flex items-center gap-3 p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className="tint-icon size-10 shrink-0" style={tintOf(tr.cssVar)}>
                <GraduationCap className={cn("size-5", tr.text)} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">See a C2 model answer</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">Same type of task, with notes on why it works.</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </div>
        );
      }
    }
  } else if (task.task_type === "speaking") {
    const s = task.content_id ? getSpeaking(task.content_id) : null;
    if (!s) notFound();
    const stage = planStages?.speaking ?? stages.speaking.stage;
    const accent = (plan?.meta as { accentUnitId?: string } | null)?.accentUnitId;
    lead = s.instructions;
    const talkMinutes = Math.round(s.speakingSeconds / 60);
    const questionList = (items: string[]) => (
      <ol className="mt-3 grid gap-2.5">
        {items.map((q, i) => (
          <li key={q} className="flex items-start gap-3">
            <span className="numeral mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-speaking/15 text-[13px] font-medium text-speaking-ink" aria-hidden>
              {i + 1}
            </span>
            <span className="text-[16px] leading-relaxed">{q}</span>
          </li>
        ))}
      </ol>
    );
    intro = (
      <div className="grid gap-5">
        {s.cueCard && (
          <section className="relative mx-1 mb-2 sm:mx-2">
            <span className="absolute inset-x-3 -bottom-2 h-10 rounded-2xl border bg-card/70 shadow-card" aria-hidden />
            <div className="relative overflow-hidden rounded-2xl border bg-card shadow-raised">
              <div className="flex items-center justify-between gap-3 px-5 pt-4 sm:px-6">
                <p className="text-[0.72rem] leading-4 font-semibold tracking-[0.12em] text-speaking-ink uppercase">Cue card</p>
                <MetaChip icon={Timer}>{talkMinutes >= 1 ? `${talkMinutes} min talk` : `${s.speakingSeconds} s talk`}</MetaChip>
              </div>
              <div className="mx-5 mt-3 h-0.5 rounded-full bg-speaking/50 sm:mx-6" aria-hidden />
              <div className="px-5 pt-4 pb-5 sm:px-6 sm:pb-6">
                <p className="font-heading text-[1.4rem] leading-snug font-medium text-balance sm:text-2xl">{s.cueCard.topic}</p>
                <p className="eyebrow mt-4">You should say:</p>
                <ul className="mt-2 grid gap-1.5">
                  {s.cueCard.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-[16px] leading-relaxed">
                      <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-speaking" aria-hidden />
                      {b}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 font-serif text-[16px] leading-relaxed italic">{s.cueCard.closing}</p>
              </div>
            </div>
          </section>
        )}
        {(s.questions.length > 0 || s.followUp.length > 0) && (
          <section className="surface p-5 sm:p-6">
            {s.questions.length > 0 && (
              <>
                <p className="eyebrow flex items-center gap-2">
                  <MessageCircle className="size-3.5" aria-hidden /> {s.type === "mock" ? "Part 1" : "Questions"}
                </p>
                {questionList(s.questions)}
              </>
            )}
            {s.followUp.length > 0 && (
              <>
                <p className={cn("eyebrow flex items-center gap-2", s.questions.length > 0 && "mt-5 border-t border-dashed pt-4")}>
                  <MessageCircle className="size-3.5" aria-hidden /> Part 3
                </p>
                {questionList(s.followUp)}
              </>
            )}
          </section>
        )}
      </div>
    );
    aside = (
      <section className="tint p-4 sm:p-5" style={tintOf("var(--flame)")}>
        <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal text-flame-ink">
          <Lightbulb className="size-4" aria-hidden /> Useful
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2 lg:grid">
          {s.usefulPhrases.map((ph) => (
            <li key={ph} className="rounded-xl border bg-card/80 px-3 py-2 font-serif text-[15px] leading-snug shadow-card">
              {ph}
            </li>
          ))}
        </ul>
      </section>
    );
    body = (
      <SpeakingTask
        taskId={task.id}
        prepSeconds={s.prepSeconds}
        speakingSeconds={s.speakingSeconds}
        defaultProvider={provider}
        targetSound={(accent && getAccentUnit(accent)?.title) || "your hardest sound"}
        baseVars={{ ...common, stage, target_seconds: s.speakingSeconds, task_prompt: speakingTaskText(s) }}
      />
    );
  } else if (task.task_type === "roleplay") {
    const sc = task.content_id ? getScenario(task.content_id) : null;
    if (!sc) notFound();
    intro = (
      <section className="surface p-5 sm:p-7">
        <p className="text-[0.72rem] leading-4 font-semibold tracking-[0.12em] text-client-ink uppercase">
          {sc.situation.replaceAll("-", " ")} · {sc.difficulty}
        </p>
        <p className="mt-3 max-w-[68ch] font-serif text-[17px] leading-[1.75] sm:text-[18px]">{sc.context}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="tint flex items-start gap-3 p-4" style={tintOf("var(--client)")}>
            <Target className="mt-0.5 size-5 shrink-0 text-client-ink" aria-hidden />
            <p className="text-[15px] leading-relaxed">
              <span className="font-medium">Your goal:</span> {sc.goal}
            </p>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border bg-muted/40 p-4">
            <UserRound className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">The client:</span> {sc.clientPersonality}
            </p>
          </div>
        </div>
      </section>
    );
    aside = (
      <section className="tint p-4 sm:p-5" style={tintOf("var(--client)")}>
        <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal text-client-ink">
          <Lightbulb className="size-4" aria-hidden /> Useful phrases
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2 lg:grid">
          {sc.usefulPhrases.map((ph) => (
            <li key={ph} className="rounded-xl border bg-card/80 px-3 py-2 font-serif text-[15px] leading-snug shadow-card">
              {ph}
            </li>
          ))}
        </ul>
      </section>
    );
    body = <RoleplayTask taskId={task.id} defaultProvider={provider} baseVars={{ ...common, ...scenarioVars(sc) }} />;
  } else if (task.task_type === "real_work_check") {
    lead = "Paste a real message before you send it. You get a corrected, send-ready version first, then feedback and a bonus score.";
    body = <RealWorkTask taskId={task.id} defaultProvider={provider} baseVars={common} />;
  } else if (task.task_type === "vocab_session") {
    const session = await getVocabSession(supabase, userId, {
      today: task.local_date,
      newPerDay: profile.new_items_per_day,
      stage: stages.writing.stage,
      quiz: !!meta.quiz,
    });
    lead = "Recall each phrase before you reveal it. Rate yourself honestly: the schedule depends on it.";
    body = (
      <VocabSession
        taskId={task.id}
        review={session.review}
        fresh={session.fresh}
        quiz={session.quiz}
        defaultProvider={provider}
        baseVars={common}
        alreadyDone={task.status === "done"}
      />
    );
  } else if (task.task_type === "mistake_review") {
    const cards = await getMistakeCards(supabase, userId, task.local_date);
    lead = "Your own mistakes come back until they stay fixed. Correct each sentence, then check.";
    body = <MistakeReview taskId={task.id} cards={cards} alreadyDone={task.status === "done"} />;
  } else if (task.task_type === "grammar_unit") {
    const unit = task.content_id ? getGrammarUnit(task.content_id) : null;
    if (!unit) notFound();
    lead = "This week's unit, chosen from your most frequent mistakes. Read the rule, then answer 10 questions.";
    body = <GrammarUnitView unit={unit} taskId={task.id} />;
  } else if (task.task_type === "reading" && task.content_id && getReading(task.content_id) && sp.external !== "1") {
    const article = getReading(task.content_id)!;
    const { data: logs } = await supabase.from("input_logs").select("minutes, quiz_correct, quiz_total").eq("task_id", task.id).order("created_at", { ascending: false }).limit(1);
    lead = (
      <>
        {article.dek}{" "}
        <Link href={`/task/${task.id}?external=1`} className="font-medium text-foreground underline underline-offset-4">
          Read something else instead
        </Link>
      </>
    );
    body = <Reader article={article} taskId={task.id} logged={logs?.[0] ?? null} defaultProvider={provider} baseVars={common} />;
  } else if (task.task_type === "listening" && task.content_id && getListening(task.content_id) && sp.external !== "1") {
    const item = getListening(task.content_id)!;
    const { data: logs } = await supabase.from("input_logs").select("minutes, quiz_correct").eq("task_id", task.id).order("created_at", { ascending: false }).limit(1);
    lead = (
      <>
        Listen first without the text.{" "}
        <Link href={`/task/${task.id}?external=1`} className="font-medium text-foreground underline underline-offset-4">
          Use a real podcast instead
        </Link>
      </>
    );
    body = <ListeningPlayer item={item} taskId={task.id} logged={logs?.[0] ?? null} />;
  } else if (task.task_type === "listening" || task.task_type === "reading") {
    const kind = task.task_type;
    const { data: logs } = await supabase.from("input_logs").select("*").eq("task_id", task.id).order("created_at", { ascending: false }).limit(1);
    const l = logs?.[0];
    lead = `${kind === "listening" ? "Listen at native speed, without subtitles first." : "Read a long article for native readers."} Then log it and note three expressions.`;
    body = (
      <InputTask
        taskId={task.id}
        kind={kind}
        estMinutes={task.est_minutes}
        defaultProvider={provider}
        baseVars={common}
        sources={SOURCES.filter((s) => s.skill === "both" || s.skill === kind).map((s) => ({
          id: s.id,
          name: s.name,
          why: s.why,
          url: s.url,
          accent: s.accent,
          level: s.level,
          kind: s.kind,
        }))}
        logged={l ? { title: l.title, url: l.url, minutes: l.minutes, summary: l.summary, noticed: l.noticed } : null}
      />
    );
  } else if (task.task_type === "lesson") {
    const lesson = task.content_id ? getLesson(task.content_id) : null;
    if (!lesson) notFound();
    lead = lesson.objective;
    body = (
      <LessonView
        lesson={lesson}
        resources={lessonResources(lesson)}
        taskId={task.id}
        alreadyDone={task.status === "done"}
        level={level}
        finishHref="/today"
        finishLabel="Back to Today"
      />
    );
  } else if (task.task_type === "revision") {
    const rev = task.content_id ? revisionFor(task.content_id) : null;
    if (!rev) notFound();
    lead = meta.label === "Yesterday's lesson" ? "Start the day by pulling yesterday's lesson back out of memory." : "Start by pulling your last lesson back out of memory.";
    body = (
      <RevisionView
        kind="revision"
        logLessonId={rev.lesson.id}
        lessons={[{ id: rev.lesson.id, number: rev.lesson.number, title: rev.lesson.title, objective: rev.lesson.objective }]}
        cards={rev.cards}
        items={rev.items}
        taskId={task.id}
        alreadyDone={task.status === "done"}
        finishHref="/today"
        finishLabel="Back to Today"
      />
    );
  } else if (task.task_type === "lesson_review") {
    const ids = Array.isArray(meta.lessonIds) ? (meta.lessonIds as string[]) : [];
    const rv = reviewFor(ids);
    if (!rv) notFound();
    lead = "A teacher's Saturday: everything from this week's lessons, mixed together.";
    body = (
      <RevisionView
        kind="review"
        logLessonId={rv.lessons[0].id}
        lessons={rv.lessons.map((l) => ({ id: l.id, number: l.number, title: l.title, objective: l.objective }))}
        cards={rv.cards}
        items={rv.items}
        taskId={task.id}
        alreadyDone={task.status === "done"}
        finishHref="/today"
        finishLabel="Back to Today"
      />
    );
  } else if (task.task_type === "accent_drill") {
    const unit = task.content_id ? getAccentUnit(task.content_id) : null;
    if (!unit) notFound();
    lead = "Sound of the week. Clear speech matters for IELTS; the American accent is your extra goal.";
    body = <AccentDrill unit={unit} taskId={task.status === "done" ? null : task.id} estMinutes={task.est_minutes} />;
  } else {
    body = <OtherTask task={task} />;
  }

  const done = task.status === "done";
  const score = task.score == null ? null : Number(task.score);

  return (
    <PageShell wide={!!aside}>
      <Link
        href="/today"
        className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Today
      </Link>
      <header
        style={tintOf(tr.cssVar)}
        className="tint rise relative mt-1 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-3 overflow-hidden rounded-3xl! p-4 sm:items-start sm:gap-x-5 sm:gap-y-0 sm:p-6"
      >
        <Icon className={cn("pointer-events-none absolute -right-5 -bottom-9 hidden size-40 opacity-[0.07] sm:block", tr.text)} strokeWidth={1.25} aria-hidden />
        <span className="tint-icon size-12 sm:row-span-4 sm:size-14">
          <Icon className={cn("size-[22px] sm:size-6", tr.text)} aria-hidden />
        </span>
        <div className="min-w-0 sm:col-start-2 sm:row-start-1">
          <p className={cn("text-[0.72rem] leading-4 font-semibold tracking-[0.12em] uppercase", tr.text)}>
            {task.is_bonus ? "Bonus · " : ""}
            {meta.label ?? tr.label}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground sm:hidden">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="size-3" aria-hidden />
              {task.est_minutes} min
            </span>
            <span className="inline-flex items-center gap-1">
              {task.context === "focus" ? <Focus className="size-3" aria-hidden /> : <Footprints className="size-3" aria-hidden />}
              {task.context === "focus" ? "Focus" : "Anywhere"}
            </span>
            {done && (
              <span className="inline-flex items-center gap-1 font-medium text-success">
                <Check className="size-3" strokeWidth={3} aria-hidden /> Done
              </span>
            )}
          </p>
        </div>
        {score != null && (
          <span
            className="numeral col-start-3 row-start-1 self-start rounded-xl bg-primary px-3 py-1.5 text-xl font-medium text-primary-foreground sm:row-span-2 sm:px-3.5 sm:py-2 sm:text-2xl"
            aria-label={`Score ${formatScore(score)}`}
          >
            {formatScore(score)}
          </span>
        )}
        <h1 className="col-span-3 text-[1.75rem] leading-[1.12] font-medium tracking-tight text-balance sm:col-span-1 sm:col-start-2 sm:row-start-2 sm:mt-1.5 sm:text-[2.25rem]">
          {task.title}
        </h1>
        {lead && (
          <p className="col-span-3 -mt-1 max-w-2xl text-[15px] leading-relaxed text-pretty text-muted-foreground sm:col-span-2 sm:col-start-2 sm:row-start-3 sm:mt-2.5 sm:pr-24">
            {lead}
          </p>
        )}
        <div className="col-span-2 col-start-2 row-start-4 mt-3.5 hidden flex-wrap gap-2 sm:flex">
          <MetaChip icon={Clock}>
            <span className="tabular-nums">{task.est_minutes} min</span>
          </MetaChip>
          <MetaChip icon={task.context === "focus" ? Focus : Footprints}>{task.context === "focus" ? "Focus" : "Anywhere"}</MetaChip>
          {done && (
            <MetaChip icon={Check} className="border-success/30 bg-success/10 text-success">
              Done
            </MetaChip>
          )}
        </div>
      </header>
      <div className={cn("mt-5 grid gap-5 sm:mt-6 sm:gap-6", aside && "lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start")}>
        {(intro || history.length > 0) && (
          <div className="grid min-w-0 gap-5 sm:gap-6 lg:col-start-1">
            {intro}
            {history.length > 0 && <CheckHistory items={history} timeZone={profile.timezone} />}
          </div>
        )}
        {aside && <aside className="grid min-w-0 gap-4 lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">{aside}</aside>}
        <div className="grid min-w-0 gap-5 sm:gap-6 lg:col-start-1">
          {history.length > 0 && body && <h2 className="text-[1.35rem] leading-tight font-medium tracking-tight">Rewrite and check again</h2>}
          {body}
        </div>
      </div>
    </PageShell>
  );
}
