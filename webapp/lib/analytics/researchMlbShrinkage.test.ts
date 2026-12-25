import { describe, expect, it } from "vitest";
import source from "@/public/data/showcase/mlb_shrinkage.json";
import { mlbShrinkageAnalysis, shrinkageRows } from "./researchMlbShrinkage";
import { researchComparisonPolicy } from "./researchComparisonPolicy";
import { resolveResearchOperands } from "./researchOperandBindings";

const a = mlbShrinkageAnalysis();
const [catchers] = source.groups;

describe("MLB shrinkage support", () => {
  it("uses separate populations and the original row IDs, rates and observation window", () => {
    const policy = researchComparisonPolicy(a.rows, a);
    expect(policy.compatible).toBe(false);
    expect(policy.populations.map(p => [p.label, p.rowCount])).toEqual([
      ["Catchers", 12], ["Umpires", 12], ["Batters vs LHP", 12],
    ]);
    expect(a.asOf).toBe(source.observation_window.as_of);
    let index = 0;
    source.groups.forEach((g, i) => g.biggest_regressors.forEach((entry, j) => {
      const row = a.rows[index];
      expect(row.id).toBe(g.label + "-" + index++);
      expect(policy.populations[i].rowIds).toContain(row.id);
      expect(row.bindingValues?.name).toBe(entry.name);
      expect(row.values.raw_rate).toBe(entry.raw_rate);
      expect(row.values.shrunk_rate).toBe(entry.shrunk_rate);
      expect(row.values.regression).toBeCloseTo(entry.shrunk_rate - entry.raw_rate, 8);
      expect(row.values.group_weight).toBeCloseTo(g.kappa / (entry.n + g.kappa), 10);
      expect(row.values.raw_weight! + row.values.group_weight!).toBeCloseTo(1, 12);
      expect(Math.abs(row.values.raw_weight! * entry.raw_rate + row.values.group_weight! * g.pooled_mean - entry.shrunk_rate)).toBeLessThan(0.0001);
      const operands = resolveResearchOperands(a, row);
      expect(operands.every(o => o.resolved && o.rowSourcePath?.startsWith(`groups[${i}].`))).toBe(true);
      expect(row.sourcePaths).toContain(`groups[${i}].biggest_regressors[${j}].n`);
    }));
    expect(a.rows).toHaveLength(36);
  });

  it("does not reconstruct a published estimate or merge repeated names", () => {
    const miller = a.rows.find(row => row.label === "Bill Miller")!;
    expect(miller.values.shrunk_rate).toBe(0.3012);
    const repeated = a.rows.filter(row => row.label.startsWith("Carlos P"));
    expect(repeated.map(row => row.values.n)).toEqual([1277, 2234]);
    expect(new Set(repeated.map(row => row.label)).size).toBe(2);
  });

  it("keeps zero rates and missing inputs distinct", () => {
    const entry = { name: "One", n: 15, raw_rate: 0, shrunk_rate: 0.1 };
    const [zero, missing, invalid] = shrinkageRows([{ ...catchers, biggest_regressors: [
      entry, { ...entry, raw_rate: null, n: null }, { ...entry, shrunk_rate: 2, n: -1 },
    ] }]);
    expect(zero.values.regression).toBe(0.1);
    for (const row of [missing, invalid]) {
      expect(row.values).toMatchObject({ n: null, raw_weight: null, group_weight: null, regression: null, absolute_regression: null });
    }
    for (const kappa of [null, 0, NaN, -2, Infinity]) {
      const [row] = shrinkageRows([{ ...catchers, kappa, biggest_regressors: [entry] }]);
      expect(row.values).toMatchObject({ raw_weight: null, group_weight: null, shrunk_rate: 0.1 });
    }
  });

  it("does not pool an unrecognized rate group", () => {
    const rows = shrinkageRows([{ ...catchers, key: "another" }]);
    expect(researchComparisonPolicy(rows, a).compatibility).toBe("unknown");
  });
});
