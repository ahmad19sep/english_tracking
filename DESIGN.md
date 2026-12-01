# Ascend design guide (v2)

The look: **a well-made study notebook crossed with a fitness tracker.** Calm paper and deep ink, one flame accent for progress, a hue per track. Premium, adult, focused. Never a childish game, never a default template.

The reference implementation is the **Today** screen (`src/app/(app)/today/`). When in doubt, match it.

## Principles

1. **One focal point per screen.** A hero panel, a feature card or one clear primary action. Everything else is quieter.
2. **Depth, not decoration.** Surfaces sit on a softly lit page. Use the elevation tokens; no hard borders stacked on borders, no gradients that carry no meaning.
3. **Color means something.** Flame = progress and the primary celebratory accent. Each track owns one hue (Writing indigo, Speaking coral, Vocabulary emerald, Listening sky, Reading violet, Grammar amber, Client teal, Accent pink). Do not use a track hue for another track's content.
4. **Type does the work.** Fraunces (serif) for headings and big numbers, Geist for interface. Big confident numerals. Generous line height for reading and writing.
5. **Honest voice.** "Day 12. Two tasks left." Never "You're amazing!". Short sentences, common words, American spelling (the reader is a B2 learner).
6. **Phone first.** Every screen works one-handed at 360 px. Tap targets 44 px or more (`.tap`). Desktop gets a wider layout of the same screen.

## Tokens and utilities (`src/app/globals.css`)

| Use | Class | Notes |
|---|---|---|
| Standard card | `surface` | radius, border, card background, soft shadow |
| Floating card | `surface-raised` | larger radius and shadow; for the one feature card of a screen |
| Hero panel | `hero` | deep ink gradient with contour lines and a flame glow. Text is `text-hero-foreground`; secondary text `text-hero-muted`. Same in light and dark. **At most one per screen.** |
| Track-tinted card | `tint` + `style={{ "--tint": "var(--writing)" }}` | soft gradient and border in that hue. For "up next", feature tiles, callouts |
| Icon tile | `tint-icon size-12` (+ `--tint`) | put a lucide icon inside with the track's `-ink` text color |
| Small caps label | `eyebrow` | above titles, in cards, section labels |
| Hover lift | `lift` | on every clickable card |
| Entrance | `rise`, or `stagger` on a parent | CSS only; reduced motion is handled globally |
| Progress bar | `<div class="meter"><div style="width:40%"/></div>` | flame gradient fill |
| Big numbers | `numeral` | serif, tabular |
| Text on a colored fill | `text-on-color` | dark ink for AA contrast on track hues and flame. **Never `text-white` on a track color.** |
| Shadows | `shadow-card`, `shadow-raised`, `shadow-float` | |
| Track colors | `bg-writing`, `text-writing-ink`, `bg-writing/12`, `var(--writing)` … | see `src/lib/tracks.ts` (`trackOf(track)` gives label, icon, classes and `cssVar`) |

Radii: cards `rounded-2xl`, feature cards and heroes `rounded-3xl`, controls `rounded-xl`, chips `rounded-full`.
Spacing: page padding comes from `PageShell`; sections `mt-8`; card padding `p-4` (phone) to `p-5`/`p-6`.

## Patterns

- **Page:** `PageShell` → `PageHeader` (eyebrow, title, subtitle, actions) → sections (`Section`). Screens with a strong identity replace the header with a `hero` panel.
- **Lists of things to open** (articles, units, words): cards in a 1-column (phone) / 2–3-column (desktop) grid, each `surface lift`, with a `tint-icon`, a title, one line of supporting text and small meta chips. Show progress where it exists (done check, "12/96", a `meter`).
- **Filters:** rounded-full chips in a horizontally scrolling row; the active chip is `bg-primary text-primary-foreground`.
- **Primary action:** one per view, `h-12`–`h-14 rounded-2xl`, full width on phones, within thumb reach.
- **Stats:** tiles with an `eyebrow` label and a `numeral` value; group 2–4 in a grid.
- **Empty states:** `EmptyState` (icon tile, one line of what this is, one line of what to do next, optional action).
- **Feedback:** correct = `text-success`/`bg-success/10` with a check icon; wrong = `text-destructive` with an X icon. Never color alone.
- **Reading and writing areas:** serif, 17–18 px, line height 1.7–1.8, max width about 68ch.
- **Charts:** see `src/components/charts/charts.tsx` and DECISIONS D-023. Fixed track order, legend for 2+ series, table view, tooltips.

## Rules that must not break

- WCAG AA contrast in **both** themes; the axe scan (`tests/e2e/a11y.spec.ts`) must stay at zero violations.
- Keep every accessible name, label and visible text that the end-to-end tests use (`tests/e2e/*.spec.ts`). Restyle freely; do not rename buttons, headings or labels without updating the tests.
- No horizontal scrolling at 360 px (except deliberate chip rows).
- Motion is small and purposeful; respect `prefers-reduced-motion` (already global for CSS; use `useReducedMotion` with Motion).
- No AI inside the app. No new dependencies without a strong reason. No images from the network; draw with CSS/SVG.
- Server Components by default; add `"use client"` only where interaction needs it.
