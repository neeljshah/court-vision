import { describe, expect, it } from "vitest";
import grid from "@/public/data/showcase/nba_matchup_grid.json";
import atlas from "@/public/data/showcase/atlas_nba_teams_manifest.json";
import { nbaScoringExtremes, nbaTeamMeetings } from "./nbaTeamMeetings";

const left = { row: "BOS", col: "DEN", n_meetings: 6, mean_total: 212.33, mean_margin: -2 };
const right = { ...left, row: "DEN", col: "BOS", mean_margin: 2 };
const fixture = { pairings: [left, right], mask: { min_meetings: 2 } };

describe("opponent scoring extremes", () => {
  const teams = ["BOS", "DEN", "ATL"];
  const other = [{ ...left, col: "ATL", mean_total: 0 }, { ...right, row: "ATL", mean_total: 0 }];
  const read = (pairings: unknown[]) => nbaScoringExtremes({ ...fixture, pairings }, "BOS", teams);

  it("keeps zero and shows a constant set of totals once in code order", () => {
    const result = read([...fixture.pairings, ...other]);
    expect(result?.groups.map(g => g.total)).toEqual([212.33, 0]);
    expect(result).toMatchObject({ count: 2, cutoff: null, seasons: null });
    const same = read([...fixture.pairings, ...other].map(r => ({ ...r, mean_total: 0 })));
    expect(same?.groups).toHaveLength(1);
    expect(same?.groups[0].pairs.map(p => p.b)).toEqual(["ATL", "DEN"]);
  });

  it("does not promote a runner-up when even one opponent cannot be verified", () => {
    for (const changes of [[], [left], [left, right, left], [left, { ...right, mean_total: null }],
      [left, { ...right, mean_total: 213 }], [left, { ...right, n_meetings: 5 }]]) {
      expect(read([...other, ...changes])).toBeNull();
    }
    expect(nbaScoringExtremes(grid, "DEN", ["DEN", "ATL", "ATL"])).toBeNull();
    expect(nbaScoringExtremes(grid, "DEN", ["NYK", "ATL", "BOS"])).toBeNull();
  });
});

describe("recorded NBA team meetings", () => {
  it("uses the ordered row without doubling the meetings or borrowing the atlas cutoff", () => {
    expect(nbaTeamMeetings(grid, "BOS", "DEN")).toEqual({
      a: "BOS", b: "DEN", games: 6, total: 212.33, margin: -2, minimum: 2,
      seasons: "2023-24, 2024-25, 2025-26", cutoff: "2026-04-12",
    });
    expect(nbaTeamMeetings(grid, "DEN", "BOS")).toMatchObject({ games: 6, total: 212.33, margin: 2 });
    expect(nbaTeamMeetings(grid, "ATL", "GSW")).toMatchObject({ games: 6, total: 241.33, margin: 0 });
  });

  it("reconciles the public grid with every atlas team and the total number of two-team games", () => {
    let games = 0;
    let pairs = 0;
    for (const team of atlas.entries) {
      let teamGames = 0;
      for (const other of atlas.entries) {
        if (team.entity === other.entity) continue;
        const match = nbaTeamMeetings(grid, team.entity, other.entity)!;
        expect(match.total).toBeTypeOf("number");
        expect(match.margin).toBeTypeOf("number");
        teamGames += match.games;
        if (team.entity < other.entity) {
          games += match.games;
          pairs++;
        }
      }
      expect(teamGames).toBe(team.key_numbers.games_total);
    }
    expect(pairs).toBe(435);
    expect(games).toBe(grid.input_coverage.games_two_team);
  });

  it("requires distinct codes, a published floor and one matching row in each direction", () => {
    for (const value of [null, {}, { ...fixture, mask: {} }, { ...fixture, mask: { min_meetings: 7 } }]) {
      expect(nbaTeamMeetings(value, "BOS", "DEN")).toBeNull();
    }
    for (const pairings of [[left], [left, left, right], [left, { ...right, n_meetings: 5 }],
      [left, right].map(r => ({ ...r, n_meetings: 1 })), [left, right].map(r => ({ ...r, n_meetings: 2.5 }))]) {
      expect(nbaTeamMeetings({ ...fixture, pairings }, "BOS", "DEN")).toBeNull();
    }
    expect(nbaTeamMeetings(grid, "BOS", "BOS")).toBeNull();
    expect(nbaTeamMeetings(grid, "BOS", undefined)).toBeNull();
    expect(nbaTeamMeetings(grid, "Boston Celtics", "DEN")).toBeNull();
  });

  it("leaves missing or conflicting measurements and invalid coverage unavailable independently", () => {
    const read = (change: object) => nbaTeamMeetings({ ...fixture,
      pairings: [left, { ...right, ...change }], input_coverage: { date_max: "2026-02-30", seasons: [] },
    }, "BOS", "DEN");
    expect(read({ mean_total: null })).toMatchObject({ total: null, margin: -2, cutoff: null, seasons: null });
    expect(read({ mean_total: 214 })).toMatchObject({ total: null, margin: -2 });
    for (const mean_margin of [-2, Number.NaN, null, "2"]) {
      expect(read({ mean_margin })).toMatchObject({ total: 212.33, margin: null });
    }
  });
});
