/**
 * Validate one content file against a schema.
 * Usage: npx tsx scripts/check-content.ts <SchemaName> <file.json> [more files...]
 * SchemaName: WritingPrompt | SpeakingPrompt | VocabItem | GrammarUnit | AccentUnit |
 *             ClientPhrase | ClientScenario | ReadingArticle | ListeningItem | SentencePattern | ModelAnswer | Source | Tip
 */
import { readFileSync } from "node:fs";
import { z } from "zod";
import * as S from "../src/content/schemas";

const [schemaName, ...files] = process.argv.slice(2);
const schemas: Record<string, z.ZodType> = {
  WritingPrompt: S.WritingPrompt,
  SpeakingPrompt: S.SpeakingPrompt,
  VocabItem: S.VocabItem,
  GrammarUnit: S.GrammarUnit,
  AccentUnit: S.AccentUnit,
  ClientPhrase: S.ClientPhrase,
  ClientScenario: S.ClientScenario,
  ReadingArticle: S.ReadingArticle,
  ListeningItem: S.ListeningItem,
  SentencePattern: S.SentencePattern,
  ModelAnswer: S.ModelAnswer,
  Source: S.Source,
  Tip: S.Tip,
  Lesson: S.Lesson,
};
const schema = schemas[schemaName ?? ""];
if (!schema || files.length === 0) {
  console.error(`Usage: npx tsx scripts/check-content.ts <${Object.keys(schemas).join("|")}> <file.json>...`);
  process.exit(2);
}

let failed = 0;
const ids = new Map<string, string>();
const phrases = new Map<string, string>();
for (const file of files) {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    console.error(`✗ ${file}: invalid JSON: ${(e as Error).message}`);
    failed++;
    continue;
  }
  if (!Array.isArray(data)) {
    console.error(`✗ ${file}: top level must be an array`);
    failed++;
    continue;
  }
  data.forEach((item, i) => {
    const r = schema.safeParse(item);
    const id = (item as { id?: string })?.id ?? `#${i}`;
    if (!r.success) {
      failed++;
      console.error(`✗ ${file} [${id}]: ${r.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`);
    }
    if (ids.has(id)) {
      failed++;
      console.error(`✗ duplicate id ${id} (${file} and ${ids.get(id)})`);
    }
    ids.set(id, file);
    const phrase = (item as { phrase?: string })?.phrase;
    if (schemaName === "VocabItem" && phrase) {
      const key = phrase.toLowerCase().replace(/[^a-z ]/g, "").trim();
      if (phrases.has(key)) {
        failed++;
        console.error(`✗ duplicate phrase "${phrase}" (${id} and ${phrases.get(key)})`);
      }
      phrases.set(key, id);
    }
    if (schemaName === "Lesson" && r.success) {
      const lesson = r.data as S.Lesson;
      const sourceIds = new Set((JSON.parse(readFileSync("content/packs/core/sources.json", "utf8")) as Array<{ id: string }>).map((s) => s.id));
      for (const res of lesson.resources) {
        if (res.type === "source" && !sourceIds.has(res.id)) {
          failed++;
          console.error(`✗ ${file} [${id}]: unknown source id ${res.id}`);
        }
      }
      // A gap answer must not already sit in its own prompt, and the ____ must be there once.
      for (const it of [...lesson.practice, ...lesson.exit]) {
        if ((it.kind === "gap" || it.kind === "mc") && it.prompt.split("____").length !== 2) {
          failed++;
          console.error(`✗ ${file} [${id}/${it.id}]: prompt needs exactly one ____`);
        }
        if (it.kind === "correct" && it.prompt.trim().toLowerCase() === it.answer.trim().toLowerCase()) {
          failed++;
          console.error(`✗ ${file} [${id}/${it.id}]: "correct" item prompt already equals the answer`);
        }
      }
    }
    const text = JSON.stringify(item);
    if (/[‘’“”]/.test(text)) {
      failed++;
      console.error(`✗ ${file} [${id}]: uses curly quotes; use straight quotes`);
    }
    if (/\b(colour|favour|organis(e|ed|es|ing|ation)|realis(e|ed|es|ing|ation)|centre|behaviour|analys(e|ing)\b|programme|licence|travell)/i.test(text)) {
      failed++;
      console.error(`✗ ${file} [${id}]: British spelling found`);
    }
  });
  console.log(`${file}: ${data.length} items checked`);
}
if (failed) {
  console.error(`\n${failed} problem(s) found.`);
  process.exit(1);
}
console.log("All good.");
