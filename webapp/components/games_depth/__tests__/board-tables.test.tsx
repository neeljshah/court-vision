// board-tables.test.tsx -- the /games/ tables list every card's game with the file's own
// numbers, and leave out what the cards leave out.
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import mlb from "@/public/demo-data/api_predict_mlb.json";
import soccer from "@/public/demo-data/api_predict_soccer.json";
import tennis from "@/public/demo-data/api_predict_tennis.json";
import nba from "@/public/demo-data/api_predict_nba.json";
import { mlbRowReversed } from "@/lib/mlbTeams";
import type { PredictEnvelope } from "@/lib/p5api";
import { BoardTables } from "../BoardTables";
import { loadBoard, toBoard } from "../boardTables.server";

const SPORTS = [{ sport: "nba", label: "NBA" }, { sport: "mlb", label: "MLB" },
  { sport: "soccer", label: "SOCCER" }, { sport: "tennis", label: "TENNIS" }];
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

describe("BoardTables", () => {
  it("one row per card, with the model number of the file", () => {
    render(<BoardTables sports={SPORTS} />);
    const kept = mlb.predictions.filter((r) => !mlbRowReversed(r));
    for (const [sport, preds] of [["mlb", kept], ["soccer", soccer.predictions], ["tennis", tennis.predictions]] as const) {
      const rows = within(screen.getByTestId(`board-table-${sport}`)).getAllByRole("row").slice(1);
      expect(rows).toHaveLength(preds.length);
      preds.forEach((p, i) => expect(rows[i].textContent).toContain(pct(p.pregame_probs.home_ml)));
    }
    expect(screen.getByTestId("board-table-mlb").textContent).toContain(`${mlb.predictions.length - kept.length} more games are left out`);
  });

  it("a sport with no games prints the file's reason", () => {
    render(<BoardTables sports={SPORTS} />);
    expect(screen.getByTestId("board-table-nba").textContent).toContain(nba.note);
  });

  it("soccer without a draw price is never compared, and shared numbers carry no mark", () => {
    const s = loadBoard("soccer");
    expect(s.rows.every((r) => r.market === null)).toBe(true);
    expect(s.medianGapPoints).toBeNull();
    render(<BoardTables sports={SPORTS} />);
    const t = loadBoard("tennis");
    expect(within(screen.getByTestId("board-table-tennis")).getAllByRole("img")).toHaveLength(t.rows.filter((r) => !r.shared).length);
  });

  it("the median distance is over comparable games only", () => {
    const game = (id: string, home: number, market: number | null) => ({
      sport: "mlb", game_id: id, home: `H${id}`, away: `A${id}`, tipoff: null, leak_guard: {}, produced_at: null,
      pregame_probs: { home_ml: home, away_ml: 1 - home },
      markets: market === null ? [] : [{ market_type: "moneyline", side: "home", devigged_prob: market, book: "b" }],
    });
    const env = { status: "ok", sport: "mlb", generated_at: "2026-07-16T00:00:00Z",
      predictions: [game("1", 0.6, 0.5), game("2", 0.55, 0.53), game("3", 0.7, null)] } as unknown as PredictEnvelope;
    const b = toBoard("mlb", env);
    expect(b.compared).toBe(2);
    expect(b.medianGapPoints).toBeCloseTo(6, 6);
    expect(loadBoard("no_such_sport").note).toMatch(/could not be read/);
  });
});
