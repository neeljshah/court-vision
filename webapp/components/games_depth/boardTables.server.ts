// boardTables.server.ts -- build-time read of the archived board (webapp/public/demo-data/
// api_predict_<sport>.json), one plain row per game, for the tables on /games/. The same three
// rules as the cards: games with swapped teams are left out, probabilities another game also
// carries are no information, and a soccer price without a draw is not compared.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PredictEnvelope } from "@/lib/p5api";
import { clubNames, mlbRowReversed, tickerDay } from "@/lib/mlbTeams";
import { sharedProbIds } from "./noPick";
import { drawPriceMissing } from "./drawGap";

export type BoardRow = {
  id: string; home: string; away: string; start: string;
  /** The model's probabilities; null where the snapshot has none. */
  model: { home: number | null; draw: number | null; away: number | null };
  /** The first listed book's home probability, margin taken out; null when it cannot be compared. */
  market: number | null; book: string | null;
  /** Another game on the board carries the same probabilities. */
  shared: boolean;
};
export type SportBoard = {
  sport: string; captured: string | null; rows: BoardRow[]; withheld: number; note: string | null;
  /** Games with a model and a market number that can be set side by side. */
  compared: number;
  /** Median distance between the two home probabilities over those games, in points (0 to 100). */
  medianGapPoints: number | null;
};

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function toBoard(sport: string, env: PredictEnvelope): SportBoard {
  const all = env.status === "ok" ? env.predictions ?? [] : [];
  const kept = all.filter((r) => !mlbRowReversed(r)).map((r) => clubNames(sport, r));
  const shared = sharedProbIds(kept);
  const rows = kept.map((r): BoardRow => {
    const ml = (r.markets ?? []).filter((m) => m.market_type === "moneyline");
    const first = drawPriceMissing(sport, ml) ? undefined : ml.find((m) => m.side === "home" && num(m.devigged_prob) !== null);
    const day = tickerDay(r.game_id);
    return {
      id: r.game_id, home: r.home, away: r.away,
      start: r.tipoff ? `${r.tipoff.slice(0, 16).replace("T", " ")} UTC` : day ? `${day}, time not recorded` : "not recorded",
      model: { home: num(r.pregame_probs?.home_ml), draw: num(r.pregame_probs?.draw), away: num(r.pregame_probs?.away_ml) },
      market: num(first?.devigged_prob), book: first?.book ?? null, shared: shared.has(r.game_id),
    };
  });
  const gaps = rows.filter((r) => !r.shared && r.model.home !== null && r.market !== null)
    .map((r) => Math.abs(r.model.home! - r.market!) * 100);
  return {
    sport, captured: env.generated_at?.slice(0, 10) ?? null, rows, withheld: all.length - kept.length,
    note: rows.length ? null : env.note ?? env.reason ?? "The snapshot gives no reason.",
    compared: gaps.length, medianGapPoints: median(gaps),
  };
}

/** A missing or unreadable file is an empty board that says so, never a made-up one. */
export function loadBoard(sport: string, dir = join(process.cwd(), "public", "demo-data")): SportBoard {
  const file = `api_predict_${sport}.json`;
  let env: PredictEnvelope;
  try {
    env = JSON.parse(readFileSync(join(dir, file), "utf-8")) as PredictEnvelope;
  } catch {
    env = { status: "unavailable", sport, generated_at: null, note: `The file ${file} could not be read when this page was built.` };
  }
  return toBoard(sport, env);
}
