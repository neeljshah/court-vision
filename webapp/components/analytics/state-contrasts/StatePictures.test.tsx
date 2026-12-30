import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import stability from "@/public/data/showcase/calibration_stability.json";
import source from "@/public/data/showcase/why_attribution.json";
import { buildStateContrasts } from "@/lib/analytics/stateContrasts";
import { inRange, StatePictures, uniqueStates } from "./StatePictures";

const sports = buildStateContrasts(source);

it("counts each state once, whatever the number of comparisons it appears in", () => {
  for (const sport of sports) {
    const keys = new Set(source.sports[sport.sport as "mlb"].transitions.flatMap((row) => [row.from, row.to]).map((state) => state.time + state.prob));
    expect(uniqueStates(sport)).toHaveLength(keys.size);
  }
  expect(inRange({ time: "t", probabilityBand: ".2-.4", meanOutcomeFrequency: 0.39, n: 30 })).toBe(true);
  expect(inRange({ time: "t", probabilityBand: "0-.2", meanOutcomeFrequency: 0.39, n: 30 })).toBe(false);
});

it("says in the title how many states missed their range", () => {
  render(<StatePictures sports={sports} games={stability.sports} />);
  for (const [sport, name] of [[sports[0], "MLB"], [sports[1], "International soccer"]] as const) {
    const states = uniqueStates(sport);
    const plot = screen.getByRole("figure", { name: `${name}: the ${sport === sports[0] ? "share of home wins" : "average home result"} landed inside the forecast range in ${states.filter(inRange).length} of ${states.length} states` });
    expect(within(plot).queryAllByText(/, outside$/)).toHaveLength(states.filter((state) => !inRange(state)).length);
  }
  // Draws are coded 0.5 in soccer, so its figures are never called a share of wins.
  expect(within(screen.getByRole("figure", { name: /^International soccer: the average home result landed/ })).queryByText(/home team won|happened/)).toBeNull();
  expect(document.body.textContent).not.toMatch(/NaN|undefined|not published games/);
});
