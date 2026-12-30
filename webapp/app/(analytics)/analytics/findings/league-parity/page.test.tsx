import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import LeagueParityPage from "./page";

it("prints the win-rate spread in the percentage points its header names", () => {
  render(<LeagueParityPage />);
  expect(screen.getByRole("columnheader", { name: "Win-rate standard deviation (percentage points)" })).toBeInTheDocument();
  const source = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/league_parity_index.json"), "utf8"));
  for (const season of Object.values(source.seasons) as Array<{ win_pct_stdev: number }>) {
    expect(screen.getAllByText((100 * season.win_pct_stdev).toFixed(2)).length).toBeGreaterThan(0);
  }
});
