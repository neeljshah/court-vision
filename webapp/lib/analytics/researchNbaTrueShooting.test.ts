import { describe, expect, it } from "vitest";
import { snapshot } from "./labHelpers";
import { resolveResearchOperands } from "./researchOperandBindings";
import { trueShootingResearch, type ShootingContextSource } from "./researchNbaTrueShooting";

const raw = snapshot<ShootingContextSource>("ctx_player_splits");
const analysis = trueShootingResearch(raw);
const cell = (n: number, ts_pct: number | null, insufficient = false) => ({ n, ts_pct, insufficient });
const testRow = (a: ReturnType<typeof cell>, b: ReturnType<typeof cell>, delta: number | null) => {
  const player = structuredClone(raw.players[0]);
  player.splits.rest = { b2b: a, rest2plus: b, delta_ts_pct: delta };
  return trueShootingResearch({ ...raw, players: [player] }).rows[0];
};

describe("true shooting contexts", () => {
  it("preserves all published comparisons, game counts, dates and exact input paths", () => {
    expect(analysis.fields).toHaveLength(22);
    expect(analysis.rows).toHaveLength(50);
    expect(analysis.scope).toContain("2023-24, 2024-25, 2025-26");
    expect(analysis.asOf).toBeUndefined();
    const groups = ["Opponent tier", "Venue", "Team schedule"];
    expect(groups.map(group => analysis.rows.filter(r => r.group === group).length)).toEqual([20, 14, 16]);
    const excluded = [0, 0, 0];
    analysis.rows.forEach((row, i) => {
      const p = raw.players[i];
      expect(row.id).toBe(`context-${i}`);
      expect(row.label).toBe(p.player_name);
      expect(row.values.games).toBe(p.total_games);
      const splits = [p.splits.opp_def_tier, p.splits.home_away, p.splits.rest];
      const abs = splits.map(split => Math.abs(split.delta_ts_pct!));
      expect(row.values.largest_abs_gap).toBe(Math.max(...abs));
      expect(row.group).toBe(groups[abs.indexOf(Math.max(...abs))]);
      const resolved = resolveResearchOperands(analysis, row);
      expect(resolved.map(v => v.value)).toEqual(splits.map(s => s.delta_ts_pct));
      expect(resolved.map(v => v.rowSourcePath)).toEqual(["opp_def_tier", "home_away", "rest"].map(dim =>
        `players[${i}].splits.${dim}.delta_ts_pct`));
      splits.forEach((split, index) => {
        const rates: number[] = [];
        let games = 0;
        for (const [key, side] of Object.entries(split)) {
          if (!side || typeof side !== "object") continue;
          expect(row.values[key + "_ts"]).toBe(side.ts_pct);
          expect(row.values[key + "_n"]).toBe(side.n);
          rates.push(side.ts_pct!);
          games += side.n!;
        }
        expect(rates[0] - rates[1]).toBeCloseTo(split.delta_ts_pct!, 10);
        excluded[index] += p.total_games! - games;
      });
    });
    expect(excluded).toEqual([3495, 0, 140]);
  });

  it("preserves ties at the publication floor and uses magnitude for negative gaps", () => {
    const row = testRow(cell(10, 0), cell(31, 0.0423), -0.0423);
    expect(row.values.b2b_ts).toBe(0);
    expect(row.group).toBe("Tie");
    expect(row.note).toContain("Venue and Team schedule");
    expect(row.values.largest_abs_gap).toBe(0.0423);
    expect(testRow(cell(10, 0.5), cell(31, 0.5), 0).values.rest_gap).toBe(0);
  });

  it("never promotes a two-split maximum or substitutes for a missing published rate or gap", () => {
    for (const a of [cell(9, 0.3), cell(20, 0.3, true), cell(20, null), cell(20, NaN)]) {
      const row = testRow(a, cell(20, 0.4), -0.1);
      expect(row.group).toBe("Incomplete");
      expect(row.values).toMatchObject({ rest_gap: null, b2b_ts: null, b2b_n: a.n, rest2plus_ts: 0.4, largest_abs_gap: null });
    }
    expect(testRow(cell(25, 0.3), cell(20, 0.4), null).values.largest_abs_gap).toBeNull();
  });
});
