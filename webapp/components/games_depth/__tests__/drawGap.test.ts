import { describe, expect, it } from "vitest";
import soccer from "@/public/demo-data/api_predict_soccer.json";
import { drawPriceMissing } from "../drawGap";

describe("drawPriceMissing", () => {
  it("flags soccer markets with no draw row, and only those", () => {
    const twoWay = [{ side: "home" }, { side: "away" }];
    expect(drawPriceMissing("soccer", twoWay)).toBe(true);
    expect(drawPriceMissing("soccer_intl", twoWay)).toBe(true);
    expect(drawPriceMissing("soccer", [...twoWay, { side: "draw" }])).toBe(false);
    expect(drawPriceMissing("mlb", twoWay)).toBe(false);
    expect(drawPriceMissing("soccer", [])).toBe(false);
    expect(drawPriceMissing("soccer", null)).toBe(false);
  });

  it("holds for every soccer game in the published snapshot", () => {
    for (const p of soccer.predictions) expect(drawPriceMissing("soccer", p.markets), p.game_id).toBe(true);
  });
});
