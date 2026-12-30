// answerMath.ts -- small pure helpers for the "answer in short" boxes on the forecast-quality
// pages: plain names for the bucket codes in the published files, and two derived figures.

const SPORT: Record<string, string> = { mlb: "MLB", nba: "NBA", soccer: "Soccer", soccer_intl: "International soccer", tennis: "Tennis" };
export const sportName = (id: string): string => SPORT[id] ?? id.replace(/_/g, " ");
/** The same name inside a sentence: "international soccer", but still "MLB". */
export const sportInText = (id: string): string => (id === "soccer_intl" ? "international soccer" : sportName(id));

/** One-line key for the bucket codes that the published files, and so the tables, use. */
export const BUCKET_KEY = "How to read the labels: early(inn1-3) is innings 1 to 3; 45-60 is match minutes 45 to 60; .4-.6 is a forecast between 40% and 60%.";

/** "mid(inn4-6)" -> "innings 4-6"; "late(inn7+)" -> "innings 7 and later"; "45-60" -> "minutes 45-60". */
export function phaseName(code: string): string {
  const inning = code.match(/\(inn(.+)\)$/);
  const span = (inning ? inning[1] : code).replace(/^(\d+)\+$/, "$1 and later");
  return `${inning ? "innings" : "minutes"} ${span}`;
}

/** ".4-.6" -> "40% to 60%". */
export function bandName(code: string): string {
  const [lo, hi] = code.split("-").map((part) => Math.round(Number(part) * 100));
  return Number.isFinite(lo) && Number.isFinite(hi) ? `${lo}% to ${hi}%` : code;
}

export const pct = (value: number, digits = 1): string => `${(value * 100).toFixed(digits)}%`;
export const count = (value: number | null | undefined): string => value == null ? "not published" : value.toLocaleString("en-US");

/** Mean size of the calibration gap, weighted by the number of observations; null when there are none. */
export function weightedGap(rows: ReadonlyArray<{ n: number; calibrationError: number }>): number | null {
  const n = rows.reduce((sum, row) => sum + row.n, 0);
  return n ? rows.reduce((sum, row) => sum + row.n * Math.abs(row.calibrationError), 0) / n : null;
}

/** 95% Wilson interval for k of n independent games. Not for ticks: ticks of one game share a result. */
export function wilson95(k: number, n: number): [number, number] | null {
  if (!(n > 0) || k < 0 || k > n) return null;
  const z = 1.959964;
  const p = k / n;
  const centre = (p + (z * z) / (2 * n)) / (1 + (z * z) / n);
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n);
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}
