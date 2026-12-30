import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { loadExactCountContext } from "@/lib/analytics/countContext.server";
import source from "@/public/data/showcase/mlb_count_leverage.json";
import { CountGrid } from "./CountGrid";

it("puts each published share in the cell of its balls and strikes", () => {
  render(<CountGrid exact={loadExactCountContext()} />);
  const figure = screen.getByRole("figure", { name: "The share of pitches in the strike zone runs from 32.4% at 0 balls and 2 strikes to 62.9% at 3 balls and 0 strikes" });
  expect(source.by_exact_count).toHaveLength(12);
  const rows = within(figure).getAllByRole("row").slice(2); // two head rows
  expect(rows).toHaveLength(4);
  for (const row of source.by_exact_count) {
    const cell = within(rows[row.balls]).getAllByRole("cell")[row.strikes];
    expect(cell).toHaveTextContent(`${(row.in_zone_rate * 100).toFixed(1)}%${row.n.toLocaleString("en-US")}`);
  }
  expect(figure).toHaveTextContent("693,037 pitches");
  expect(source.by_exact_count.reduce((sum, row) => sum + row.n, 0)).toBe(source.n_pitches_total);
  expect(figure).toHaveTextContent("not the effect of the count itself");
});
