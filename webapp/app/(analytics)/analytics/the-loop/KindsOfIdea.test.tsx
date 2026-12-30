import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadClaimHistory } from "@/lib/analytics/claimHistory.server";
import { heldCountsSentence, loadHeldCounts, loadKinds } from "@/lib/analytics/researchLoopCounts.server";
import { KindsOfIdea } from "./KindsOfIdea";

const file = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/mechanism_survival.json"), "utf8"));
const { kinds, overall } = loadKinds(), held = loadHeldCounts(loadClaimHistory())!;

describe("kinds of idea", () => {
  it("reads the published tallies", () => {
    expect(kinds.map(kind => [kind.id, kind.held, kind.tested])).toEqual([
      ["situational", 81, 155], ["rest_fatigue", 11, 36], ["matchup", 13, 25], ["streak_momentum", 11, 23], ["official_referee", 9, 12], ["travel", 4, 4], ["weather_park", 0, 1],
    ]);
    expect(overall).toEqual({ id: "all", recorded: 287, tested: 256, held: 129 });
    expect(kinds.reduce((sum, kind) => sum + kind.held, 0)).toBe(file.overall.n_confirmed);
    expect(kinds.reduce((sum, kind) => sum + kind.recorded, 0)).toBe(file.overall.n);
  });

  it("draws the kinds with enough tests and prints the other two as text", () => {
    const { container } = render(<KindsOfIdea kinds={kinds} overall={overall} held={held} />);
    expect([...container.querySelectorAll("[data-row]")].map(row => row.getAttribute("data-row"))).toEqual(["official_referee", "situational", "matchup", "streak_momentum", "rest_fatigue", "all"]);
    expect(screen.getByRole("heading", { name: "Rest and fatigue: 11 of 36 tests held, the lowest share of the 5 kinds drawn. All kinds together: 129 of 256" })).toBeVisible();
    expect(container.querySelector("figcaption")).toHaveTextContent("Too few to read, so not drawn: travel (4 of 4), weather and park (0 of 1).");
    expect(container.querySelector("figcaption")).toHaveTextContent("4 of the 5 intervals by kind contain the overall share of 50%.");
    expect(within(container.querySelector("details")!).getAllByRole("row", { hidden: true })).toHaveLength(kinds.length + 2);
  });

  it("tells the four counts of ideas that held apart", () => {
    expect(held).toEqual({ tested: { held: 129, total: 256 }, families: { held: 121, total: 259 }, runs: { held: 130, total: 287 }, ledgers: { held: 168, total: 1290 }, artifacts: 1 });
    const sentence = heldCountsSentence(held);
    for (const part of ["129 of 256 tests", "121 of 259 claim families", "130 of 287 recorded runs", "with 1 counted as held although", "168 of 1,290 rows"]) expect(sentence).toContain(part);
    expect(heldCountsSentence({ ...held, artifacts: 0 })).not.toContain("artifact");
  });

  it("shows nothing when the file is missing", () => {
    expect(render(<KindsOfIdea kinds={[]} overall={null} held={null} />).container).toBeEmptyDOMElement();
  });
});
