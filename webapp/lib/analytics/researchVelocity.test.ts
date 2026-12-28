import { describe, expect, it } from "vitest";
import pack from "@/public/data/showcase/statcast_showcase.json";
import { velocityAnalysis } from "./researchVelocity";
import { resolveResearchOperands } from "./researchOperandBindings";
import { researchRowMatcher } from "./searchText";

const analysis = velocityAnalysis(pack);
const sample = { pitch_type: "CH", p10: 80.5, p50: 86.3, p90: 90.1, n: 20 };

describe("MLB velocity percentiles", () => {
  it("retains all 16 source rows and records the separate observation counts", () => {
    expect(analysis.rows).toHaveLength(16);
    expect(analysis.scope).toContain("690,470 of 693,037 pitches (99.63%)");
    expect(analysis.scope).toContain("UNK (2,544 pitches), UN (13 pitches), SC (7 pitches)");
    expect(analysis.scope).toContain("3 pitches lack a release speed");
    expect(analysis.scope).toContain("Exact dates are unavailable");
    analysis.rows.forEach((row, i) => {
      const { pitch_type, ...values } = pack.velo_percentiles_by_pitch_type[i];
      expect(row.id).toBe("2025 pitch types-" + i);
      expect(row.label).toBe(pitch_type);
      expect(row.values).toMatchObject(values);
      const operands = resolveResearchOperands(analysis, row);
      expect(operands).toHaveLength(4);
      expect(operands.every(o => o.resolved && o.rowSourcePath?.startsWith(`velo_percentiles_by_pitch_type[${i}].`))).toBe(true);
    });
  });

  it("computes distances from tenths and preserves equal spans and medians", () => {
    const values = (label: string) => analysis.rows.find(r => r.label === label)!.values;
    expect(values("CH")).toMatchObject({ p50: 86.3, spread: 9.6, asymmetry: -2, upperShare: 38 / 96 });
    expect(values("FS")).toMatchObject({ p50: 86.3, spread: 8.7, asymmetry: 0.5 });
    expect(values("FF")).toMatchObject({ n: 220233, spread: 6.4, asymmetry: 0, upperShare: 0.5 });
    expect(values("SV").spread).toBe(values("FF").spread);
    const flat = velocityAnalysis({ ...pack, velo_percentiles_by_pitch_type: [{ ...sample, p10: 85, p50: 85, p90: 85 }] });
    expect(flat.rows[0].values).toMatchObject({ spread: 0, asymmetry: 0, upperShare: null });
  });

  it.each([{ p10: null }, { p50: NaN }, { p90: 79 }, { p10: -1 }, { n: null }, { n: 19 }, { n: 21.5 }])(
    "withholds shapes for unsupported inputs %o", change => {
      const result = velocityAnalysis({ ...pack, velo_percentiles_by_pitch_type: [{ ...sample, ...change }] });
      expect(result.rows[0].values).toMatchObject({ spread: null, asymmetry: null, upperShare: null });
      expect(result.rows[0].note).not.toMatch(/null|NaN/);
    },
  );

  it("avoids inferring total coverage from inconsistent or duplicate counts", () => {
    for (const patch of [
      { n_pitches: null }, { n_pitches: 0 }, { n_pitches: 693038 },
      { velo_percentiles_by_pitch_type: [sample, sample] },
      { velo_percentiles_by_pitch_type: [{ ...sample, n: 80000 }] },
      { velo_percentiles_by_pitch_type: [{ ...sample, n: null }] },
    ]) expect(velocityAnalysis({ ...pack, ...patch }).scope).toContain("Overall coverage is unavailable");
  });

  it("matches exact codes and comma-separated lists without changing other pages", () => {
    const find = (q: string) => analysis.rows.filter(researchRowMatcher(q, analysis.id)).map(r => r.label);
    expect(find(" ch ")).toEqual(["CH"]);
    expect(find("ch, FS,CH")).toEqual(["CH", "FS"]);
    expect(find("sinker")).toEqual(["SI"]);
    expect(find("2025")).toHaveLength(16);
    expect(find("SC")).toEqual([]);
    expect(analysis.rows.filter(researchRowMatcher("CH", "other"))).toHaveLength(16);
  });
});
