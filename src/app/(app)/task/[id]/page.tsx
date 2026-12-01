import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { weekStart } from "@/lib/domain/dates";
import { ArrowLeft, Lightbulb } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { OtherTask } from "./other-task";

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
      intro = (
        <div className="grid gap-3">
          <p className="text-muted-foreground">Improve your earlier text. Fix every mistake and use the feedback. Then check it again.</p>
          {first?.submission && (
            <details className="rounded-2xl border bg-card p-4" open>
              <summary className="tap flex cursor-pointer items-center font-medium">Your first version · {first.overall.toFixed(1)}</summary>
              <p className="mt-2 font-serif leading-7 whitespace-pre-wrap">{first.submission.text}</p>
              <p className="mt-3 text-sm whitespace-pre-wrap text-muted-foreground">{feedback}</p>
            </details>
          )}
        </div>
      );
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
          <div className="rounded-2xl border bg-card p-5">
            <p className="font-serif text-[17px] leading-7 whitespace-pre-wrap">{w.prompt}</p>
            <p className="mt-3 text-sm text-muted-foreground">
              {w.wordRange[0]}–{w.wordRange[1]} words{timeLimit ? ` · ${timeLimit} minutes` : " · no time limit"}
            </p>
          </div>
          {w.chart && <TaskChart chart={w.chart} />}
        </div>
      );
      aside = (
        <div className="rounded-2xl border bg-card p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Lightbulb className="size-4 text-flame-ink" aria-hidden /> Try to use
          </p>
          <ul className="mt-2 grid gap-1.5">
            {[...new Set(tryToUse)].map((ph) => (
              <li key={ph} className="rounded-lg bg-muted/50 px-3 py-1.5 text-sm">
                {ph}
              </li>
            ))}
          </ul>
          {deckPhrases.length >= 3 && <p className="mt-3 text-xs text-muted-foreground">Useful for this task: {w.usefulPhrases.join(" · ")}</p>}
        </div>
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
            <Link href={`/library/models/${model.id}`} className="rounded-2xl border bg-card p-4 outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50">
              <p className="text-sm font-medium">See a C2 model answer</p>
              <p className="mt-1 text-sm text-muted-foreground">Same type of task, with notes on why it works.</p>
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
    intro = (
      <div className="rounded-2xl border bg-card p-5">
        <p className="text-sm text-muted-foreground">{s.instructions}</p>
        {s.cueCard && (
          <div className="mt-3 rounded-xl border-2 border-dashed border-speaking/40 p-4">
            <p className="font-heading text-xl">{s.cueCard.topic}</p>
            <p className="mt-2 text-sm text-muted-foreground">You should say:</p>
            <ul className="mt-1 list-disc pl-5">
              {s.cueCard.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <p className="mt-1">{s.cueCard.closing}</p>
          </div>
        )}
        {s.type === "mock" && <p className="mt-4 text-sm font-medium">Part 1</p>}
        {s.questions.length > 0 && (
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {s.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        )}
        {s.followUp.length > 0 && (
          <>
            <p className="mt-4 text-sm font-medium">Part 3</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {s.followUp.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </>
        )}
        <p className="mt-4 text-sm text-muted-foreground">Useful: {s.usefulPhrases.join(" · ")}</p>
      </div>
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
      <div className="rounded-2xl border bg-card p-5">
        <p className="text-xs font-medium tracking-wide text-client-ink uppercase">
          {sc.situation.replaceAll("-", " ")} · {sc.difficulty}
        </p>
        <p className="mt-2 font-serif text-[17px] leading-7">{sc.context}</p>
        <p className="mt-3">
          <span className="font-medium">Your goal:</span> {sc.goal}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">The client:</span> {sc.clientPersonality}
        </p>
        <p className="mt-4 text-sm font-medium">Useful phrases</p>
        <ul className="mt-1 grid gap-1 sm:grid-cols-2">
          {sc.usefulPhrases.map((ph) => (
            <li key={ph} className="rounded-lg bg-muted/50 px-3 py-1.5 text-sm">
              {ph}
            </li>
          ))}
        </ul>
      </div>
    );
    body = <RoleplayTask taskId={task.id} defaultProvider={provider} baseVars={{ ...common, ...scenarioVars(sc) }} />;
  } else if (task.task_type === "real_work_check") {
    intro = <p className="text-muted-foreground">Paste a real message before you send it. You get a corrected, send-ready version first, then feedback and a bonus score.</p>;
    body = <RealWorkTask taskId={task.id} defaultProvider={provider} baseVars={common} />;
  } else if (task.task_type === "vocab_session") {
    const session = await getVocabSession(supabase, userId, {
      today: task.local_date,
      newPerDay: profile.new_items_per_day,
      stage: stages.writing.stage,
      quiz: !!meta.quiz,
    });
    intro = <p className="text-muted-foreground">Recall each phrase before you reveal it. Rate yourself honestly: the schedule depends on it.</p>;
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
    intro = <p className="text-muted-foreground">Your own mistakes come back until they stay fixed. Correct each sentence, then check.</p>;
    body = <MistakeReview taskId={task.id} cards={cards} alreadyDone={task.status === "done"} />;
  } else if (task.task_type === "grammar_unit") {
    const unit = task.content_id ? getGrammarUnit(task.content_id) : null;
    if (!unit) notFound();
    intro = <p className="text-muted-foreground">This week&apos;s unit, chosen from your most frequent mistakes. Read the rule, then answer 10 questions.</p>;
    body = <GrammarUnitView unit={unit} taskId={task.id} />;
  } else if (task.task_type === "reading" && task.content_id && getReading(task.content_id) && sp.external !== "1") {
    const article = getReading(task.content_id)!;
    const { data: logs } = await supabase.from("input_logs").select("minutes, quiz_correct, quiz_total").eq("task_id", task.id).order("created_at", { ascending: false }).limit(1);
    intro = (
      <p className="text-muted-foreground">
        {article.dek} <Link href={`/task/${task.id}?external=1`} className="underline underline-offset-4">Read something else instead</Link>
      </p>
    );
    body = <Reader article={article} taskId={task.id} logged={logs?.[0] ?? null} defaultProvider={provider} baseVars={common} />;
  } else if (task.task_type === "listening" && task.content_id && getListening(task.content_id) && sp.external !== "1") {
    const item = getListening(task.content_id)!;
    const { data: logs } = await supabase.from("input_logs").select("minutes, quiz_correct").eq("task_id", task.id).order("created_at", { ascending: false }).limit(1);
    intro = (
      <p className="text-muted-foreground">
        Listen first without the text. <Link href={`/task/${task.id}?external=1`} className="underline underline-offset-4">Use a real podcast instead</Link>
      </p>
    );
    body = <ListeningPlayer item={item} taskId={task.id} logged={logs?.[0] ?? null} />;
  } else if (task.task_type === "listening" || task.task_type === "reading") {
    const kind = task.task_type;
    const { data: logs } = await supabase.from("input_logs").select("*").eq("task_id", task.id).order("created_at", { ascending: false }).limit(1);
    const l = logs?.[0];
    intro = (
      <p className="text-muted-foreground">
        {kind === "listening" ? "Listen at native speed, without subtitles first." : "Read a long article for native readers."} Then log it and note three expressions.
      </p>
    );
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
  } else if (task.task_type === "accent_drill") {
    const unit = task.content_id ? getAccentUnit(task.content_id) : null;
    if (!unit) notFound();
    intro = <p className="text-muted-foreground">Sound of the week. Clear speech matters for IELTS; the American accent is your extra goal.</p>;
    body = <AccentDrill unit={unit} taskId={task.status === "done" ? null : task.id} estMinutes={task.est_minutes} />;
  } else {
    body = <OtherTask task={task} />;
  }

  return (
    <PageShell wide={!!aside}>
      <Link href="/today" className="tap -ml-2 inline-flex items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Today
      </Link>
      <header className="mt-2 flex items-start gap-3">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tr.soft)}>
          <Icon className={cn("size-5", tr.text)} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className={cn("text-sm font-medium", tr.text)}>
            {meta.label ?? tr.label} · {task.est_minutes} min
          </p>
          <h1 className="text-3xl leading-tight font-medium">{task.title}</h1>
        </div>
      </header>
      <div className={cn("mt-6 grid gap-6", aside && "lg:grid-cols-[1fr_300px]")}>
        <div className="grid min-w-0 gap-6">
          {intro}
          {history.length > 0 && <CheckHistory items={history} timeZone={profile.timezone} />}
          {history.length > 0 && body && <h2 className="text-xl font-medium">Rewrite and check again</h2>}
          {body}
        </div>
        {aside && <aside className="lg:sticky lg:top-6 lg:self-start">{aside}</aside>}
      </div>
    </PageShell>
  );
}
