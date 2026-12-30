import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import calibration from "@/public/data/showcase/state_conditioned_calibration.json";
import source from "@/public/data/showcase/why_attribution.json";
import { buildStateContrasts } from "@/lib/analytics/stateContrasts";
import { ForecastShift, forecastShifts } from "./ForecastShift";

const contrasts = buildStateContrasts(source).find((sport) => sport.sport === "mlb")!.contrasts;
const buckets = calibration.sports.mlb.buckets;

it("joins every MLB comparison to the average forecast of both of its states", () => {
  const shifts = forecastShifts(contrasts, buckets);
  expect(source.sports.mlb.transitions).toHaveLength(40);
  expect(shifts).toHaveLength(40);
  const row = shifts.find(({ contrast: { from, to } }) => from.time.startsWith("early") && from.probabilityBand === ".2-.4" && to.probabilityBand === "0-.2")!;
  expect(row.results).toBeCloseTo(-0.2162, 4);
  expect(row.forecast).toBeCloseTo(0.1618 - 0.3562, 4);
});

it("draws the ten largest changes and prints their support floor", () => {
  render(<ForecastShift contrasts={contrasts} buckets={buckets} soccerGames={27} />);
  const plot = screen.getByRole("figure", { name: "In 10 of the 10 largest changes, the average forecast moved less than the results did" });
  expect(within(plot).getAllByText(/^results/)).toHaveLength(10);
  expect(plot).toHaveTextContent("results +92.6 points, forecast +74.8 points");
  expect(plot).toHaveTextContent("at least 617 moments");
  expect(plot).toHaveTextContent("Over all 40 comparisons the forecast moved less in 33.");
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});
