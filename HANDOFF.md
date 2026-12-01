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
- 113 unit and content tests, and 9 Playwright end-to-end tests (sign-up → onboarding → day 1, both check paths, Mistake Bank + next-day review, vocabulary session, input logs, Library, IELTS log, Progress numbers vs. database, Row Level Security between two users, accessibility scan of every screen in both themes).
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

## 3. NEW PRIORITY from the learner: all learning material inside the app

> "I want a real app where phrases, words, sentences, articles, all the things I need for learning English, are present in the app."

### What is already inside the app (typed JSON under `content/packs/core/`)
| Content | Count | Where it shows today |
|---|---|---|
| Vocabulary (phrase, simple meaning, American IPA, 3–5 collocations, 2 examples, cloze sentence, register, common mistake, tags, stage) | 900 | Only in the daily vocabulary session and the **Deck**, and only after an item is introduced (10 a day). **The full list cannot be browsed yet.** |
| Client phrases (15 situations, tone, example) | 200 | Library → Client phrases; one a day on Today |
| Client scenarios | 48 | Library → Scenarios; Tuesday role-play |
| Writing prompts (5 types × 4 stages, charts for Task 1) | 320 | Daily writing task |
| Speaking prompts (Part 1/2/3, retell, mock × 4 stages) | 240 | Daily speaking task |
| Grammar units (rule, 3 examples, typical error, 10 auto-marked items) | 24 | Library → Grammar; weekly unit |
| Accent units (how-to, 12 words, 6 minimal pairs, 5 shadowing sentences) | 16 | Library → Accent guide; accent drill |
| Tips | 60 | Weekly review focus |
| Recommended sources (external links) | 30 | Listening/Reading tasks: **these open outside the app** |

### What is missing, the work to do next
Build these in order. Each needs a Zod schema in `src/content/schemas.ts`, JSON packs under `content/packs/core/`, an entry in `src/content/packs.ts`, a validator mapping in `scripts/check-content.ts`, and content tests in `src/content/content.test.ts`.

1. **Words & Phrases browser ("Dictionary")**, at `/words` or as a Library tab. Browse and search all 900 vocabulary items and 200 client phrases, without waiting for the SRS. Filters: category (general/academic/client), stage, topic tag, register. Item page: everything in the item, a play button (browser `speechSynthesis`, `en-US`), YouGlish link (`https://youglish.com/pronounce/<phrase>/english/us`, verified), and **"Learn now"**, which creates the `vocab_cards` + `vocab_state` rows so it enters the deck. No new content is needed; it all exists.
2. **In-app Reading library** (replaces the external link as the default reading task).
   - Schema `ReadingArticle`: `{ id, stage, topic, title, dek, body: string[] (paragraphs), wordCount, glossary: [{ phrase, meaning, vocabId? }], questions: [{ q, options[4], answer, explanation }] (5), discussion: string[3], usefulPhrases: string[5] }`.
   - Content: **at least 60 original articles** (15 per stage; stage 1 ≈ 500 words → stage 4 ≈ 1,200), adult topics (technology, work, client life, society, science, health, culture), American English, written for native-level readers (the brief requires native-level input). Glossary phrases should reuse vocabulary ids where possible.
   - Reader screen: comfortable serif reading view, tap a glossary phrase to see its meaning and "Learn now", a reading timer, 5 auto-marked comprehension questions (score out of 5), "3 expressions I noticed" (already exists in `InputTask`), an optional summary AI check (the `summary_check` template exists). Saving writes `input_logs` (+ `source_id = article id`) and marks the reading task done.
   - Plan generator (`src/lib/domain/plan.ts`): the reading task gets `content_id` = next unused article for the learner's stage (`pickNext`, the same no-repeat rule as prompts). Keep the external sources as an optional "Read something else" choice.
3. **In-app Listening** (honest limitation: there is no recorded human audio and no paid TTS. Use the browser's `speechSynthesis` with `en-US` voices).
   - Schema `ListeningItem`: dialogues (client calls, meetings, everyday) and monologues (short talks), `{ id, stage, kind: 'dialogue'|'talk', title, lines: [{ speaker, text }], glossary, questions (5), dictation: string[3] }`.
   - At least 40 items. Player: speed 0.8×/1×/1.2×, transcript hidden until revealed, line-by-line replay, a dictation exercise (type what you hear, auto-marked with `normalizeAnswer` from `src/lib/domain/answers.ts`), comprehension questions.
   - Keep the real podcasts (external) as the recommended native audio, and say clearly in the UI that in-app voices are synthetic.
4. **Sentence bank / Useful language.**
   - Schema `SentencePattern`: `{ id, function: 'opinion'|'agree'|'disagree'|'contrast'|'cause'|'result'|'example'|'hedging'|'emphasis'|'describe-data'|'process'|'compare'|'concede'|'conclude'|'email-open'|'email-request'|'email-close'|'call-phrases'..., pattern, examples: string[3], register, stage, note }`.
   - At least 300 patterns. A screen grouped by function, plus 3 drill types (auto-marked, no AI): **unscramble** (drag or tap the words into order), **gap fill**, and **transform** (rewrite to a more formal or more precise form, with listed accepted answers).
5. **Model answers.** For each writing type × stage (5 × 4 = 20), one original C2 model answer with short margin notes on why it works (structure, linking, collocations). Show it after a check, and in the Library.
6. Then add the new tracks' screens to the Library tabs and the bottom navigation where it makes sense (Words could replace or join Deck).

**Content quality rules** (from the brief; also in `content/README.md`): original only (never copied from real IELTS papers or books), American spelling and usage (`scripts/check-content.ts` flags British spelling and curly quotes), natural and correct, adult topics, simple English in instructions, no placeholders. Validate every file before committing.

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
