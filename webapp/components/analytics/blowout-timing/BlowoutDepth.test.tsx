import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { buildBlowoutTiming } from "@/lib/analytics/blowoutTiming";
import published from "@/public/data/showcase/blowout_dynamics.json";
import { BlowoutDepth, marginGroups, type BlowoutSource } from "./BlowoutDepth";

const sports = buildBlowoutTiming(published);

it("puts every game in exactly one margin group and leaves masked margins inside the open group", () => {
  for (const sport of sports) expect(marginGroups(sport).reduce((sum, group) => sum + group.games, 0)).toBe(sport.nGamesUsable);
  expect(marginGroups(sports[0]).map((group) => group.games)).toEqual([44, 33, 23, 19, 55]);
  expect(marginGroups(sports[1]).map((group) => [group.label, group.games])).toEqual([["Level", 14], ["1 goal or more", 12]]);
});

it("draws the clock share only for margins with enough games", () => {
  render(<BlowoutDepth sports={sports} source={published as BlowoutSource} />);
  const plot = screen.getByRole("figure", { name: /63% of the recorded clock/ });
  expect(within(plot).getAllByText(/^(MLB|International soccer), /)).toHaveLength(5);
  expect(screen.getByRole("table")).toHaveTextContent("inning 5.2");
  expect(document.body.textContent).not.toMatch(/NaN|undefined/);
});
