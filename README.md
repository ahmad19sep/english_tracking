# Ascend

A personal English coach and tracker for one serious learner, from B2 to C2 (IELTS 8–9).

Each day the app tells you exactly what to do: write, speak, review phrases, listen, read. You do the work inside the app. When a task needs checking, the app builds a ready prompt, copies it and opens **ChatGPT or Claude** in a new tab. You paste the reply back, and the app saves your score, your mistakes and your progress, day by day.

**There is no AI inside the app.** No AI packages, no AI keys, no AI API calls. All content is written in advance, and every number comes from your own saved rows.

- **Stack:** Next.js 16 (App Router, TypeScript strict), Tailwind CSS 4, shadcn/ui, Recharts, Supabase (Postgres, Auth, Row Level Security), Zod, date-fns, Vitest, Playwright.
- **Runs free:** Supabase free plan and Vercel Hobby plan.
- **Your data is yours:** private by default, exportable as JSON and CSV (Me → Your data), deletable.

---

## 1. Local setup

You need [Node.js 20 or later](https://nodejs.org) and [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for the local database).

```bash
git clone <your repo url> ascend
cd ascend
npm install
npx supabase start          # starts a local Supabase in Docker and applies the migrations
cp .env.example .env.local  # then paste the two values printed by the command above
npm run dev                 # open http://localhost:3000
```

`npx supabase start` prints `API_URL` and `PUBLISHABLE_KEY`. Put them in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Local email (magic links, password resets) is caught by Mailpit at http://127.0.0.1:54324.

To see the charts with data: **Me → Sample data → Load 30 days** (development only). **Clear** removes only the sample rows.

## 2. Environment variables

| Name | Where to find it | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API → Project URL | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → Publishable key | No (safe in the browser; RLS protects the data) |
| `NEXT_PUBLIC_ENABLE_SAMPLE_DATA` | Optional. `true` shows the sample-data tools in production. Leave it unset. | No |

Never put a **secret** key (`sb_secret_...` or `service_role`) in this app or in git. The app does not need one.

## 3. Database setup (Supabase cloud)

1. Go to https://supabase.com/dashboard and click **New project**. Choose a name, a strong database password and the region closest to you. Wait until it is ready.
2. In your terminal, link the project and push the migrations:
   ```bash
   npx supabase login                       # opens the browser once
   npx supabase link --project-ref <ref>    # <ref> is in the project URL: https://<ref>.supabase.co
   npx supabase db push                     # applies everything in supabase/migrations
   ```
   No terminal? Open **SQL Editor** in the dashboard and run each file in `supabase/migrations/` in name order.
3. **Authentication → URL Configuration:**
   - **Site URL:** your Vercel URL, for example `https://ascend-yourname.vercel.app`
   - **Redirect URLs:** add `https://ascend-yourname.vercel.app/**` and `http://localhost:3000/**`
4. **Authentication → Sign In / Providers → Email:** keep Email enabled. "Confirm email" can stay on; the sign-up screen tells the learner to check their inbox.
5. Optional, better magic links across devices: in **Authentication → Email Templates → Magic Link**, change the link to
   `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/today`.
   The app already handles both link styles.
6. Copy the **Project URL** and the **Publishable key** for the next step.

To regenerate the TypeScript types after a schema change: `npm run db:types` (local) or `npx supabase gen types typescript --project-id <ref> > src/lib/supabase/database.types.ts`.

## 4. Deploy to Vercel

1. Create a GitHub repository and push this code:
   ```bash
   git remote add origin https://github.com/<you>/ascend.git
   git push -u origin main
   ```
2. Go to https://vercel.com/new, sign in with GitHub, and **Import** the repository. The framework is detected as Next.js; keep the defaults.
3. Before you click **Deploy**, open **Environment Variables** and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Production, Preview and Development).
4. Click **Deploy**. When it finishes, copy the URL (for example `https://ascend-yourname.vercel.app`).
5. Back in Supabase, add that URL to **Site URL** and **Redirect URLs** (step 3.3 above).
6. Open the URL on your phone and choose **Add to Home Screen** (iOS: Share → Add to Home Screen; Android: menu → Install app).

Smoke test the live site (uses an account you already confirmed):

```bash
E2E_BASE_URL=https://ascend-yourname.vercel.app E2E_EMAIL=you@example.com E2E_PASSWORD=... npx playwright test smoke
```

## 5. Tests

```bash
npm run typecheck   # next typegen + tsc
npm run lint
npm test            # unit + content tests (Vitest)
npx playwright test # end-to-end tests against the local stack (starts `npm run dev` if needed)
```

On Windows, run Vitest from PowerShell or a path with an uppercase drive letter (`D:\…`); see `DECISIONS.md` D-003.

The unit tests cover the plan generator (including 12 weeks without a repeated prompt on the real content), streaks and time zones, the SM-2 scheduler, the RESULT parser (17 messy replies and one real Claude reply), the score scale, IELTS band rounding (the ielts.org examples), the stage move-up rule, and Words & Phrases catalog filtering. The end-to-end tests cover sign-up and onboarding, both check paths, the Mistake Bank, vocabulary sessions, the searchable Words & Phrases browser and Learn-now flow, input logs, the Library, the IELTS log, Progress numbers on sample data, Row Level Security between two users, and an accessibility scan of every screen in both themes.

## 6. Adding a content pack

All learning content is typed JSON under `content/`. See `content/README.md` for the layout and quality rules.

1. Create `content/packs/<your-pack>/` with any of the core files (writing, speaking, vocab, grammar, accent, client, sources, tips).
2. Give every item an id that no other pack uses (for example prefix `biz-`).
3. Register vocabulary and client phrases in `src/content/words.ts` and other files in `src/content/packs.ts`.
4. Check them: `npx tsx scripts/check-content.ts WritingPrompt content/packs/<your-pack>/writing/*.json`, then `npm test`.

The checking-prompt templates live in `content/prompts/index.ts`. They use `{{variables}}`; the Library shows each one with a Copy button.

## 7. Changing the app name

Edit one line in `src/config/app.ts`:

```ts
export const APP_NAME = "Ascend";
```

The UI, the manifest and the RESULT block marker (`===<NAME> RESULT===`) all follow it. The parser accepts any `=== … RESULT ===` marker, so old replies still paste correctly. To change the icons, edit the colors in `scripts/make-icons.mts` and run `npx tsx scripts/make-icons.mts`.

## 8. Project map

```
content/                 seed content (JSON packs) and prompt templates
supabase/migrations/     schema, RLS, views, functions
src/app/                 routes: (auth), onboarding, (app)/today, task/[id], progress, deck, words, library, me, journal, weekly, mistakes, ielts
src/lib/domain/          pure logic + unit tests (plan, streak, srs, parser, scale, ielts, stages, insights, progress)
src/lib/server/          data access (Supabase), plan saving, progress loading
src/components/          UI: check loop, task screens, charts
tests/e2e/               Playwright tests
DECISIONS.md             choices made where the brief was silent
PROGRESS.md              what was built in each phase
```
