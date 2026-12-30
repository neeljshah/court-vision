// marketGaps.server.ts -- every published Brier gap between a model and a market price, on one sign
// convention (model minus market: above zero the model is worse), and the sample behind each.
// Sources: docs/evidence/CANONICAL_FIGURES.json (pregame, every in-play tick);
// public/data/showcase/cross_sport_scoreboard.json (fixed checkpoints; that file stores market minus
// model, modelMinusMarket flips it); calibration_stability.json (the repaired in-play corpora).
import integrity from "@/public/data/audits/mlb-ingame-integrity.json";
import { canonicalFigures } from "@/lib/canonicalFigures.server";
import { modelMinusMarket } from "@/lib/scoreboardDelta";
import { snapshot } from "@/lib/analytics/labHelpers";
import { count, sportName } from "./answerMath";
import type { ChartRow } from "./RowChart";

export type MarketGap = { key: string; sport: string; group: string; label: string; n: number; gap: number; ci: [number, number]; asOf: string | null };
type Scoreboard = { rows: Array<{ sport: string; market: string; checkpoint: string; n: number; paired_delta_mean: number; paired_delta_95ci: [number, number] }> };
type Stability = { as_of: string; sports: Record<string, { n_rows: number; n_games: number }> };

export const PREGAME = "Before the game, against the closing price";
export const EVERY_TICK = "During the game, at every recorded moment (measured before a data repair)";
export const CHECKPOINT = "During the game, once per game at a fixed moment";
const MOMENT: Record<string, string> = { end_q1: "end of the first quarter", halftime: "halftime", end_q3: "end of the third quarter", q4_under5: "five minutes left" };
const moment = (code: string) => MOMENT[code] ?? code.replace(/^.*\|minute_(\d+)$/, "minute $1");

export function marketGaps(): MarketGap[] {
  const canonical = canonicalFigures().flatMap((f): MarketGap[] => f.metric !== "Brier" || f.gap == null || !f.ci95 || !f.n ? [] : [{
    key: f.key, sport: f.sport, group: f.n_unit === "games" ? EVERY_TICK : PREGAME,
    label: `${sportName(f.sport)} ${f.market}${f.sport === "nba" && f.devig ? `, ${f.devig === "shin" ? "Shin" : f.devig} margin removal` : ""}`,
    n: f.n, gap: f.gap, ci: f.ci95, asOf: f.as_of,
  }]);
  const board = snapshot<Scoreboard>("cross_sport_scoreboard");
  const checkpoints = board.rows.flatMap((row): MarketGap[] => {
    const flipped = row.market.includes("Brier") ? modelMinusMarket(row.paired_delta_mean, row.paired_delta_95ci) : null;
    return flipped ? [{ key: `${row.sport}-${row.checkpoint}`, sport: row.sport, group: CHECKPOINT, label: `${sportName(row.sport)} win probability, ${moment(row.checkpoint)}`, n: row.n, gap: flipped.delta, ci: flipped.ci, asOf: null }] : [];
  });
  return [PREGAME, EVERY_TICK, CHECKPOINT].flatMap((group) => [...canonical, ...checkpoints].filter((row) => row.group === group));
}

export const gapRow = (row: MarketGap): ChartRow => ({
  key: row.key, group: row.group, label: row.label, sub: `${count(row.n)} games`, ci: row.ci, points: [{ name: "Model minus market", value: row.gap }],
});

/** The CRPS rows of the scoreboard (MLB run totals and margins), which cannot share the Brier axis. That
 *  file stores market minus model, so an interval wholly above zero is on the model's better side. */
export function crpsTally() {
  const rows = snapshot<Scoreboard>("cross_sport_scoreboard").rows.filter((row) => row.market.startsWith("CRPS"));
  const better = rows.filter((row) => row.paired_delta_95ci[0] > 0);
  const sizes = better.map((row) => row.n);
  return { rows: rows.length, better: better.length, minN: Math.min(...sizes), maxN: Math.max(...sizes) };
}

/** How the intervals fall: wholly above zero (model worse), across zero, wholly below zero (model better). */
export function gapTally(rows: MarketGap[]) {
  const worse = rows.filter((row) => row.ci[0] > 0).length;
  const better = rows.filter((row) => row.ci[1] < 0).length;
  return { worse, better, unclear: rows.length - worse - better };
}

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** One table per sport: [comparison, games, forecasts scored, date]. The checkpoint rows carry no date of
 *  their own: generated_at in the scoreboard is only the day that file was assembled. */
export function sampleTables(): Array<{ sport: string; rows: string[][] }> {
  const gaps = marketGaps();
  const stability = snapshot<Stability>("calibration_stability");
  const ticks = integrity.per_sport as Record<string, { ticks: number } | undefined>;
  return [...new Set(gaps.map((row) => row.sport))].map((sport) => {
    const seen = new Set<string>();
    const rows = gaps.filter((row) => row.sport === sport).flatMap((row) => {
      // The two NBA pregame rows are the same games under two ways of removing the margin.
      const label = row.label.replace(/, \w+ margin removal$/, "");
      if (seen.has(label)) return [];
      seen.add(label);
      const each = row.group === EVERY_TICK;
      return [[`${upper(label.replace(`${sportName(sport)} `, ""))}, ${row.group === PREGAME ? "before the game" : each ? "every moment, before the repair" : "one per game"}`,
        count(row.n), each ? count(ticks[sport]?.ticks) : count(row.n), row.asOf ?? "not published"]];
    });
    const kept = stability.sports[sport];
    if (kept) rows.push(["In-play win probability, every moment, after the repair", count(kept.n_games), count(kept.n_rows), stability.as_of]);
    return { sport, rows };
  });
}
