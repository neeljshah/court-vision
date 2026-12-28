import { describe, expect, it } from "vitest";
import pack from "@/public/data/showcase/soccer_calibration_pack.json";
import { minuteAnalysis, type MinutePack } from "./researchSoccerMinutes";
import { resolveResearchOperands } from "./researchOperandBindings";

const analysis = minuteAnalysis(pack);

describe("soccer minute contributions", () => {
  it("uses inclusive integer labels for half-open buckets and distinguishes the two denominators", () => {
    expect(analysis.asOf).toBe("2026-09-16");
    expect(analysis.scope).toContain("3,383 of 4,265 rows (79.32%)");
    expect(analysis.scope).toContain("882 exclusions");
    expect(analysis.caveat).toContain("Draws score 0.5");
    expect(analysis.rows.map(row => row.label)).toEqual([
      "0-14 minutes", "15-29 minutes", "30-44 minutes", "45-59 minutes", "60-74 minutes", "75-90 minutes",
    ]);
    analysis.rows.forEach((row, i) => {
      expect(row.id).toBe("Published minute buckets-" + i);
      expect(row.bindingValues).toMatchObject({ included: 3383, total: 4265, minute_hi: pack.minute_ece.buckets[i].minute_hi });
      expect(resolveResearchOperands(analysis, row).map(r => r.rowSourcePath ?? r.sourcePath))
        .toEqual(["mean_p", "mean_y", "ece", "n"].map(k => `minute_ece.buckets[${i}].${k}`).concat("minute_ece.n"));
    });
  });

  it("weights the recorded gap rather than a difference between rounded means", () => {
    expect(analysis.rows[1].values).toMatchObject({ signed_gap: 0.3546, ece: 0.3547 });
    expect(analysis.rows[1].values.contribution).toBeCloseTo(595 * 0.3547 / 3383, 12);
    expect(analysis.rows.map(r => Number((r.values.contribution! * 100).toFixed(2))))
      .toEqual([5.64, 6.24, 5.65, 7.85, 6.54, 5.56]);
    const sum = analysis.rows.reduce((total, r) => total + r.values.contribution!, 0);
    expect(sum).toBeCloseTo(0.37481061, 8);
    expect(analysis.minuteSummary?.weightedGap).toBe(0.3748);
  });

  it("distinguishes unreported fields, empty intervals, real zeros and missing support", () => {
    const data: MinutePack = { n_rows: 10, minute_ece: { n: 10, overall_weighted_ece: null, buckets: [
      { minute_lo: 0, minute_hi: 15, n: 0 },
      { minute_lo: 15, minute_hi: 30, n: 3, mean_p: 0, mean_y: 0, ece: 0 },
      { minute_lo: 30, minute_hi: 45, n: 7, mean_p: 0.4, mean_y: null },
    ] } };
    const result = minuteAnalysis(data);
    expect(result.minuteSummary?.weightedGap).toBeNull();
    expect(result.rows[0].values).toMatchObject({ n: 0, support_share: 0, signed_gap: null, ece: null, contribution: null });
    expect(result.rows[1].values).toMatchObject({ signed_gap: 0, ece: 0, contribution: 0 });
    expect(result.rows[2].values).toMatchObject({ support_share: 0.7, signed_gap: null, contribution: null });
    for (const n of [0, null, 9, 11]) {
      const bad = minuteAnalysis({ ...data, minute_ece: { ...data.minute_ece, n } });
      expect(bad.rows.every(r => r.values.support_share === null && r.values.contribution === null)).toBe(true);
    }
    data.minute_ece.buckets[0].n = null;
    expect(minuteAnalysis(data).rows[0].values.n).toBeNull();
    expect(minuteAnalysis(data).rows[1].values.contribution).toBeNull();
  });
});
