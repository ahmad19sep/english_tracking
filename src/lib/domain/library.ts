/** Pure helpers for the in-app library: reader glossary, quizzes, unscramble drills. */

export type Segment = { text: string; gloss?: number };

/**
 * Splits paragraphs into plain text and glossary hits. Each glossary phrase is marked once,
 * at its first occurrence in the article (case-insensitive, whole words, longest phrase first).
 */
export function markGlossary(paragraphs: string[], phrases: string[]): Segment[][] {
  const done = new Set<number>();
  // Longer phrases first, so "cost overrun" wins over "cost".
  const order = phrases.map((_, i) => i).sort((a, b) => phrases[b].length - phrases[a].length);
  return paragraphs.map((p) => {
    const hits: Array<{ start: number; end: number; gloss: number }> = [];
    order.forEach((gi) => {
      const phrase = phrases[gi];
      if (done.has(gi) || !phrase.trim()) return;
      // The first occurrence that does not overlap a phrase already marked.
      for (let from = 0; ; ) {
        const idx = findPhrase(p, phrase, from);
        if (idx < 0) return;
        const end = idx + phrase.length;
        if (!hits.some((h) => idx < h.end && end > h.start)) {
          hits.push({ start: idx, end, gloss: gi });
          done.add(gi);
          return;
        }
        from = idx + 1;
      }
    });
    hits.sort((a, b) => a.start - b.start);
    const out: Segment[] = [];
    let at = 0;
    for (const h of hits) {
      if (h.start > at) out.push({ text: p.slice(at, h.start) });
      out.push({ text: p.slice(h.start, h.end), gloss: h.gloss });
      at = h.end;
    }
    if (at < p.length) out.push({ text: p.slice(at) });
    return out;
  });
}

function findPhrase(text: string, phrase: string, start = 0): number {
  const lower = text.toLowerCase();
  const needle = phrase.toLowerCase();
  let from = start;
  while (from <= lower.length) {
    const i = lower.indexOf(needle, from);
    if (i < 0) return -1;
    const before = i === 0 ? " " : lower[i - 1];
    const after = lower[i + needle.length] ?? " ";
    const wordish = /[a-z0-9]/;
    // Prefer whole words; accept a hit inside a word only if the phrase itself starts/ends with a non-letter.
    if ((!wordish.test(before) || !wordish.test(needle[0])) && (!wordish.test(after) || !wordish.test(needle[needle.length - 1]))) return i;
    from = i + 1;
  }
  return -1;
}

/** Deterministic shuffle (by seed) that never returns the original order for 3+ words. */
export function shuffleWords(sentence: string, seed: string): string[] {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const out = [...words];
  for (let attempt = 0; attempt < 5; attempt++) {
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.length < 3 || out.join(" ") !== words.join(" ")) return out;
  }
  // Fallback: rotate by one.
  return [...words.slice(1), words[0]];
}

export function scoreQuiz(questions: Array<{ answer: string }>, chosen: Array<string | null>): number {
  return questions.reduce((n, q, i) => n + (chosen[i] === q.answer ? 1 : 0), 0);
}

/** Reading speed in words per minute, rounded; null when the time is too short to mean anything. */
export function readingWpm(words: number, seconds: number): number | null {
  if (seconds < 30 || words <= 0) return null;
  return Math.round((words / seconds) * 60);
}
