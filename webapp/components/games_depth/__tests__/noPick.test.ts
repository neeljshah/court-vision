import { describe, expect, it } from "vitest";
import mlb from "@/public/demo-data/api_predict_mlb.json";
import soccer from "@/public/demo-data/api_predict_soccer.json";
import tennis from "@/public/demo-data/api_predict_tennis.json";
import { noPickNote, sharedProbIds } from "../noPick";

describe("noPick", () => {
  it("explains a tied top probability and leaves a clear pick or an empty record alone", () => {
    expect(noPickNote({ home_ml: 0.3625, away_ml: 0.3625, draw: 0.2751 }))
      .toBe("The model's highest probability is shared by more than one outcome (home 36.3%, away 36.3%, draw 27.5%), so it names no side.");
    expect(noPickNote({ home_ml: 0.3, away_ml: 0.3, draw: 0.4 })).toBeNull();
    expect(noPickNote({ home_ml: 0.6, away_ml: 0.4 })).toBeNull();
    expect(noPickNote({})).toBeNull();
    expect(noPickNote(null)).toBeNull();
    expect(noPickNote({ home_ml: 0.4939, away_ml: 0.5061 }, true)).toMatch(/same probabilities as another game on this board/);
  });

  it("finds the repeated rows in the published snapshot", () => {
    expect([...sharedProbIds(soccer.predictions)].sort()).toEqual(["1632003664", "1632011617"]);
    expect(sharedProbIds(tennis.predictions).size).toBe(8);
    expect(sharedProbIds(mlb.predictions).size).toBe(0);
  });

  it("does not flag two games between the same teams", () => {
    const probs = { home_ml: 0.55, away_ml: 0.45 };
    expect(sharedProbIds([
      { game_id: "a", home: "H", away: "A", pregame_probs: probs },
      { game_id: "b", home: "H", away: "A", pregame_probs: probs },
    ]).size).toBe(0);
  });
});
