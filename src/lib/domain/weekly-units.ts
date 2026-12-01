import type { AccentUnit, GrammarUnit, MistakeCategory } from "@/content/schemas";

/**
 * Next week's grammar unit: the most frequent mistake category of last week picks it.
 * Among units that cover that category, the least recently studied wins.
 * With no mistakes yet, units go in order, skipping ones studied recently.
 */
export function chooseGrammarUnit(
  units: GrammarUnit[],
  lastWeekCounts: Partial<Record<MistakeCategory, number>>,
  recentUnitIds: string[], // most recent first
  weekIndex: number,
): GrammarUnit {
  const sorted = [...units].sort((a, b) => a.order - b.order);
  const top = (Object.entries(lastWeekCounts) as Array<[MistakeCategory, number]>)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  const recency = (id: string) => {
    const i = recentUnitIds.indexOf(id);
    return i < 0 ? Number.POSITIVE_INFINITY : i;
  };
  if (top) {
    const matching = sorted.filter((u) => u.categories.includes(top));
    if (matching.length) {
      // Prefer a unit not studied in the last 2 weeks; otherwise the least recent one.
      return [...matching].sort((a, b) => recency(b.id) - recency(a.id) || a.order - b.order)[0];
    }
  }
  const fresh = sorted.filter((u) => !recentUnitIds.slice(0, 8).includes(u.id));
  const pool = fresh.length ? fresh : sorted;
  return pool[weekIndex % pool.length];
}

/** Sound of the week: the accent units in order, one per week. */
export function accentUnitForWeek(units: AccentUnit[], weekIndex: number): AccentUnit {
  const sorted = [...units].sort((a, b) => a.order - b.order);
  return sorted[((weekIndex % sorted.length) + sorted.length) % sorted.length];
}
