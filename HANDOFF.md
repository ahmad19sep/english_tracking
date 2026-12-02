# Handoff: Ascend (for Codex or any next developer)

Written 2026-12-01. Read this first, then `README.md`, `DECISIONS.md` and `PROGRESS.md`.

## 1. What this is

Ascend is a personal English coach and tracker for one learner (Ahmad), from B2 to C2 / IELTS 8–9. Each day the app sets tasks (writing, speaking, vocabulary, listening, reading, grammar, mistakes, client English, optional American accent). Writing and speaking are checked by an **external** AI: the app copies a ready prompt, opens ChatGPT or Claude, and parses the pasted reply (the `RESULT` block). **There must never be AI inside the app**: no AI SDKs, keys or API calls (a test enforces this).

- **Live:** https://ascend-nine-mocha.vercel.app (Vercel project `ascend`, auto-deploys on every push to `main`)
- **Repo:** https://github.com/ahmad19sep/english_tracking (branch `main`)
- **Database:** Supabase cloud project `obeoyqajkrzlzovbikyn`. Env vars are set in Vercel. Locally, `.env.local` points at the local Supabase in Docker.
- **Stack:** Next.js 16.4 (App Router, `src/proxy.ts`, Turbopack, `cacheComponents` off), React 19, TypeScript strict, Tailwind 4, shadcn/ui (restyled), Recharts, Motion, Supabase (`@supabase/ssr`, `getClaims()`, RLS), Zod 4, date-fns + @date-fns/tz, Vitest 4, Playwright.

## 2. Where things stand

All 7 build phases of the original brief are done, committed and deployed (see `PROGRESS.md`). After deployment, a live audit (11 agents, findings independently re-verified) found 10 issues. They are fixed and pushed (commit `e5bc826`): open redirect, cache headers on auth redirects, sign-up with an existing email, cross-device email links, streamed export, time zones in check history, versioned service worker, security headers.

### ⚠️ Blocking in production right now
1. **"Could not load your profile" / server error after sign-in.** The cloud project did not grant table access to the `authenticated` role (the local stack does, so tests passed). Fix: migration `supabase/migrations/20261201000200_explicit_grants.sql`. **It must be run once in the Supabase SQL Editor** (a copy is in the git-ignored `ascend-fix-grants.sql`). After that, sign-in should work. If it still fails, read the Vercel logs (`npx vercel logs --deployment ascend-nine-mocha.vercel.app --since 30m`). `getProfile` now logs the exact database error.
2. **Supabase Auth → URL Configuration:** Site URL must be `https://ascend-nine-mocha.vercel.app` (it defaulted to localhost, so the first confirmation link went to localhost). Redirect URLs: `https://ascend-nine-mocha.vercel.app/**`, `https://*-ahmadwork665-8154s-projects.vercel.app/**`, `http://localhost:3000/**`.

### Verified
- 118 unit and content tests, and 9 Playwright end-to-end tests (sign-up → onboarding → day 1, both check paths, Mistake Bank + next-day review, vocabulary session, Words & Phrases search + Learn now, input logs, Library, IELTS log, Progress numbers vs. database, Row Level Security between two users, accessibility scan of every screen in both themes).
- Lighthouse accessibility 100 on every screen; the PWA installs and works offline (also tested on the live URL).

### Not yet verified (needs a human or a real account)
- The live smoke test with a real, confirmed account: `E2E_BASE_URL=https://ascend-nine-mocha.vercel.app E2E_EMAIL=... E2E_PASSWORD=... npx playwright test smoke`.
- A real **ChatGPT** reply pasted into the app. A real Claude reply is a parser fixture (`tests/fixtures/claude-reply-writing.md`).
- Microphone recording on a real phone (MediaRecorder cannot be tested headless).

