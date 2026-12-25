import { describe, expect, it } from "vitest";
import { snapshot } from "./labHelpers";
import { buildNbaLineupResearch, type LineupSource } from "./researchNbaLineups";

const data = snapshot<LineupSource>("lineup_synergy");
const analysis = buildNbaLineupResearch(data, snapshot("ctx_lineup_proxy"), snapshot("atlas_nba_teams_manifest"));

describe("selected five-player lineups", () => {
  it("separates the observed direction from the sign of the residual", () => {
    const selected = (sign: string) => analysis.rows.flatMap((r, i) => r.lineup?.sign === sign ? [i] : []);
    expect(selected("Negative to positive")).toEqual([4, 9, 10, 12, 14]);
    expect(selected("Positive to negative")).toEqual([19, 20, 21]);
    expect(selected("Both positive")).toHaveLength(10);
    expect(selected("Both negative")).toHaveLength(5);
    expect(analysis.rows[1].values).toMatchObject({ reversal: 0, residual: 20.67, observed: 27.3, expected: 6.62 });
    expect(analysis.rows[19].values).toMatchObject({ reversal: 1, residual: -14.74, observed: -9.51, expected: 5.23 });
    expect(analysis.populationDefinition?.status).toBe("unpublished");
    expect(analysis.scope).toContain("102 qualified");
  });

  it("resets source indexes in the bottom list and separates generating the file from playing the games", () => {
    expect(analysis.asOf).toBe("2026-07-25");
    for (const [i, row] of analysis.rows.entries()) {
      const path = i < 15 ? `top[${i}]` : `bottom[${i - 15}]`;
      expect(row.definition?.observationWindow).toBe("2024-25");
      expect(row.sourcePaths).toContain(`${path}.expected_net_per48`);
      expect(row.sourcePaths).toContain(`${path}.net_per48`);
      expect(row.sourcePaths).toContain(`${path}.synergy_residual`);
      expect(row.note).toContain("for identity only");
      expect(row.lineup?.selection).not.toContain("Unknown");
    }
    expect(analysis.rows[19].lineup?.selection).toBe("Houston Rockets - Bottom residuals #5");
    expect(analysis.rows[19].values.minutes_per_game).toBe(323.2 / 27);
  });

  it("keeps a published zero distinct from a missing rate and does not infer a missing residual", () => {
    const top = [0, -0, null, undefined, Infinity, "4", -1].map((n, i) => ({
      members: ["a", "b", "c", "d", "e"], min: 25, n_games: 0,
      expected_net_per48: i === 1 ? 1 : n, net_per48: i === 1 ? n : 2,
    }));
    const rows = buildNbaLineupResearch({ top, bottom: [] }).rows;
    expect(rows.map(r => r.values.reversal)).toEqual([0, 0, null, null, null, null, 1]);
    expect(rows[0].lineup?.sign).toBe("Zero endpoint");
    expect(rows[2].lineup?.sign).toBe("Missing rate");
    expect(rows.every(r => r.group === "Missing residual" && r.values.residual === null && r.values.minutes_per_game === null)).toBe(true);
    expect(rows[0].lineup?.selection).toContain("Unknown team");
  });
});
