import { z } from "zod";
import { MISTAKE_CATEGORIES, type MistakeCategory } from "@/content/schemas";
import { normalizeScore } from "./scale";

/**
 * Parses the RESULT block that the external AI prints at the end of its reply.
 * Lenient by design: code fences, smart quotes, markdown escapes, text around the block,
 * numbers sent as strings, and missing optional fields are all accepted.
 */

export type ParsedMistake = { category: MistakeCategory; wrong: string; right: string; why: string };
export type ParsedUpgrade = { from: string; to: string };
export type ParsedResult = {
  overall: number;
  criteria: Record<string, number>;
  /** IELTS band per criterion (Task 1 / Task 2 checks only). */
  bands: Record<string, number>;
  ielts_band: number | null;
  cefr: string | null;
  mistakes: ParsedMistake[];
  upgrades: ParsedUpgrade[];
  focus_next: string | null;
};

export type ParseOutcome =
  | { ok: true; result: ParsedResult }
  | { ok: false; reason: string; prefillScore: number | null };

const START_RE = /=+\s*\**\s*[A-Z][A-Z0-9 _-]*\bRESULT\s*\**\s*=+/gi;
const END_RE = /=+\s*\**\s*END\s+RESULT\s*\**\s*=+/i;

const CATEGORY_SET = new Set<string>(MISTAKE_CATEGORIES);
const CATEGORY_ALIASES: Record<string, MistakeCategory> = {
  article: "articles",
  tenses: "tense",
  verb_tense: "tense",
  preposition: "prepositions",
  subject_verb_agreement: "agreement",
  "subject-verb_agreement": "agreement",
  vocabulary: "word_choice",
  lexical: "word_choice",
  collocations: "collocation",
  grammar: "sentence_structure",
  structure: "sentence_structure",
  syntax: "sentence_structure",
  cohesion: "linking",
  linkers: "linking",
  connectors: "linking",
  style: "register",
  tone: "register",
  formality: "register",
  capitalization: "punctuation",
  typo: "spelling",
  wordform: "word_form",
  word_formation: "word_form",
  wordorder: "word_order",
};

export function normalizeCategory(raw: unknown): MistakeCategory {
  const key = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s/]+/g, "_");
  if (CATEGORY_SET.has(key)) return key as MistakeCategory;
  return CATEGORY_ALIASES[key] ?? "other";
}

const num = z.preprocess((v) => {
  if (typeof v === "string") {
    const m = v.match(/-?\d+(?:[.,]\d+)?/);
    return m ? Number(m[0].replace(",", ".")) : undefined;
  }
  return v;
}, z.number().finite());

const str = z.preprocess((v) => (v == null ? undefined : typeof v === "string" ? v : String(v)), z.string());

const RawResult = z.object({
  v: z.unknown().optional(),
  overall: num,
  criteria: z.record(z.string(), z.unknown()).optional().catch(undefined),
  bands: z.record(z.string(), z.unknown()).optional().catch(undefined),
  ielts_band: num.optional().catch(undefined),
  cefr: str.optional().catch(undefined),
  mistakes: z.array(z.unknown()).optional().catch(undefined),
  upgrades: z.array(z.unknown()).optional().catch(undefined),
  focus_next: str.optional().catch(undefined),
});

/** Cleanup applied before JSON.parse when the raw text fails. */
function repairJson(s: string): string {
  return s
    .replace(/[“”„‟″]/g, '"')
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/ /g, " ")
    .replace(/\\_/g, "_")
    .replace(/\\\*/g, "*")
    .replace(/,\s*([}\]])/g, "$1"); // trailing commas
}

/** Extract the first balanced {...} object starting at or after `from`. */
function extractObject(s: string, from = 0): string | null {
  const start = s.indexOf("{", from);
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"' || c === "”") inStr = false;
      continue;
    }
    if (c === '"' || c === "“") inStr = true;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}

function tryParse(candidate: string): unknown {
  const attempts = [candidate, repairJson(candidate)];
  for (const a of attempts) {
    try {
      return JSON.parse(a);
    } catch {
      // next attempt
    }
  }
  // Last resort: smart quotes used as JSON delimiters AND inside strings. Swap to straight and retry.
  try {
    return JSON.parse(repairJson(candidate).replace(/'(\w)'/g, "$1"));
  } catch {
    return undefined;
  }
}