### Smaller items left (from the audit, all low)
- `/favicon.ico` and `/robots.txt` return 404 (the icon is served as `/icon.png` via metadata).
- RLS checks `user_id` only. A user could point their own rows at another user's parent row ids (they can never read them). Hardening: add `exists(...)` ownership checks in insert policies for `tasks.plan_id`, `submissions.task_id` and `checks.submission_id`.
- Public sign-up is open and shares Supabase's small email quota. Once the learner has an account, consider **Authentication → Sign In / Providers → disable new sign-ups**.
- Cross-device magic links: the default PKCE link only works in the browser that asked for it. The README explains how to switch the email template to `token_hash` (the callback route already supports both).
- Performance: unused JS in a shared chunk, render-blocking CSS (Lighthouse performance is fine but not perfect).

## 3. The in-app learning library (done) and the UI upgrade (in progress)

The learner asked for "a real app where phrases, words, sentences, articles, all the things I need" live inside the app, then for much more vocabulary, then for a far more attractive UI. Status:

| Area | Where | Content |
|---|---|---|
| Words & phrases | `/words`, `/words/[id]` | 2,620 vocabulary items (core words with families, collocations, phrasal verbs, idioms, IELTS topic words) + 200 client phrases |
| Reading | `/read`, and the daily reading task | 96 original articles (24 per stage) |
| Listening | `/listen`, and the daily listening task | 64 dialogues and talks, spoken by the device's en-US voices (clearly labeled as synthetic) |
| Sentence bank | `/sentences` | 312 patterns in 24 functions, with unscramble, gap and transform drills |
| Model answers | Library → Model answers | 20 C2 answers with notes |
| Also inside | Library | 24 grammar units, 16 accent units, 48 client scenarios, 320 writing and 240 speaking prompts, 30 outside sources, 60 tips |

- Schemas: `ReadingArticle`, `ListeningItem`, `SentencePattern`, `ModelAnswer` and the extended `VocabItem` (`kind`, `cefr`, `family`, `synonyms`, `opposites`) in `src/content/schemas.ts`. Register packs in `src/content/packs.ts`.
- Components: `src/components/library/` (reader, listening-player, quiz, sentence-drills, glossary-term, library-list). Pure helpers: `src/lib/domain/library.ts`, `src/lib/domain/word-catalog.ts`.
- Plan: in-app reading on Mon/Wed/Fri and in-app listening on Tue/Thu/Sat (`IN_APP_READING_DAYS`, `IN_APP_LISTENING_DAYS`, `pickUnread` in `src/lib/domain/plan.ts`); real sources on other days. Library practice outside the plan is saved as a done bonus task so its minutes count.
- Content workflow that worked well: one writer agent per file with a strict brief and the validator, then one independent reviewer agent per file (facts, English, answers, glossary links).
- **Cloud database:** migrations `20261201000200_explicit_grants.sql` and `20261202000000_input_quiz.sql` must be run in the Supabase SQL Editor. The git-ignored `ascend-update.sql` bundles both and is safe to run twice. Until then, sign-in fails ("Could not load your profile") and saving a reading or listening session fails.
- **UI v2:** read `DESIGN.md` before touching any screen. Today is the reference implementation. `tests/e2e/screens.spec.ts` takes screenshots of every screen (`SCREENS_DIR`, `SCREENS_ONLY`, `SCREENS_SCHEMES`, `SCREENS_SIZES`), and `A11Y_MATCH` limits the axe scan to matching URLs.
- If the dev server serves stale CSS after editing `globals.css`, restart `npm run dev`.

Ideas not built yet: recorded human audio for listening (needs real recordings), example audio per word, more articles per stage, a model answer for every prompt, and RLS hardening of parent-row references (see section 2).

**Content quality rules** (also in `content/README.md`): original only (never copied from real IELTS papers, books or dictionaries), American spelling and usage (`scripts/check-content.ts` flags British spelling and curly quotes), natural and correct, adult topics, simple English in instructions, no invented statistics presented as facts, no placeholders. Validate every file before committing.

## 3a. The course: a daily lesson with revision (D-028)

The learner asked for a teacher's structure: one lesson every study day, a clear day-by-day path to C2, and a revision of the previous day at the start.

