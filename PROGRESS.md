# Progress

## Phase 0: Plan ✅
Plan, assumptions and questions sent. Building with the brief's defaults.

## Phase 1: Foundation ✅
- Next.js 16 scaffold, design tokens (paper and ink themes, Fraunces and Geist, track hues, flame accent), core components.
- Supabase schema: 15 tables, RLS owner-only on all of them, sign-up trigger, progress views, `record_check` and `delete_my_account` functions. Generated TypeScript types.
- Auth: password, magic link, sign-up, password reset, `/auth/callback`, `proxy.ts` with `getClaims()`.
- Onboarding: 9 one-question screens; ends on day 1.
- Me: all settings, stage override, JSON/CSV export, delete account, sign out.

## Phase 2: Daily engine ✅ (core)
- Content schemas and the **full** seed content (ahead of plan): 320 writing, 240 speaking, 900 vocabulary, 24 grammar units, 16 accent units, 200 client phrases, 48 scenarios, 30 sources, 60 tips.
- Deterministic plan generator; plans are saved on first open and never change.
- Today screen: date, day number, streak flame, minutes ring, On the go switch, Watch out strip, task cards with optimistic ticks, phrase for clients, real-message shortcut, tomorrow preview.

## Tests
- 85 unit and content tests (scale, dates and time zones, streak, SM-2, RESULT parser with 16 messy replies, IELTS rounding, stage rule, plan generator, 12 weeks without repeats on real content).
- Playwright smoke: sign up → onboarding → day 1 baseline → On the go hides focus tasks.

## Phase 3: Output loop ✅
- 12 checking-prompt templates in `content/prompts/` on one skeleton (strict examiner, fixed 0–10 scale, RESULT block). Task 1/2 templates ask for official IELTS criteria bands; Task 1 includes the chart data as a table so the AI can check numbers.
- Check loop: Copy and open ChatGPT / Claude / Copy only, prompt preview, `?q=` prefill only under 1,500 encoded characters, clipboard fallback box with Select all.
- Paste path (RESULT parser → editable confirm screen) and by-hand path (0–10 stepper, optional sub-scores, notes).
- On save: one atomic RPC stores the check, marks the task done, merges mistakes into the Mistake Bank; upgrades become one-tap deck cards; score shown beside the rolling average; deck phrases found in the text are marked "used in the wild".
- Writing screen (prompt, word range, timer, try-to-use phrases, ruled editor, live word count, autosave, Recharts chart for Academic Task 1), rewrite screen (first version and feedback), speaking screen (cue card, prep timer and notes, MediaRecorder record/playback/download, live transcript via SpeechRecognition where it exists, dictation or paste, WPM, 4 pronunciation self-checks, voice-mode prompt), client role-play, real-message check.
- E2E: by-hand writing save in under a minute; paste path on speaking fills the Mistake Bank and adds an upgrade to the deck.

