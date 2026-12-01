/** Word count the way a reader counts: tokens with at least one letter or digit. */
export function countWords(text: string): number {
  const m = text.trim().match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu);
  return m ? m.length : 0;
}

/** Words per minute from a transcript and the seconds spoken. */
export function wordsPerMinute(words: number, seconds: number): number | null {
  if (!seconds || seconds < 5 || words <= 0) return null;
  return Math.round((words / seconds) * 60 * 10) / 10;
}

/** Fill {{variables}}. Unknown variables are left visible so a missing value is easy to spot. */
export function fillTemplate(template: string, vars: Record<string, string | number | null | undefined>): string {
  return template.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (whole, key: string) => {
    const v = vars[key];
    return v == null ? whole : String(v);
  });
}

export function templateVariables(template: string): string[] {
  return [...new Set([...template.matchAll(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi)].map((m) => m[1]))];
}

// ---------------------------------------------------------------------------
// "Used in the wild": find deck phrases inside a saved text.
// ---------------------------------------------------------------------------

const PLACEHOLDERS = new Set([
  "sb", "sth", "somebody", "someone", "something", "sb's", "one's", "one", "your", "his", "her", "their",
  "my", "our", "its", "x", "y", "a/b", "...", "…", "etc",
]);
const IRREGULAR: Record<string, string[]> = {
  be: ["be", "is", "are", "was", "were", "been", "being", "am"],
  have: ["have", "has", "had", "having"],
  do: ["do", "does", "did", "done", "doing"],
  go: ["go", "goes", "went", "gone", "going"],
  come: ["come", "comes", "came", "coming"],
  take: ["take", "takes", "took", "taken", "taking"],
  make: ["make", "makes", "made", "making"],
  give: ["give", "gives", "gave", "given", "giving"],
  get: ["get", "gets", "got", "gotten", "getting"],
  keep: ["keep", "keeps", "kept", "keeping"],
  bring: ["bring", "brings", "brought", "bringing"],
  draw: ["draw", "draws", "drew", "drawn", "drawing"],
  hold: ["hold", "holds", "held", "holding"],
  meet: ["meet", "meets", "met", "meeting"],
  set: ["set", "sets", "setting"],
  put: ["put", "puts", "putting"],
  run: ["run", "runs", "ran", "running"],
  break: ["break", "breaks", "broke", "broken", "breaking"],
  fall: ["fall", "falls", "fell", "fallen", "falling"],
  rise: ["rise", "rises", "rose", "risen", "rising"],
  shed: ["shed", "sheds", "shedding"],
  stand: ["stand", "stands", "stood", "standing"],
  pay: ["pay", "pays", "paid", "paying"],
  lead: ["lead", "leads", "led", "leading"],
  catch: ["catch", "catches", "caught", "catching"],
  seek: ["seek", "seeks", "sought", "seeking"],
  strike: ["strike", "strikes", "struck", "striking"],
  pose: ["pose", "poses", "posed", "posing"],
  win: ["win", "wins", "won", "winning"],
  lose: ["lose", "loses", "lost", "losing"],
  find: ["find", "finds", "found", "finding"],
  think: ["think", "thinks", "thought", "thinking"],
  say: ["say", "says", "said", "saying"],
  tell: ["tell", "tells", "told", "telling"],
  speak: ["speak", "speaks", "spoke", "spoken", "speaking"],
  write: ["write", "writes", "wrote", "written", "writing"],
};

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** A forgiving pattern for one word: irregular forms, or the stem plus common endings. */
function wordPattern(w: string): string {
  const lower = w.toLowerCase();
  if (IRREGULAR[lower]) return `(?:${IRREGULAR[lower].map(escapeRe).join("|")})`;
  if (lower.length <= 3) return `${escapeRe(lower)}(?:s|es|ed|d|ing)?`;
  let stem = lower;
  if (/ies$/.test(stem)) stem = stem.slice(0, -3) + "y";
  else if (/(e|y)$/.test(stem)) stem = stem.slice(0, -1);
  else if (/s$/.test(stem) && !/ss$/.test(stem)) stem = stem.slice(0, -1);
  return `${escapeRe(stem)}[a-z]{0,4}`;
}

export function phraseRegex(phrase: string): RegExp | null {
  const words = phrase
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .split(/[\s/]+/)
    .map((w) => w.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, ""))
    .filter(Boolean);
  const parts: string[] = [];
  for (const w of words) {
    if (PLACEHOLDERS.has(w)) {
      parts.push("(?:[\\w'’-]+\\s+){0,4}?");
      continue;
    }
    parts.push(`${wordPattern(w)}\\s+`);
  }
  if (parts.length === 0) return null;
  let src = parts.join("");
  src = src.replace(/\\s\+$/, "").replace(/\(\?:\[\\w'’-\]\+\\s\+\)\{0,4\}\?$/, "");
  if (!/[a-z]/.test(src)) return null;
  return new RegExp(`\\b${src}\\b`, "i");
}

/** Returns the ids of deck items whose phrase appears in the text. */
export function findUsedPhrases<T extends { id: string; phrase: string }>(text: string, items: T[]): T[] {
  const haystack = text.replace(/[’]/g, "'").replace(/\s+/g, " ");
  return items.filter((it) => {
    const re = phraseRegex(it.phrase);
    return re ? re.test(haystack) : false;
  });
}
