import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GapOverGame, gapPanels } from "./GapOverGame";

const read = (id: string) => JSON.parse(readFileSync(join(process.cwd(), `public/data/showcase/${id}.json`), "utf8"));
const source = read("market_convergence").checkpoints;

describe("GapOverGame", () => {
  it("reads nine innings and nineteen soccer points, and no extra inning", () => {
    const [mlb, soccer] = gapPanels();
    expect([mlb.key, soccer.key]).toEqual(["mlb", "soccer_intl"]);
    expect(mlb.rows.map((row) => row.x)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(soccer.rows).toHaveLength(19);
    const games = read("state_conditioned_calibration").sports;
    for (const panel of [mlb, soccer]) {
      expect(panel.sample).toContain(`from ${games[panel.key].n_files} games`);
      for (const row of panel.rows) {
        const point = source[panel.key][String(row.x)];
        expect(row.n).toBe(point.n);
        expect(row.values.gap).toBeCloseTo(point.mean_gap * 100, 8);
        expect([row.values.model, row.values.market]).toEqual([point.mean_entropy_model_bits, point.mean_entropy_market_bits]);
      }
    }
  });

  it("prints the check values, the titles and the limits", () => {
    const { container } = render(<GapOverGame />);
    const cells = (table: string, row: string) => within(within(screen.getByRole("table", { name: table, hidden: true })).getByRole("rowheader", { name: row, hidden: true }).closest("tr")!).getAllByRole("cell", { hidden: true }).slice(1).map((cell) => cell.textContent);
    expect(cells("MLB, by inning", "Inning 1")[0]).toBe("8.4");
    expect(cells("MLB, by inning", "Inning 4")[0]).toBe("12.8");
    expect(cells("MLB, by inning", "Inning 8")[0]).toBe("4.4");
    expect(cells("International soccer, by minute", "Minutes 85 to 89")).toEqual(["14.4", "0.187", "0.582"]);
    expect(container.querySelector("#gap-over-game-title")).toHaveTextContent("MLB from 4.4 points (inning 8) to 12.8 (inning 4)");
    expect(container.querySelector("#unsure-over-game-title")).toHaveTextContent("The model was surer than the market at 1 of 9 points in MLB and 16 of 19 points in international soccer");
    // the source groups soccer minutes in fives; 90 holds every later minute too
    expect(container.querySelector("#gap-over-game-title")).toHaveTextContent("International soccer from 9.0 points (minute 90 and later) to 18.8 (minutes 10 to 14)");
    expect(container).toHaveTextContent("Each soccer point is a range of five minutes, placed at its start; the last one, 90, holds minute 90 and everything later.");
    expect(container).toHaveTextContent("The model's average is 0 bits in minute 90 and later of international soccer");
    for (const id of ["gap-over-game", "unsure-over-game"]) {
      expect(container.querySelector(`[data-chart="${id}"] [data-panel="soccer_intl"]`)).toHaveTextContent("Minute (start of a five-minute range)");
      expect(container.querySelector(`[data-chart="${id}"] [data-panel="mlb"]`)).not.toHaveTextContent("five-minute");
    }
    expect(container).toHaveTextContent("Distance is not error: it does not say which side was right.");
    expect(container).toHaveTextContent(`Extra innings are left out (inning 10, ${source.mlb["10"].n} forecasts).`);
    expect(container.querySelectorAll('[data-chart="gap-over-game"] circle')).toHaveLength(28);
    expect(container.querySelectorAll('[data-chart="unsure-over-game"] circle')).toHaveLength(56);
  });
});
