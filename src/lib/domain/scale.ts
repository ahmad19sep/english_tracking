/**
 * The fixed 0–10 score scale. 10 = C2 mastery, today and in a year.
 * Approximate, not an official conversion.
 */
export type Level = "A2" | "B1" | "B2" | "B2+" | "C1" | "C1+" | "C2";

export const SCALE: ReadonlyArray<{ min: number; level: Level; label: string; ielts: string }> = [
  { min: 9, level: "C2", label: "C2", ielts: "8.5–9" },
  { min: 8, level: "C1+", label: "C1+", ielts: "8" },
  { min: 7, level: "C1", label: "C1", ielts: "7–7.5" },
  { min: 6, level: "B2+", label: "B2+", ielts: "6.5" },
  { min: 5, level: "B2", label: "B2", ielts: "5.5–6" },
  { min: 3, level: "B1", label: "B1", ielts: "4–5" },
  { min: 0, level: "A2", label: "A2 or below", ielts: "below 4" },
];

export const SCALE_NOTE = "Approximate, not an official conversion.";

/** Round to the nearest 0.5 and clamp to 0–10. Non-numbers become null. */
export function normalizeScore(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value.replace(",", ".").trim()) : NaN;
  if (!Number.isFinite(n)) return null;
  const clamped = Math.min(10, Math.max(0, n));
  return Math.round(clamped * 2) / 2;
}

export function scoreToLevel(score: number): Level {
  for (const row of SCALE) if (score >= row.min) return row.level;
  return "A2";
}

export function scoreToBand(score: number): string {
  for (const row of SCALE) if (score >= row.min) return row.ielts;
  return "below 4";
}

export function levelLabel(level: Level): string {
  return SCALE.find((r) => r.level === level)?.label ?? level;
}

/**
 * Position on the B2 → C2 bar, 0..1. Score 5 (start of B2) = 0, score 9 (start of C2) = 1.
 */
export function levelProgress(score: number | null): number {
  if (score == null) return 0;
  return Math.min(1, Math.max(0, (score - 5) / 4));
}

export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Rolling score: mean of the last 10 first-check scores (input in time order). */
export function rollingScore(firstCheckScoresInOrder: number[], window = 10): number | null {
  return mean(firstCheckScoresInOrder.slice(-window));
}

/** Evidence level: mean of the Writing and Speaking rolling scores, mapped through the scale. */
export function evidenceLevel(writingRolling: number | null, speakingRolling: number | null) {
  const parts = [writingRolling, speakingRolling].filter((x): x is number => x != null);
  const score = mean(parts);
  return score == null ? null : { score, level: scoreToLevel(score), band: scoreToBand(score) };
}
