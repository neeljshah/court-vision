import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BinIntervals, binRows, clearBins } from "./BinIntervals";

type Bin = { bin_lo: number; bin_hi: number; n: number; n_games: number; gap: number; gap_ci: [number, number]; mean_y_ci: [number, number]; low_n: boolean; significant: boolean };
type Side = { bins: Bin[]; n_eligible_bins: number; n_significant_bins: number };
const file = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/calibration_stability.json"), "utf8")) as {
  min_games_per_bin_floor: number; sports: Record<string, { n_rows: number; n_games: number; sides: { model_prob: Side; market_prob: Side } }>;
};
const signed = (value: number) => `${value > 0 ? "+" : ""}${(value * 100).toFixed(1)}`;

describe("BinIntervals", () => {
  it("counts the intervals that leave out zero as the file does", () => {
    const tally = Object.values(file.sports).flatMap(({ sides }) => [sides.model_prob, sides.market_prob]).map((side) => {
      const { clear, read } = clearBins(side);
      expect([clear.length, read]).toEqual([side.n_significant_bins, side.n_eligible_bins]);
      expect(clear).toEqual(side.bins.filter((bin) => bin.significant));
      return `${clear.length} of ${read}`;
    });
    expect(tally).toEqual(["3 of 10", "0 of 10", "8 of 9", "7 of 9"]);
    expect(clearBins(file.sports.mlb.sides.model_prob).clear.map((bin) => bin.bin_lo)).toEqual([0.1, 0.2, 0.8]);
  });

  it("draws all 40 bins with their published gap and interval, thin ones hollow", () => {
    const { container } = render(<BinIntervals />);
    let drawn = 0;
    for (const [sport, { sides }] of Object.entries(file.sports)) {
      for (const [side, tone] of [[sides.model_prob, "model"], [sides.market_prob, "market"]] as const) for (const bin of side.bins) {
        const item = container.querySelector(`[data-chart="bin-intervals-${sport}"] [data-row="${sport}-${tone}-${bin.bin_lo}"]`)!;
        expect(item).toHaveTextContent(`${signed(bin.gap)}[${signed(bin.gap_ci[0])}, ${signed(bin.gap_ci[1])}]`);
        expect(item).toHaveTextContent(`${bin.n_games} games, ${bin.n.toLocaleString("en-US")} forecasts`);
        expect(item.querySelector(".rc-dot")!.getAttribute("data-tone")).toBe(bin.low_n ? "third" : tone);
        drawn += 1;
      }
    }
    expect(drawn).toBe(40);
    expect(container.querySelectorAll('[data-row] .rc-dot[data-tone="third"]')).toHaveLength(2);
    expect(binRows("mlb", file.sports.mlb, file.min_games_per_bin_floor)).toHaveLength(20);
  });

  it("opens MLB, folds soccer, and prints the samples and the limit", () => {
    const { container } = render(<BinIntervals />);
    expect(container.querySelector("#bin-intervals-mlb-title")).toHaveTextContent("MLB: 3 of 10 model intervals and 0 of 10 market intervals leave out zero");
    expect(container.querySelector('[data-chart="bin-intervals-mlb"]')!.closest("details")).toBeNull();
    expect(container.querySelector('[data-chart="bin-intervals-soccer_intl"]')!.closest("details")).not.toBeNull();
    expect(container).toHaveTextContent("less often than forecast at 10% to 20%, 20% to 30%, and more often than forecast at 80% to 90%.");
    expect(container).toHaveTextContent("40 bins are read at once with no correction");
    expect(container).toHaveTextContent("from 178 MLB games");
    expect(container).toHaveTextContent("from 27 international soccer games");
    const same = [...file.sports.soccer_intl.sides.model_prob.bins, ...file.sports.soccer_intl.sides.market_prob.bins].filter((bin) => bin.mean_y_ci[0] === bin.mean_y_ci[1]).length;
    expect(container).toHaveTextContent(`In ${same} rows every resample gave the same result rate`);
  });
});
