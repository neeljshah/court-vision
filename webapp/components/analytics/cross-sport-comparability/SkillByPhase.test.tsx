import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SkillByPhase, skillRows } from "./SkillByPhase";

type Grain = { n: number; brier_clim: number; brier_model: number; brier_market: number; bss_model_vs_clim: number; bss_market_vs_clim: number };
const sports = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/brier_skill_scores.json"), "utf8")).sports as Record<string, { grains: Record<string, Grain> }>;
const signed = (value: number) => `${value > 0 ? "+" : ""}${value.toFixed(3)}`;

describe("SkillByPhase", () => {
  it("draws every published phase of both sports with the file's values", () => {
    expect(skillRows().filter((row) => row.sport === "mlb")).toHaveLength(4);
    expect(skillRows().filter((row) => row.sport === "soccer_intl")).toHaveLength(7);
    const { container } = render(<SkillByPhase />);
    for (const [sport, { grains }] of Object.entries(sports)) for (const [phase, grain] of Object.entries(grains)) {
      const row = container.querySelector(`[data-chart="skill-by-phase"] [data-row="${sport}-${phase}"]`)!;
      expect(row).toHaveTextContent(`Model ${signed(grain.bss_model_vs_clim)}`);
      expect(row).toHaveTextContent(`Market ${signed(grain.bss_market_vs_clim)}`);
      expect(row).toHaveTextContent(`${grain.n.toLocaleString("en-US")} forecasts`);
      // the published score is 1 minus the ratio of the two Brier scores
      expect(1 - grain.brier_model / grain.brier_clim).toBeCloseTo(grain.bss_model_vs_clim, 3);
    }
  });

  it("matches the check values and prints the finding and the limit", () => {
    const find = (sport: string, phase: string) => { const row = skillRows().find((item) => item.sport === sport && item.phase === phase)!; return [row.model.toFixed(3), row.market.toFixed(3)]; };
    expect(find("mlb", "all")).toEqual(["0.333", "0.396"]);
    expect(find("mlb", "late(inn7+)")).toEqual(["0.621", "0.653"]);
    expect(find("soccer_intl", "all")).toEqual(["-0.857", "-0.090"]);
    const { container } = render(<SkillByPhase />);
    expect(container.querySelector("#skill-by-phase-title")).toHaveTextContent("MLB: the model scored better than a constant forecast in 3 of 3 phases, the market in 3. International soccer: the model scored better than a constant forecast in 0 of 6 phases, the market in 4");
    expect(container).toHaveTextContent("The market is ahead of the model in 11 of 11 rows");
    expect(container).toHaveTextContent("Compare model with market inside a row, not one sport with another.");
    expect(container).toHaveTextContent("1 means every result was called correctly and with certainty");
  });
});
