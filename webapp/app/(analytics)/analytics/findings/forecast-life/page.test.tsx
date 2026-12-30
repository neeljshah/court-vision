import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import ForecastLifePage from "./page";

const read = (name: string) => JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", `${name}.json`), "utf8"));

it("labels soccer groups by their minutes and derives the one-hour share from the measured final hour", () => {
  const { container } = render(<ForecastLifePage />);
  const soccer = read("info_arrival_curve").checkpoints.soccer_intl;
  expect(container).toHaveTextContent(`${soccer["0"].market_brier} in minutes 0-4 and ${soccer["85"].market_brier} in minutes 85-89`);
  for (const label of ["0-4", "85-89", "90+"]) expect(screen.getByRole("rowheader", { name: label })).toBeInTheDocument();
  for (const label of ["Estimated by 6h", "Estimated by 3h", "By 1h"]) expect(screen.getByRole("columnheader", { name: label })).toBeInTheDocument();
  const results = read("novel_line_half_life").results as Array<{ final_hour_movement_share: number }>;
  expect(results.length).toBeGreaterThan(0);
  for (const row of results) expect(screen.getAllByText((1 - row.final_hour_movement_share).toFixed(4)).length).toBeGreaterThan(0);
});
