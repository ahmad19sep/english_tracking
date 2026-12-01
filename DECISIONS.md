# Decisions

Choices made where the brief was silent, or where it needed interpreting. Newest at the bottom.

| # | Decision | Why |
|---|---|---|
| D-001 | **npm**, Node 24, Next.js 16.4 (App Router, Turbopack), React 19.3, Tailwind 4, shadcn/ui (radix base), Zod 4, Vitest 4, Playwright. | Latest stable versions at build time. |
| D-002 | **`cacheComponents` is off.** create-next-app turns it on by default. | Every screen is per-user and reads the session. Cache Components would force Suspense boundaries around every page with no real speed gain for a one-person app. Plain dynamic rendering is simpler and safer. |
| D-003 | **Vitest 4, not 5.** Tests must run from PowerShell or a path with an uppercase drive letter (`D:\`). | Vitest 5.1 failed to find suites even for a trivial test. On Windows, a lowercase `d:` path loads the Vitest runner twice (the "failed to find the current suite" error). |
| D-004 | Local development uses the **Supabase CLI with Docker** (`npx supabase start`). | The whole schema, RLS and auth can be tested without a cloud project. The same migrations deploy to the cloud. |
| D-005 | **Track stages are a log** (`track_stages` rows), not one row per track. The latest row is the current stage. | Gives the stage-change markers on charts for free, and keeps history honest. |
| D-006 | Saving a check is **one Postgres function, `record_check`** (security invoker, so RLS still applies). | It computes `is_first`, marks the task done, and merges mistakes in one transaction. Nothing half-saves. |
| D-007 | **Mistakes merge on `category + normalized wrong text`.** Each occurrence is also logged in `mistake_events`. | "Merge duplicates, count occurrences" needs a stable key. The event log gives monthly counts by category. A mistake that comes back after being "fixed" becomes active again. |
| D-008 | Every data table has an **`is_sample`** flag. | "Clear sample data" deletes only sample rows, never real ones. |
| D-009 | **Starting stage comes from the self-reported level**: B1/B2 → 1, B2+ → 2, C1 → 3, C1+ → 4. | The brief sets stages by level. The day 1 baseline scores then show the real starting point on every chart. |
| D-010 | **Day number = calendar days since the start date + 1.** Missed days still count. | "Honest progress. Missed days stay visible." |
| D-011 | **Weeks run Monday to Sunday.** The weekly review covers that week. | Matches the weekly rhythm table (Mon … Sun). |
| D-012 | **Rest-day swap:** if the rest day is not Sunday, that weekday uses Sunday's plan (weekly review) and Sunday uses that weekday's plan. Day 1 is always a full baseline day, even on the rest weekday. | The brief says "swap that day's plan with Sunday's". |
| D-013 | **Minute budgets between presets are linearly interpolated**; above 120 the 120 preset scales up. Rounding drift goes to Writing, so the total always equals the budget. Slots under 3 minutes are dropped. | "Scale the minutes in proportion." |
| D-014 | **The "mistake review or grammar unit" slot:** Mondays are the grammar unit day. On any day with active mistakes, a mistake review opens the plan, with at least 3 minutes taken from the slot, then listening, reading or writing. When there are no mistakes yet, the slot goes to reading (or writing at low budgets). | "The next day opens with a 3-minute review" applies at every budget, including 30 and 60 minutes, where the table has no slot. |
| D-015 | **Tuesday's client role-play is scored in the Client English track** (clarity, tone, vocabulary, grammar). Client emails stay in the Writing track with the four writing criteria. | Keeps the Writing and Speaking rolling scores comparable. Client English keeps its own sub-scores. |
| D-016 | **Prompt order** is the content id order. A used prompt is one whose task is done. When a pool runs out, the least recently used prompt comes back. Client scenarios fall back to other stages' unused scenarios before repeating. | Deterministic, and "no prompt repeats until its pool is used up". |
| D-017 | **Seed content was written by parallel content agents** against shared Zod schemas, then validated by `scripts/check-content.ts` and the content test. Writing has 80 prompts per stage (more than 60), so 12 weeks at one stage never repeat. | The brief's minimum of 60 per stage cannot cover 12 weeks once Saturday mocks also draw from the Task 1 and Task 2 pools. |
| D-018 | **The vocabulary teaching order** interleaves 2 general : 1 academic : 1 client items, at the learner's writing stage first. | Every session mixes all three kinds. |
| D-019 | **Grammar unit of the week:** the most frequent mistake category of the previous week picks the unit (least recently studied among matching units). With no mistakes yet, units go in order. The choice is saved on that week's plans. | "The most frequent category of the week chooses next week's grammar unit." |
| D-020 | **Auth email links go to one `/auth/callback` route** that handles both the PKCE `code` and the `token_hash` flow. | Works with Supabase's default templates and with custom `token_hash` templates. |
| D-021 | **Writing and speaking tasks cannot be ticked done by hand.** They finish through a check (AI paste or by-hand score). | Every output task gets a score; the record stays honest. |
| D-022 | **Sources:** the British Council IELTS pages timed out from the build machine, so the official IELTS entries are ielts.org (2), IDP and Cambridge English. Three sites (NYT, The Atlantic, The Economist) block bots with 403 but are known to load in a browser. | "Every recommended source must exist today." |
