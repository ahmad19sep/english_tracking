import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCENT, GRAMMAR, PLAN_CONTENT, SOURCES, vocabTeachingOrder } from "@/content";
import type { MistakeCategory } from "@/content/schemas";
import { addDays, dayNumber, weekIndex, weekday, type LocalDate } from "@/lib/domain/dates";
import { generatePlan } from "@/lib/domain/plan";
import { schedule, newSrsState, type Rating, type SrsState } from "@/lib/domain/srs";
import type { Database } from "@/lib/supabase/database.types";
import type { Profile } from "./auth";

type DB = SupabaseClient<Database>;

/** Deterministic PRNG so the sample data (and its chart numbers) are the same every time. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MISTAKES: Array<{ category: MistakeCategory; wrong: string; right: string; why: string }> = [
  { category: "articles", wrong: "I went to market", right: "I went to the market", why: "A specific place needs 'the'." },
  { category: "articles", wrong: "in the nature", right: "in nature", why: "Nature in general takes no article." },
  { category: "prepositions", wrong: "discuss about the plan", right: "discuss the plan", why: "'Discuss' takes a direct object." },
  { category: "tense", wrong: "I am working here since 2019", right: "I have been working here since 2019", why: "Use the present perfect with 'since'." },
  { category: "collocation", wrong: "do a mistake", right: "make a mistake", why: "We make mistakes." },
  { category: "agreement", wrong: "the list of items are", right: "the list of items is", why: "The subject is 'list', singular." },
  { category: "word_choice", wrong: "than vs then", right: "then", why: "'Then' is about time; 'than' compares." },
  { category: "punctuation", wrong: "However the client", right: "However, the client", why: "Put a comma after 'However' at the start." },
];

const SAMPLE_TEXT =
  "Remote work has changed how teams communicate. In my opinion, it brings more freedom, but it also requires clear rules. For example, my team agreed on core hours and short written updates, which helped us meet every deadline last quarter.";

const DAYS = 30;
const MISSED = new Set([5, 12, 13, 22]); // days (0-based from the oldest) with no plan at all

export async function loadSample(supabase: DB, userId: string, profile: Profile, today: LocalDate) {
  const rnd = mulberry32(42);
  const first = addDays(today, -DAYS);
  const originalStart = profile.start_date ?? today;
  const start = originalStart < first ? originalStart : first;
  if (start !== originalStart) await supabase.from("profiles").update({ start_date: start }).eq("user_id", userId);

  const { data: existing } = await supabase.from("daily_plans").select("local_date").eq("user_id", userId).gte("local_date", first).lt("local_date", today);
  const taken = new Set((existing ?? []).map((e) => e.local_date));

  // Stage history: started at stage 1 at the sample start.
  await supabase.from("track_stages").insert([
    { user_id: userId, track: "writing", stage: 1, since_date: start, reason: "start", is_sample: true },
    { user_id: userId, track: "speaking", stage: 1, since_date: start, reason: "start", is_sample: true },
  ]);

  const used = new Set<string>();
  const vocabOrder = vocabTeachingOrder(1);
  const { data: haveCards } = await supabase.from("vocab_cards").select("content_id").eq("user_id", userId);
  const haveIds = new Set((haveCards ?? []).map((c) => c.content_id));
  const vocabQueue = vocabOrder.filter((v) => !haveIds.has(v.id));
  const cards: Array<{ id: string; introduced: LocalDate; state: SrsState }> = [];
  const reviewRows: Database["public"]["Tables"]["review_log"]["Insert"][] = [];

  let checkIndex = 0;
  for (let i = 0; i < DAYS; i++) {
    const date = addDays(first, i);
    if (MISSED.has(i) || taken.has(date)) continue;
    const plan = generatePlan({
      date,
      dayNumber: dayNumber(start, date),
      weekIndex: weekIndex(start, date),
      profile: { daily_minutes: profile.daily_minutes, rest_weekday: profile.rest_weekday, accent_enabled: profile.accent_enabled, ielts_module: profile.ielts_module as "academic" },
      stages: { writing: 1, speaking: 1 },
      used,
      hasMistakesToReview: i > 2,
      grammarUnitId: GRAMMAR[weekIndex(start, date) % GRAMMAR.length].id,
      accentUnitId: ACCENT[weekIndex(start, date) % ACCENT.length].id,
      rewriteSource: null,
      content: PLAN_CONTENT,
    });
    const { data: planRow } = await supabase
      .from("daily_plans")
      .insert({ user_id: userId, local_date: date, day_number: dayNumber(start, date), planned_minutes: plan.plannedMinutes, is_rest_day: plan.isRestDay, meta: { sample: true } as never, is_sample: true })
      .select("id")
      .single();
    if (!planRow) continue;

    // About 85% of tasks done on a normal day; a couple of light days.
    const light = i === 9 || i === 18;
    const taskRows = plan.tasks.map((t) => {
      const done = plan.isRestDay ? rnd() < 0.7 : light ? t.sort_order < 2 : rnd() < 0.87;
      const minutes = done ? Math.max(1, Math.round(t.est_minutes * (0.8 + rnd() * 0.45))) : 0;
      if (done && t.content_id) used.add(t.content_id);
      return {
        user_id: userId,
        plan_id: planRow.id,
        local_date: date,
        track: t.track,
        task_type: t.task_type,
        content_id: t.content_id,
        title: t.title,
        context: t.context,
        est_minutes: t.est_minutes,
        sort_order: t.sort_order,
        meta: t.meta as never,
        status: done ? "done" : "todo",
        minutes_spent: minutes,
        completed_at: done ? `${date}T12:00:00Z` : null,
        is_sample: true,
      };
    });
    const { data: inserted } = await supabase.from("tasks").insert(taskRows).select("id, track, task_type, status, est_minutes, minutes_spent, title");

    for (const t of inserted ?? []) {
      if (t.status !== "done") continue;
      if (t.track === "writing" || t.track === "speaking" || t.track === "client") {
        // Upward trend: 5.5 → about 6.6 over 30 days, with noise; rounded to 0.5.
        const base = 5.4 + (i / DAYS) * 1.2 + (t.track === "speaking" ? -0.2 : t.track === "client" ? 0.2 : 0);
        const overall = Math.min(10, Math.max(0, Math.round((base + (rnd() - 0.5) * 1.2) * 2) / 2));
        const keys = t.track === "writing" ? ["task", "coherence", "vocabulary", "grammar"] : t.track === "speaking" ? ["fluency", "vocabulary", "grammar"] : ["clarity", "tone", "vocabulary", "grammar"];
        const criteria = Object.fromEntries(keys.map((k) => [k, Math.min(10, Math.max(0, Math.round((overall + (k === "grammar" ? -0.6 : k === "vocabulary" ? 0.3 : 0) + (rnd() - 0.5)) * 2) / 2))]));
        const seconds = 120 + Math.round(rnd() * 60);
        const wpm = t.track === "speaking" ? Math.round(104 + (i / DAYS) * 24 + (rnd() - 0.5) * 10) : null;
        const { data: sub } = await supabase
          .from("submissions")
          .insert({
            user_id: userId,
            task_id: t.id,
            local_date: date,
            kind: t.track === "writing" ? "writing" : t.track === "speaking" ? "speaking" : "roleplay",
            text: SAMPLE_TEXT,
            word_count: 41,
            duration_seconds: t.track === "speaking" ? seconds : null,
            wpm,
            is_sample: true,
          })
          .select("id")
          .single();
        const { data: chk } = await supabase
          .from("checks")
          .insert({
            user_id: userId,
            submission_id: sub!.id,
            task_id: t.id,
            track: t.track,
            local_date: date,
            is_first: true,
            provider: checkIndex % 3 === 0 ? "claude" : "chatgpt",
            overall,
            criteria: criteria as never,
            ielts_band: Math.round((overall * 0.75 + 1.25) * 2) / 2,
            cefr: overall >= 7 ? "C1" : overall >= 6 ? "B2+" : "B2",
            focus_next: "Check every singular noun for an article.",
            stage: 1,
            is_sample: true,
          })
          .select("id")
          .single();
        await supabase.from("tasks").update({ score: overall }).eq("id", t.id);
        // 1–3 mistakes per check, weighted toward articles and prepositions.
        const n = 1 + Math.floor(rnd() * 3);
        for (let k = 0; k < n; k++) {
          const m = MISTAKES[Math.min(MISTAKES.length - 1, Math.floor(rnd() * rnd() * MISTAKES.length))];
          const key = `${m.category}|${m.wrong.toLowerCase()}|sample`;
          const { data: mk } = await supabase.from("mistakes").select("id, occurrences").eq("user_id", userId).eq("key", key).maybeSingle();
          let mistakeId = mk?.id;
          if (mk) await supabase.from("mistakes").update({ occurrences: mk.occurrences + 1, last_seen: date }).eq("id", mk.id);
          else {
            const { data: created } = await supabase
              .from("mistakes")
              .insert({ user_id: userId, key, check_id: chk!.id, category: m.category, wrong: m.wrong, right: m.right, why: m.why, first_seen: date, last_seen: date, is_sample: true })
              .select("id")
              .single();
            mistakeId = created!.id;
          }
          await supabase.from("mistake_events").insert({ user_id: userId, mistake_id: mistakeId!, check_id: chk!.id, local_date: date, category: m.category, is_sample: true });
        }
        checkIndex++;
      } else if (t.track === "listening" || t.track === "reading") {
        const src = SOURCES[Math.floor(rnd() * SOURCES.length)];
        await supabase.from("input_logs").insert({ user_id: userId, task_id: t.id, local_date: date, kind: t.track, title: `${src.name}: sample session`, url: src.url, source_id: src.id, minutes: t.minutes_spent, noticed: [], is_sample: true });
      } else if (t.track === "grammar") {
        const correct = 5 + Math.floor(rnd() * 5);
        await supabase.from("grammar_attempts").insert({ user_id: userId, task_id: t.id, unit_id: GRAMMAR[0].id, local_date: date, correct, total: 10, is_sample: true });
        await supabase.from("tasks").update({ score: correct }).eq("id", t.id);
      } else if (t.track === "vocabulary") {
        // Review due cards, then introduce 10 new ones.
        for (const c of cards) {
          if (!c.state.due_date || c.state.due_date > date) continue;
          const r: Rating = rnd() < 0.15 ? "again" : rnd() < 0.2 ? "hard" : rnd() < 0.85 ? "good" : "easy";
          c.state = schedule(c.state, r, date);
          reviewRows.push({ user_id: userId, kind: "vocab", card_id: c.id, rating: r, correct: r !== "again", local_date: date, reviewed_at: `${date}T12:00:00Z`, is_sample: true });
        }
        const batch = vocabQueue.splice(0, 10);
        if (batch.length) {
          const { data: newCards } = await supabase
            .from("vocab_cards")
            .insert(batch.map((v) => ({ user_id: userId, source: "seed", content_id: v.id, phrase: v.phrase, meaning: v.meaning, example: v.examples[0], collocations: v.collocations, tags: [v.category, ...v.tags], introduced_date: date, used_count: rnd() < 0.1 ? 1 : 0, is_sample: true })))
            .select("id");
          for (const c of newCards ?? []) {
            const r: Rating = rnd() < 0.2 ? "again" : "good";
            const state = schedule(newSrsState(), r, date);
            cards.push({ id: c.id, introduced: date, state });
            reviewRows.push({ user_id: userId, kind: "vocab", card_id: c.id, rating: r, correct: r !== "again", local_date: date, reviewed_at: `${date}T12:00:00Z`, is_sample: true });
          }
        }
      }
    }
  }

  if (cards.length) {
    for (let i = 0; i < cards.length; i += 500)
      await supabase.from("vocab_state").insert(cards.slice(i, i + 500).map((c) => ({ card_id: c.id, user_id: userId, ...c.state, is_sample: true })));
  }
  for (let i = 0; i < reviewRows.length; i += 500) await supabase.from("review_log").insert(reviewRows.slice(i, i + 500));

  // One mock test 10 days ago.
  await supabase.from("ielts_tests").insert({
    user_id: userId,
    local_date: addDays(today, -10),
    module: profile.ielts_module,
    listening_raw: 30,
    reading_raw: 28,
    listening_band: 7,
    reading_band: profile.ielts_module === "academic" ? 6.5 : 5.5,
    writing_band: 6,
    speaking_band: 6.5,
    overall: profile.ielts_module === "academic" ? 6.5 : 6.5,
    is_sample: true,
  });

  // Remember the real start date so Clear can restore it.
  await supabase.from("weekly_reviews").upsert(
    { user_id: userId, week_start: "1970-01-05", stats: { sampleOriginalStart: originalStart } as never, reflection: "sample marker", is_sample: true },
    { onConflict: "user_id,week_start" },
  );
  return { days: DAYS - MISSED.size, weekdayOfStart: weekday(first) };
}

const SAMPLE_TABLES = [
  "mistake_events",
  "review_log",
  "vocab_state",
  "mistakes",
  "checks",
  "submissions",
  "input_logs",
  "grammar_attempts",
  "ielts_tests",
  "vocab_cards",
  "tasks",
  "daily_plans",
  "track_stages",
] as const;

export async function clearSample(supabase: DB, userId: string) {
  const { data: marker } = await supabase.from("weekly_reviews").select("stats").eq("user_id", userId).eq("week_start", "1970-01-05").maybeSingle();
  const original = (marker?.stats as { sampleOriginalStart?: string } | null)?.sampleOriginalStart;
  for (const t of SAMPLE_TABLES) await supabase.from(t).delete().eq("user_id", userId).eq("is_sample", true);
  await supabase.from("weekly_reviews").delete().eq("user_id", userId).eq("is_sample", true);
  if (original) await supabase.from("profiles").update({ start_date: original }).eq("user_id", userId);
}
