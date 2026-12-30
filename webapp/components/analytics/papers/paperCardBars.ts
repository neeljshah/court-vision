// paperCardBars.ts -- the small bar picture on a paper's card: up to four bars of the paper's own key
// figure, worked out on the server so that the card (a client component) receives plain text and widths.
import { formatKeyValue, keyFigure } from "./PaperKeyFigure";
import type { PaperCardBars } from "./keyFigureTypes";

const MOST = 4;

/** Which rows stand on the card when the figure has more than four. Without an entry, the first four.
 *  An entry is needed where the first four would hide what the title says. */
export const CARD_ROWS: Record<string, number[]> = {
  "calibration-over-time-and-market-type": [2, 3, 6, 7], // the later month, both sports, model beside market
  "closing-reference-movement-measured": [0, 4, 8, 9], // holds the lowest and the highest checkpoint
  "how-accurate-is-the-reference-forecast": [0, 2, 3, 5], // both sports
  "count-state-and-next-pitch-mlb": [0, 1, 2, 4], // the title is about three-ball counts
  "form-curves-and-consistency-nba": [0, 1, 4, 5], // two rises, two falls
  "home-and-away-taken-apart": [0, 1, 5, 6], // both ends
  "lasting-leads-mlb-soccer": [0, 1, 2, 4], // the last row is the soccer one
  "lineups-on-off-and-the-active-missed-proxy": [0, 1, 5, 6], // two from each season
  "nba-rest-asymmetry": [0, 2, 3, 4], // both ends and equal rest
  "pitch-velocity-shape-by-type": [0, 3, 6, 8], // the three types the title names, and the widest
};

const tenth = (value: number) => Math.round(value * 10) / 10;

export function paperCardBars(slug: string): PaperCardBars | undefined {
  const figure = keyFigure(slug);
  if (!figure) return undefined;
  const { spec, rows } = figure;
  const shown = rows.length <= MOST ? rows : (CARD_ROWS[slug] ?? [0, 1, 2, 3]).map((index) => rows[index]);
  const values = shown.map((row) => row.value);
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values), span = hi - lo || 1;
  const largest = Math.max(...rows.flatMap((row) => [row.value, ...(row.ci ?? [])]).map(Math.abs)); // as in the key figure, so both print alike
  return {
    title: spec.title,
    unit: spec.unit.replace(", with a 95 percent interval", ""),
    ...(shown.length < rows.length ? { of: rows.length } : {}),
    ...(rows.some((row) => row.ci) ? { interval: true as const } : {}),
    ...(lo < 0 ? { zero: tenth((-lo / span) * 100) } : {}),
    bars: shown.map((row) => ({
      label: row.label,
      text: row.text ?? formatKeyValue(row.value, spec.format, largest),
      left: tenth(((Math.min(0, row.value) - lo) / span) * 100),
      width: tenth((Math.abs(row.value) / span) * 100),
      ...(row.side ? { side: row.side } : {}),
    })),
  };
}
