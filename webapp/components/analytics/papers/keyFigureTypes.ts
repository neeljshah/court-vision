// keyFigureTypes.ts -- the shape of a paper's key figure and four small formatters shared by the two data modules.
export type R = any;
export type KeyRow = {
  label: string;
  value: number;
  /** Rows, games or starts behind this one bar, when the file publishes it. */
  n?: string;
  ci?: [number, number];
  /** Printed instead of the formatted value, e.g. "3 of 10". */
  text?: string;
  side?: "model" | "market";
};
export type KeyFormat = "score" | "percent" | "points" | "signed" | "count";
export type KeyFigureSpec = {
  files: string[];
  /** The finding, in words. */
  title: string;
  /** What the bar length is, and which way is better when that applies. */
  unit: string;
  format: KeyFormat;
  rows: (...files: R[]) => KeyRow[];
  sample: (...files: R[]) => string;
  /** The main limit of this chart. */
  limit: string;
};

/** The bars on a paper's card: plain text and percentages of the track, ready to draw. */
export type PaperCardBars = {
  title: string;
  unit: string;
  /** How many rows the full figure has, when the card shows fewer. */
  of?: number;
  /** True when the full figure draws an interval that the card leaves out. */
  interval?: true;
  /** Where zero stands on the track, when a value is negative. */
  zero?: number;
  bars: { label: string; text: string; left: number; width: number; side?: "model" | "market" }[];
};

export const n0 = (v: number) => v.toLocaleString("en-US");
export const rowsN = (v: number) => `${n0(v)} rows`;
export const gamesN = (v: number) => `${n0(v)} games`;
export const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
