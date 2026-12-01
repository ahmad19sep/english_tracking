import { diffDays, type LocalDate } from "./dates";
import { mean } from "./scale";

export type StageNum = 1 | 2 | 3 | 4;
export type OutputTrack = "writing" | "speaking";

export const STAGES: Record<StageNum, { name: string; from: string; to: string; moveUpAt: number | null; holdAt?: number }> = {
  1: { name: "Foundation", from: "B2", to: "B2+", moveUpAt: 6.5 },
  2: { name: "Range", from: "B2+", to: "C1", moveUpAt: 7.5 },
  3: { name: "Precision", from: "C1", to: "C1+", moveUpAt: 8.5 },
  4: { name: "Mastery", from: "C1+", to: "C2", moveUpAt: null, holdAt: 9.0 },
};

/** Starting stage from the self-reported level. The day 1 baseline then shows the real starting point. */
export function stageForLevel(level: string): StageNum {
  switch (level) {
    case "B2+":
      return 2;
    case "C1":
      return 3;
    case "C1+":
    case "C2":
      return 4;
    default:
      return 1;
  }
}

export const MIN_CHECKS_IN_STAGE = 10;
export const MIN_DAYS_IN_STAGE = 14;

export type MoveUpInput = {
  stage: StageNum;
  sinceDate: LocalDate;
  today: LocalDate;
  /** First-check scores for this track, oldest first, across all stages. */
  lastFirstCheckScores: number[];
  /** Number of first checks done since entering this stage. */
  checksInStage: number;
};

export type MoveUpResult = {
  eligible: boolean;
  average: number | null;
  threshold: number | null;
  checksInStage: number;
  daysInStage: number;
  missing: string[];
};

/**
 * Move-up rule: the mean of the last 10 first-check scores reaches the threshold,
 * 10+ checked tasks in the stage, and 14+ days in it. Never moves down.
 */
export function moveUpCheck(i: MoveUpInput): MoveUpResult {
  const threshold = STAGES[i.stage].moveUpAt;
  const last10 = i.lastFirstCheckScores.slice(-10);
  const average = mean(last10);
  const daysInStage = diffDays(i.sinceDate, i.today);
  const missing: string[] = [];
  if (threshold == null) missing.push("This is the top stage. Hold 9.0 or higher.");
  else {
    if (last10.length < 10 || average == null || average < threshold)
      missing.push(`Average of your last 10 scores must reach ${threshold}.`);
    if (i.checksInStage < MIN_CHECKS_IN_STAGE)
      missing.push(`${MIN_CHECKS_IN_STAGE - i.checksInStage} more checked tasks in this stage.`);
    if (daysInStage < MIN_DAYS_IN_STAGE) missing.push(`${MIN_DAYS_IN_STAGE - daysInStage} more days in this stage.`);
  }
  return {
    eligible: threshold != null && missing.length === 0,
    average,
    threshold,
    checksInStage: i.checksInStage,
    daysInStage,
    missing,
  };
}
