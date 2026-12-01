/** Normalizes a typed answer for auto-marking: case, apostrophes, spaces, trailing punctuation. */
export function normalizeAnswer(s: string): string {
  return s
    .normalize("NFKC")
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?;:,]+$/g, "")
    .trim()
    .toLowerCase();
}

/** True when the answer matches the key or any accepted alternative. */
export function isCorrectAnswer(given: string, answer: string, accept: string[] = []): boolean {
  const g = normalizeAnswer(given);
  if (!g) return false;
  return [answer, ...accept].some((a) => normalizeAnswer(a) === g);
}

/** Loose check for mistake review: same words, ignoring case and punctuation. Used as a hint only. */
export function looksSame(a: string, b: string): boolean {
  const n = (s: string) => normalizeAnswer(s).replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
  return n(a) === n(b) && n(a).length > 0;
}

/** A cloze front: the sentence with its gap. Falls back to the phrase itself. */
export function clozeFront(cloze: string | null | undefined, phrase: string): { text: string; isCloze: boolean } {
  if (cloze && cloze.includes("____")) return { text: cloze, isCloze: true };
  return { text: phrase, isCloze: false };
}
