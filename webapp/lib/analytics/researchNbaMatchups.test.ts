import { describe, expect, it } from "vitest";
import grid from "@/public/data/showcase/nba_matchup_grid.json";
import { matchupScoring, nbaTeamMeetings } from "./nbaTeamMeetings";
import { buildMatchupResearch } from "./researchNbaMatchups";

const teams = new Map<string, string>();
const data = buildMatchupResearch(grid, teams);
const boston = nbaTeamMeetings(grid, "BOS", "DEN")!;

describe("points across recorded meetings", () => {
  it("derives a whole-point split only where both rounded inputs and the game count support it", () => {
    expect(matchupScoring(boston)).toEqual({ first: 631, second: 643, firstAverage: 631 / 6, secondAverage: 643 / 6 });
    expect(matchupScoring({ ...boston, total: 0, margin: 0 })).toMatchObject({ first: 0, second: 0 });
    for (const change of [{ total: null }, { margin: null }, { total: NaN }, { margin: Infinity },
      { games: 0 }, { games: 100 }, { games: 4.5 }, { margin: 212.5 }, { total: 212.34 },
      { total: 212.333 }, { margin: -2.17 }]) {
      expect(matchupScoring({ ...boston, ...change })).toBeNull();
    }
  });

  it("round-trips each rate and reverses team identities across the published grid", () => {
    expect(data.rows).toHaveLength(435);
    expect(data.rows.reduce((n, row) => n + row.values.meetings!, 0)).toBe(3611);
    for (const [i, row] of data.rows.entries()) {
      const [a, b] = row.label.split(" vs ");
      const { first_ppg: first, second_ppg: second, mean_total: total, mean_margin: margin, meetings } = row.values;
      const swapped = matchupScoring(nbaTeamMeetings(grid, b, a)!)!;
      expect([row.id, first, second]).toEqual([`matchup-${i}`, swapped.secondAverage, swapped.firstAverage]);
      expect(Math.abs(first! + second! - total!)).toBeLessThanOrEqual(.005000001);
      expect(Math.abs(first! - second! - margin!)).toBeLessThanOrEqual(.005000001);
      expect(swapped.first + swapped.second).toBe(Math.round(total! * meetings!));
    }
  });

  it("distinguishes equal scoring averages from individual game margins", () => {
    const even = data.rows.filter(row => row.values.absolute_margin === 0);
    expect(even).toHaveLength(5);
    expect(even[0]).toMatchObject({ label: "ATL vs GSW", values: { mean_total: 241.33, first_ppg: 724 / 6, second_ppg: 724 / 6 } });
    expect(even[0].sourcePaths).toContain("pairings[8].mean_margin");
    expect(even[0].note).toContain("do not imply tied games");
    expect(data.interpretation).toContain("cannot tell us how close");
    expect(data.formula).not.toContain("closeness");
  });

  it("excludes unsupported totals from both sides of the pool and preserves independently verified margins", () => {
    const pairs = grid.pairings.filter(r => [r.row, r.col].includes("BOS") && [r.row, r.col].some(c => ["DEN", "LAL"].includes(c)));
    const changed = pairs.map(r => r.row === "DEN" ? { ...r, mean_total: null } : r);
    const partial = buildMatchupResearch({ ...grid, pairings: changed }, teams);
    expect(partial.rows[0].values).toMatchObject({ mean_margin: -2, mean_total: null, first_ppg: null, second_ppg: null, total_vs_pool: null, pool_mean: 219.33 });
    expect(partial.rows[1].values.total_vs_pool).toBeCloseTo(0);
    const marginMissing = pairs.map(r => r.row === "DEN" ? { ...r, mean_margin: -2 } : r);
    expect(buildMatchupResearch({ ...grid, pairings: marginMissing }, teams).rows[0].values)
      .toMatchObject({ mean_margin: null, absolute_margin: null, mean_total: 212.33, first_ppg: null, second_ppg: null });
    for (const pairings of [pairs.slice(1), [...pairs, pairs[0]]]) {
      const result = buildMatchupResearch({ ...grid, pairings }, teams);
      expect(result.rows.map(r => r.label)).toEqual(["BOS vs LAL"]);
    }
  });
});
