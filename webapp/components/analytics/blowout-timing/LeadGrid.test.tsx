import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { contrastRatio, CHART_INK_ON_LIGHT } from "@/lib/analytics/chartInk";
import { seqColor } from "@/components/analytics/charts/scale";
import source from "@/public/data/showcase/comeback_atlas.json";
import structure from "@/public/data/showcase/xsport_structure.json";
import { RAMP_END } from "./HeatGrid";
import { LeadGrid, leadGrid, TIME_BANDS } from "./LeadGrid";

const figure = () => screen.getByRole("figure", { name: /^A home lead of 5 to 10 points/ });

it("draws the five bands before the last two minutes, with thin cells left blank", () => {
  const grid = leadGrid(source);
  expect(source.cells).toHaveLength(84);
  expect(grid.drawn).toHaveLength(64);
  expect(grid.drawn.length - grid.shown.length).toBe(4);
  const rows = grid.rows((cell) => ({ value: cell.outcome_rate, small: "" }));
  expect(rows).toHaveLength(13);
  expect(rows.map((row) => row.label)).toEqual(["Ahead by 30 or more", "Ahead by 20 to 30", "Ahead by 15 to 20", "Ahead by 10 to 15", "Ahead by 5 to 10", "Ahead by 1 to 5", "Level",
    "Behind by 1 to 5", "Behind by 5 to 10", "Behind by 10 to 15", "Behind by 15 to 20", "Behind by 20 to 30", "Behind by 30 or more"]);
  // 13 x 5 = 65 places: 60 shares, 4 thin cells and 1 that the file does not hold.
  expect(rows.flatMap((row) => row.cells).filter((cell) => cell === null)).toHaveLength(5);
  expect(grid.moments).toBe(207694); // the 60 printed shares only; the 4 thin cells hold another 848
  expect(grid.leftOutShare).toBeCloseTo(0.552, 3);
});

it("prints the published share and games in the right cell", () => {
  render(<LeadGrid source={source} />);
  const [shares, prices] = within(figure()).getAllByRole("table", { hidden: true });
  const cells = within(within(shares).getByRole("row", { name: /^Ahead by 5 to 10/ })).getAllByRole("cell");
  expect(cells).toHaveLength(TIME_BANDS.length);
  expect(cells[1]).toHaveTextContent("72.8%813");
  expect(cells[3]).toHaveTextContent("82.8%488");
  expect(within(shares).getAllByText("too few games")).toHaveLength(5);
  expect(prices).toHaveTextContent("81.6%3,383");
  expect(figure()).toHaveTextContent("averages over 207,694 recorded moments");
  expect(figure()).toHaveTextContent("within 3 points of the result in 53 of 60 cells");
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});

it("repeats a limit that the published file states, and keeps the ink readable on every shade", () => {
  expect(structure.verdict).toMatch(/About half of the NBA source rows were recorded after the final buzzer/);
  render(<LeadGrid source={source} />);
  expect(figure()).toHaveTextContent("About half of the source rows were recorded after the final buzzer");
  for (const t of [0, 0.5, 1]) expect(contrastRatio(seqColor(t * RAMP_END), CHART_INK_ON_LIGHT)).toBeGreaterThanOrEqual(4.5);
});