- **Content:** `content/packs/core/lessons/`: `syllabus.json` (200 entries, week themes) and `weeks-NN-NN.json` (10 lessons each). Schema `Lesson` in `src/content/schemas.ts`; validate with `npx tsx scripts/check-content.ts Lesson <file>`. Register files in `src/content/packs.ts` (`lessons`, `syllabus`).
- **Logic:** `src/lib/domain/lessons.ts` (next lesson, what to revise, weekly review set, revision and review content, resource links) and the `lesson` slot in `allocateMinutes` / `generatePlan`. Server: `src/lib/server/lessons.ts`. Save: `src/app/(app)/lesson/actions.ts`.
- **Screens:** `/course` (day structure, next lesson, 40-week map), `/course/[id]` (any lesson outside the plan, saved as a bonus task), task types `lesson`, `revision`, `lesson_review` on `/task/[id]`. Components in `src/components/lesson/`. Today groups tasks into Revise, Learn, Practise, Read and listen, and offers the next lesson in a card when a plan was saved before the course existed.
- **Database:** `supabase/migrations/20261203000000_lessons.sql` (table `lesson_logs`, `lesson` added to the tasks track check). **Run it in the Supabase SQL Editor before deploying** (copy in the git-ignored `ascend-lessons.sql`, safe to run twice). Without it, saving a lesson fails and new plans fail to save their lesson tasks.
- **Tests:** `src/lib/domain/lessons.test.ts`, the lesson cases in `plan.test.ts`, `tests/e2e/lesson.spec.ts` (Lesson 1 end to end, then the next day's revision), and `lesson_logs` in the RLS test.

## 4. How to work in this repo

```bash
npm install
npx supabase start        # Docker; applies supabase/migrations
npm run dev               # http://localhost:3000 (Me → "Load 30 days" for sample data)
npm run typecheck && npm run lint
npm test                  # Vitest. On Windows run from PowerShell in D:\english_tracking (uppercase drive), see D-003
npx playwright test       # serial; reuses the dev server; needs local Supabase
npx tsx scripts/check-content.ts <SchemaName> <files...>
```

**Map:**
- `src/lib/domain/`: pure logic with unit tests (plan, streak, srs, result-parser, scale, ielts, stages, insights, progress, weekly, text, answers).
- `src/lib/server/`: data access (`auth.ts` = `getAuth`, `getProfile`, `requireLearner`; `plan.ts` = `ensurePlan`; `progress.ts`, `vocab.ts`, `coach.ts`, `sample-data.ts`).
- `src/app/(app)/`: screens (today, task/[id], progress, deck, library, mistakes, journal, weekly, ielts, me).
- `src/components/check/`: the AI check loop (`CheckFlow`, `ResultEditor`).
- `src/components/task/`: one component per task type.
- `content/prompts/index.ts`: the 12 checking-prompt templates.
- `supabase/migrations/`: schema, RLS, views, `record_check` / `record_check_v2` (atomic save of a check), `delete_my_account`, grants.

**Rules and gotchas:**
- Never add an AI package or call an AI API (`src/no-ai.test.ts`). Never commit secrets: GitHub push protection already blocked the local Supabase service key once. Tests read it at run time with `localServiceKey()` in `tests/e2e/helpers.ts`.
- A `"use server"` file may export only async functions. Route files may export only HTTP handlers and config.
- Pass `null`, never `undefined`, for RPC arguments. An omitted argument makes PostgREST miss the function signature.
- Every learner date is a local `yyyy-MM-dd` string computed with `localDateIn(profile.timezone)`. Never use the server's date.
- A saved daily plan never changes. Plans are created on first open (`ensurePlan`). Only the first check of a task counts in trends.
- Every data table has `is_sample`. The sample-data tools are development-only (`NEXT_PUBLIC_ENABLE_SAMPLE_DATA` unset in production).
- Chart colors: the track hues in a validated order (`CHART_TRACKS` in `src/components/charts/charts.tsx`, D-023). Every chart has a legend and a table view.
- UI copy: short sentences, common words, American spelling, honest tone ("Day 12. Two tasks left.", never "You're amazing!").
- After schema changes: add a new migration file (never edit applied ones), run `npx supabase migration up` locally and `npm run db:types`, and remember that the cloud project needs the same SQL (SQL Editor, or `npx supabase link` + `db push` after `npx supabase login`).