/** Candidate JSON snippets, most likely first (the LAST block in the text wins). */
function candidates(text: string): string[] {
  const out: string[] = [];
  const starts = [...text.matchAll(START_RE)]
    .filter((m) => !/END\s+RESULT/i.test(m[0]))
    .map((m) => (m.index ?? 0) + m[0].length);
  for (const pos of starts.reverse()) {
    const rest = text.slice(pos);
    const end = rest.search(END_RE);
    const block = end >= 0 ? rest.slice(0, end) : rest;
    const obj = extractObject(block);
    if (obj) out.push(obj);
  }
  // No markers: any object that mentions "overall", last one first.
  if (out.length === 0) {
    const objs: string[] = [];
    let i = 0;
    while (i < text.length) {
      const o = extractObject(text, i);
      if (!o) break;
      const at = text.indexOf(o, i);
      if (/["“]overall["”]\s*:/.test(o)) objs.push(o);
      i = at + Math.max(1, o.length);
    }
    out.push(...objs.reverse());
  }
  return out;
}

function cleanText(v: unknown): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : v == null ? "" : String(v).trim();
}

export function parseResult(text: string): ParseOutcome {
  if (!text || !text.trim()) return { ok: false, reason: "The reply is empty.", prefillScore: null };
  const normalized = text.replace(/\r\n/g, "\n").replace(/```[a-zA-Z]*\n?/g, "\n");

  for (const c of candidates(normalized)) {
    const data = tryParse(c);
    if (!data || typeof data !== "object") continue;
    const parsed = RawResult.safeParse(data);
    if (!parsed.success) continue;
    const r = parsed.data;
    const overall = normalizeScore(r.overall);
    if (overall == null) continue;

    const criteria: Record<string, number> = {};
    for (const [k, v] of Object.entries(r.criteria ?? {})) {
      const n = normalizeScore(typeof v === "string" ? (v.match(/-?\d+(?:[.,]\d+)?/)?.[0] ?? v) : v);
      if (n != null) criteria[k.trim().toLowerCase()] = n;
    }

    const bands: Record<string, number> = {};
    for (const [k, v] of Object.entries(r.bands ?? {})) {
      const n = Number(typeof v === "string" ? v.replace(",", ".") : v);
      if (Number.isFinite(n) && n > 0) bands[k.trim().toLowerCase()] = Math.min(9, Math.max(0, Math.round(n * 2) / 2));
    }

    const mistakes: ParsedMistake[] = [];
    for (const m of r.mistakes ?? []) {
      if (!m || typeof m !== "object") continue;
      const o = m as Record<string, unknown>;
      const wrong = cleanText(o.wrong ?? o.original ?? o.error);
      const right = cleanText(o.right ?? o.correct ?? o.correction ?? o.fix);
      if (!wrong || !right) continue;
      mistakes.push({ category: normalizeCategory(o.category ?? o.type), wrong, right, why: cleanText(o.why ?? o.rule ?? o.reason) });
    }

    const upgrades: ParsedUpgrade[] = [];
    for (const u of r.upgrades ?? []) {
      if (!u || typeof u !== "object") continue;
      const o = u as Record<string, unknown>;
      const from = cleanText(o.from ?? o.original);
      const to = cleanText(o.to ?? o.upgrade ?? o.better);
      if (from && to) upgrades.push({ from, to });
    }

    const band = r.ielts_band == null ? null : Math.min(9, Math.max(0, Math.round(r.ielts_band * 2) / 2));
    return {
      ok: true,
      result: {
        overall,
        criteria,
        bands,
        ielts_band: band === 0 && overall > 0 ? null : band,
        cefr: cleanText(r.cefr).toUpperCase() || null,
        mistakes,
        upgrades,
        focus_next: cleanText(r.focus_next) || null,
      },
    };
  }

  return { ok: false, reason: "No valid RESULT block found.", prefillScore: findScoreInText(text) };
}

/** Fallback: find an overall score in free text, e.g. "Overall: 6.5" or "6.5/10". */
export function findScoreInText(text: string): number | null {
  const patterns = [
    /overall(?:\s+score)?\s*[:=\-–—]?\s*\**\s*(\d{1,2}(?:[.,]\d)?)\s*(?:\/\s*10)?/i,
    /(\d{1,2}(?:[.,]\d)?)\s*\/\s*10\b/,
    /score\s*[:=\-–—]\s*\**\s*(\d{1,2}(?:[.,]\d)?)/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const n = normalizeScore(m[1]);
      if (n != null && Number(m[1].replace(",", ".")) <= 10) return n;
    }
  }
  return null;
}
