# Ascend content

All learning content lives here as typed JSON. Only the learner's own data lives in Supabase.
Every file is an array of items validated by the Zod schemas in `src/content/schemas.ts`.

## Layout

```
content/
  prompts/                 AI checking prompt templates ({{variables}})
  packs/
    core/                  the v1 pack
      writing/stage-1.json … stage-4.json      WritingPrompt[]
      speaking/stage-1.json … stage-4.json     SpeakingPrompt[]
      vocab/*.json                              VocabItem[]
      grammar/*.json                            GrammarUnit[]
      accent/units.json                         AccentUnit[]
      client/phrases.json                       ClientPhrase[]
      client/scenarios.json                     ClientScenario[]
      reading/stage-1.json … stage-4.json        ReadingArticle[]
      sources.json                              Source[]
      tips.json                                 Tip[]
```

Check one file: `npx tsx scripts/check-content.ts <SchemaName> <file.json>`
Check everything: `npm test -- src/content`

## Adding a pack

1. Copy the folder structure of `packs/core` into `packs/<your-pack>` (any subset of files).
2. Use ids that no other pack uses (prefix them, e.g. `biz-w1-op-01`).
3. Register vocabulary and client phrases in `src/content/words.ts` and other files in `src/content/packs.ts`.
4. Run `npm test`. The content test rejects bad items and duplicate ids.

## Quality rules (apply to every item)

- **Original only.** IELTS-style, never copied from real past papers or published books.
- **American English** spelling and usage (color, organize, center, program, license as noun and verb, "on the weekend" is fine but prefer "on weekends", "in the hospital", etc.).
- **Correct and natural.** Check every item twice. No placeholders, no "TODO", no lorem ipsum.
- **Adult topics:** technology, business, education, society, environment, health, culture, client work and study.
- **Simple English in instructions and explanations** (the reader is a B2 learner). Short sentences, common words.
- The learner is Ahmad, a professional who deals with international clients by call, chat, email and proposals.
  He is moving from B2 to C2. Do not use his name in content.
- Never use the curly quotes inside JSON strings when a straight apostrophe works. Use straight `'` and `"` escaped as `\"`.

## Stages

| Stage | Moves the learner | Writing | Speaking |
|---|---|---|---|
| 1 Foundation | B2 → B2+ | 120–180 words, familiar topics, no timer | 1–2 minutes, familiar topics |
| 2 Range | B2+ → C1 | 180–250 words, opinions with reasons, client emails with a problem to solve | 2 minutes, opinions and stories |
| 3 Precision | C1 → C1+ | 250+ words, timed, abstract topics, tone control | 2–3 minutes, abstract discussion, difficult clients |
| 4 Mastery | C1+ → C2 | full exam conditions, nuanced argument, style | full mock interviews, negotiation, persuasion |
