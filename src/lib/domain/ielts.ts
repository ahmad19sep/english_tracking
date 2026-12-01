/**
 * IELTS helpers. Raw-to-band tables are the commonly published ones and are APPROXIMATE:
 * the real conversion varies slightly from test to test.
 */
type Row = [minRaw: number, band: number];

const LISTENING: Row[] = [
  [39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5],
  [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [3, 2], [1, 1], [0, 0],
];
const READING_ACADEMIC: Row[] = [
  [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5],
  [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [3, 2], [1, 1], [0, 0],
];
const READING_GENERAL: Row[] = [
  [40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5],
  [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5], [4, 2], [1, 1], [0, 0],
];

function lookup(table: Row[], raw: number): number {
  const r = Math.max(0, Math.min(40, Math.round(raw)));
  for (const [min, band] of table) if (r >= min) return band;
  return 0;
}

export function listeningBand(raw: number): number {
  return lookup(LISTENING, raw);
}

export function readingBand(raw: number, module: "academic" | "general"): number {
  return lookup(module === "academic" ? READING_ACADEMIC : READING_GENERAL, raw);
}

/**
 * Overall band = mean of the four section bands, rounded the IELTS way:
 * an average ending in .25 goes up to the next half band, .75 goes up to the next whole band,
 * and anything else goes to the nearest half band.
 */
export function overallBand(bands: [number, number, number, number]): number {
  const avg = bands.reduce((a, b) => a + b, 0) / 4; // multiples of 0.125: exact in binary
  return Math.floor(avg * 2 + 0.5) / 2;
}

export const BAND_NOTE = "Approximate bands. Real tests convert raw scores slightly differently.";
