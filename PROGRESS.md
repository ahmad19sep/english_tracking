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
