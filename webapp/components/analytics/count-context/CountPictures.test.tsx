import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { loadCountContext, loadExactCountContext } from "@/lib/analytics/countContext.server";
import source from "@/public/data/showcase/mlb_count_leverage.json";
import { CountPictures, countSteps } from "./CountPictures";

it("compares only neighbouring counts and subtracts the published shares", () => {
  const steps = countSteps(loadExactCountContext());
  expect(steps.filter((step) => step.added === "strike")).toHaveLength(8);
  expect(steps.filter((step) => step.added === "ball")).toHaveLength(9);
  const zone = (balls: number, strikes: number) => source.by_exact_count.find((row) => row.balls === balls && row.strikes === strikes)!.in_zone_rate;
  expect(steps.find((step) => step.id === "0-1 to 0-2")!.change).toBeCloseTo(zone(0, 2) - zone(0, 1), 9);
});

it("draws twelve counts in order of the zone share", () => {
  render(<CountPictures data={loadCountContext()} exact={loadExactCountContext()} />);
  const plot = screen.getByRole("figure", { name: "Pitchers hit the strike zone most at 3-0 and least at 0-2" });
  expect(plot).toHaveTextContent("62.9% in the zone");
  expect(within(plot).getAllByText(/^[\d,]+ pitches$/)).toHaveLength(12);
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});
