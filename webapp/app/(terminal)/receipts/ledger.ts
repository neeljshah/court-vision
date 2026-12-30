// ledger.ts -- /receipts/ cell helpers. receipts.json stores delta_ci as MARKET minus MODEL
// ("x [lo, hi]"), the same convention as the home scoreboard; both pages print model minus
// market through lib/scoreboardDelta.ts so the two can never disagree.
import { modelMinusMarket } from "@/lib/scoreboardDelta";
import { FIGURES } from "@/lib/figures";

export const DELTA_HEADER = "model minus market (95% CI); positive = model worse";
export const CELL_FLOOR = FIGURES.forward_cell_floor_games.value;

const fmt = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(4);

/** "x [lo, hi]" (market minus model) -> "+d [+lo, +hi]" (model minus market); anything else as is. */
export function modelMinusMarketCell(deltaCi: string): string {
  const m = /^\s*(-?[\d.]+)\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]\s*$/.exec(deltaCi);
  const d = m ? modelMinusMarket(Number(m[1]), [Number(m[2]), Number(m[3])]) : null;
  return d ? `${fmt(d.delta)} [${fmt(d.ci[0])}, ${fmt(d.ci[1])}]` : deltaCi;
}

/** Each ledger verdict in plain words, printed beside its code. */
const VERDICT_WORDS: Record<string, string> = {
  UNDERPOWERED: `cannot tell (under ${CELL_FLOOR} games, or an interval that includes zero)`,
  MARKET_SHARPER_PROVISIONAL: "the market scored better (provisional)",
  MODEL_SHARPER_PROVISIONAL: "the model had the lower error on a small sample against a price up to 10 minutes old, which is not a result against the market",
  NO_MARKET_COMPARISON_IN_ARTIFACT: "no market price to compare with",
};
export function verdictWords(verdict: string, n: number | string): string {
  return VERDICT_WORDS[underFloor(verdict, n) ? "UNDERPOWERED" : verdict] ?? verdict.replace(/_/g, " ").toLowerCase();
}

/** How many rows carry each verdict, in words, most frequent first. */
export function verdictCounts(rows: { verdict: string; n: number | string }[]): [string, number][] {
  const m = new Map<string, number>();
  for (const r of rows) m.set(verdictWords(r.verdict, r.n), (m.get(verdictWords(r.verdict, r.n)) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

/** A MODEL_SHARPER read on fewer games than the pre-registered cell floor is not a result. */
export function underFloor(verdict: string, n: number | string): boolean {
  return verdict.startsWith("MODEL_SHARPER") && Number(n) < CELL_FLOOR;
}
