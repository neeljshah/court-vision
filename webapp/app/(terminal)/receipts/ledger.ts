// ledger.ts -- /receipts/ cell helpers. receipts.json stores delta_ci as MARKET minus MODEL
// ("x [lo, hi]"), the same convention as the home scoreboard; both pages print model minus
// market through lib/scoreboardDelta.ts so the two can never disagree.
import { modelMinusMarket } from "@/lib/scoreboardDelta";
import { FIGURES } from "@/lib/figures";

export const DELTA_HEADER = "model minus market (95% CI); positive = model worse";
export const CELL_FLOOR = FIGURES.forward_cell_floor_games.value;

/** Files scored on the tick corpus that later failed the join-integrity check (RECEIPTS.md; EVIDENCE.md, section B). */
export const onFailedCorpus = (src: string) => /last_run_ingame_(mlb|soccer)\.json$/.test(src);
export const FAILED_CORPUS = "a set of recorded ticks that later failed the project's join-integrity check, and they were not re-run on the repaired set";

const fmt = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(4);

/** "x [lo, hi]" (market minus model) as numbers, model minus market; null for anything else. */
export function parseDelta(deltaCi: string) {
  const m = /^\s*(-?[\d.]+)\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]\s*$/.exec(deltaCi);
  return m ? modelMinusMarket(Number(m[1]), [Number(m[2]), Number(m[3])]) : null;
}

/** The same as text, "+d [+lo, +hi]"; a cell that is not a number and its interval stays as is. */
export function modelMinusMarketCell(deltaCi: string): string {
  const d = parseDelta(deltaCi);
  return d ? `${fmt(d.delta)} [${fmt(d.ci[0])}, ${fmt(d.ci[1])}]` : deltaCi;
}

const CHECKPOINT_WORDS: Record<string, string> = {
  pregame: "before the game", home_margin: "home winning margin", total_runs: "total runs", home_win_prob: "home win chance",
  end_q1: "end of the first quarter", halftime: "halftime", end_q3: "end of the third quarter",
  q4_under5: "five minutes left in the fourth quarter",
};
/** "home_margin|end_inning_3" -> "home winning margin, end of inning 3"; an unknown code stays as it is. */
export const checkpointWords = (code: string): string => code.split("|").map((part) => CHECKPOINT_WORDS[part]
  ?? part.replace(/^end_inning_(\d+)$/, "end of inning $1").replace(/^minute_(\d+)$/, "minute $1")).join(", ");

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