## Phase 4: Memory ✅
- Vocabulary: SM-2 scheduling (Again/Hard/Good/Easy with next-interval labels), due reviews first, then today's new items (own cards first, then seed items in teaching order), cloze fronts, full new-item card (simple meaning, American IPA, collocations, 2 examples, register, common mistake, browser text-to-speech), Saturday weekly quiz, "Use it" sentences with optional AI check.
- Deck: counts by state, search, filters (state, source, tag, used in the wild), add your own phrase, delete own cards.
- Mistake Bank: grouped by category with counts, active/fixed, last seen; each category opens its examples and matching grammar unit. Mistake review flashcards (yesterday's first); fixed after 3 correct in a row and 14 days unseen.
- Grammar units: lesson card, 10 auto-marked items (choice, gap, correction), score out of 10, saved to grammar_attempts.
- A real Claude reply to the writing prompt is kept as a parser fixture and parses fully.
- E2E: a full vocabulary session; mistakes from a check reach the Mistake Bank and next day's review.

## Phase 5: Input and extras ✅
- Listening and reading: recommended native sources (open in a new tab, stopwatch starts), or your own; stopwatch or manual minutes; "3 expressions I noticed" added to the deck in one tap; optional 3-sentence summary with optional AI check.
- Accent drill (when the track is on): how to make the sound, 12 words with browser speech and YouGlish links (pattern verified), minimal pairs, 5 shadowing sentences, record and compare, self-rating 1–5.
- Library: client phrases by situation (tone labels), 48 scenarios, 24 grammar units (practice outside the plan), 16 accent units, 30 sources, all 12 prompt templates with Copy.
- IELTS mock log: raw scores to bands with module-specific Reading tables (labeled approximate), Writing/Speaking prefilled from AI-checked bands, overall with the IELTS rounding rule (verified on ielts.org: 6.25→6.5, 3.875→4.0, 6.125→6.0).
- E2E: listening log, noticed expressions reach the deck, all Library tabs, a saved mock.

## Phase 6: Progress ✅
- Progress screen: level card (evidence level, B2→C2 bar, stages, "Move up?" offered only when the rule holds and re-checked on the server), score trends per track (dots = first checks, line = rolling score, stage markers, move-up and C2 lines; 30/90/all), sub-scores (last 30 days vs the 30 before, weakest marked), consistency heatmap, current/longest streak, active days this month, weekly minutes by track, journey hours with pace and projected finish ("at this pace"), vocabulary counts/learned per week/review accuracy, mistakes this month vs last and fixed count, speaking WPM, IELTS bands vs target. Every chart has tooltips, a legend for 2+ series and a table view.
- Chart palette validated with the dataviz validator (light and dark); dark fills adjusted (D-023).
- Weekly review: active vs planned days, minutes per track vs plan, average score per track and change, best piece, weakest sub-score, top 3 mistake categories with examples, vocabulary added and accuracy, 3-sentence reflection, next week's focus by rule (tip + grammar unit + nudge for the most-skipped track).
- Coach report: plain text from stored numbers, ending with the brief's request; on Progress and on the weekly review.
- Insights: 17 rules, at most one a day on Today.
- Journal: day-by-day timeline (missed days visible), day detail with every task, text, score and feedback, search across all past writing.
- Sample data tools (dev only): 30 deterministic days, all rows flagged `is_sample`; Clear removes only those and restores the start date.
- E2E: Progress numbers (rolling score, check count, journey hours) match independent queries on the 30-day sample data; coach report contains the same numbers.

## Phase 7: Finish and deploy ✅
- PWA: manifest (standalone, start at /today, maskable icon), icons rendered from the logo, service worker (cache-first static assets, network-first navigation, offline page; personal pages never cached). Verified against a production build: installable manifest, worker in control, offline page shown when the network drops.
- Accessibility: axe scan of every screen (public, app, every task type, Library tabs) in light and dark: 0 WCAG A/AA violations. Lighthouse (mobile, 360 px, signed in, production build): accessibility 100 and best practices 100 on all 12 audited screens. Text on colored fills uses one dark-ink utility.
- Row Level Security test: a second user reads nothing from any of the 15 tables or 4 views, cannot update, delete, insert as the first user, or call `record_check_v2` on their submission; signed-out requests see nothing.
- No-AI test: package.json has no AI package; the code calls no AI endpoint and reads no AI key.
- Content pass: fixed two grammar items flagged by review, two British usages in vocabulary.
- README with local setup, env vars, database, deploy, tests, content packs, renaming.
- Deployed to Vercel with a Supabase cloud project. The authenticated live smoke test still needs the cloud grants and Auth URL settings described in `HANDOFF.md`.

## Phase 8: In-app learning library ✅
- **Words & Phrases** (`/words`): 2,620 vocabulary items (1,020 core words with word families, synonyms and opposites; collocations; phrasal verbs; idioms; 300 IELTS topic words) plus 200 client phrases. Word of the day, lists with learned counts, CEFR levels, search and filters, full entry pages, American speech, YouGlish, **Learn now**.
- **Reading** (`/read`): 96 original articles (24 per stage). Reader with timer, tap-to-learn glossary, 5-question quiz, discussion prompts, noticed expressions, optional summary check.
- **Listening** (`/listen`): 64 dialogues and talks (16 per stage) spoken by the device's en-US voices; speed control, hidden transcript, line replay, quiz, dictation.
- **Sentence bank** (`/sentences`): 312 patterns in 24 functions, each with unscramble, gap and transform drills.
- **Model answers**: 20 C2 answers (5 writing types × 4 stages) with notes; linked from writing tasks after the first check.
- Plan: in-app reading Mon/Wed/Fri and listening Tue/Thu/Sat, never repeated; Library practice is logged as a bonus task so its minutes count.
- Every content file was written by one agent and reviewed by another (facts, English, answers, glossary links).

## Phase 9: UI v2 ⏳
- Foundation: elevation and ambient light tokens, hero ink panel, tinted cards, icon tiles, floating tab bar, grouped sidebar, page transitions, loading skeleton, `DESIGN.md`.
- Today redesigned (hero with day, ring, week strip, streak; "Up next" task cards).
- In progress: landing, auth and onboarding; task screens and the check loop; library, words and deck; reading, listening and sentences; progress and records; settings.

## Phase 10: The course (daily lesson + revision) ⏳
- 200-lesson syllabus, B2 to C2 over 40 weeks: a theme per week; grammar, client English, vocabulary, IELTS skills and natural speech every week.
- Each study day: revise the last lesson (phrase recall + its exit ticket + two items from a week earlier), then the next lesson (teaching, examples, typical mistakes, key phrases, 8 marked questions, "Use it" sentences with an optional AI check prompt, 3-question exit ticket, homework, outside resources). Saturday's template: weekly review lesson. A missed day never skips a lesson.
- `/course` shows how a day works, the next lesson and the full map; any lesson can be studied again.
- Lesson phrases go into the deck. Lesson minutes count in Progress (new chart series, palette re-validated).
