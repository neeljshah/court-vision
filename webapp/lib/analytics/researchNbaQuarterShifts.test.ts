import { describe, expect, it } from "vitest";
import source from "@/public/data/showcase/nba_q4_shift.json";
import { buildNbaQuarterShifts } from "./researchNbaQuarterShifts";

describe("Q4 per-36 selections", () => {
  const analysis = buildNbaQuarterShifts(source);
  it("retains each published selection and the independent precision of the change", () => {
    const { rows } = analysis;
    expect(rows).toHaveLength(60);
    expect(new Set(rows.map(r => r.label)).size).toBe(59);
    expect(rows.filter(r => r.values.published_shift !== r.values.shift)).toHaveLength(11);
    expect(rows.filter(r => r.label === "Micah Potter").map(r => r.id)).toEqual(["pts-19", "ast-11"]);
    expect(rows[4].values).toMatchObject({ published_shift: 7.72, shift: 7.71, early_rate: 23.03, q4_rate: 30.74, q4_games: 53 });
    expect(rows[4].values.relative_shift).toBeCloseTo(7.71 / 23.03, 12);
    for (const row of rows) {
      const [stat, index] = row.id.split("-");
      const faller = stat === "pts" && Number(index) >= 15;
      const field = `${stat}_shift` as "pts_shift" | "ast_shift" | "reb_shift";
      const list = faller ? source.pts_shift.top_fallers : source[field].top_risers;
      const position = faller ? Number(index) - 15 : Number(index);
      expect(row.label).toBe(list[position].player_name);
      expect(row.values.published_shift).toBe(list[position].shift);
      expect(row.sourcePaths).toContain(`${field}.${faller ? "top_fallers" : "top_risers"}[${position}].shift`);
    }
    expect(analysis.scope).toContain("409 of 626");
    expect(analysis.scope).toContain("100 minutes across Q1-Q3");
    expect(analysis.scope).toContain("2024-25, 2025-26");
    expect(analysis.asOf).toBeUndefined();
  });

  it("keeps missing operands separate and only divides by a finite nonzero baseline", () => {
    const values = (patch: Record<string, unknown>) => buildNbaQuarterShifts({
      ...source, pts_shift: { ...source.pts_shift, top_risers: [{ ...source.pts_shift.top_risers[4], ...patch }] },
    }).rows[0].values;
    expect(values({ shift: null, q4_games: -1 })).toMatchObject({ published_shift: null, shift: 7.71, q4_games: null });
    expect(values({ q13_pts_per36: 0 })).toMatchObject({ shift: 30.74, relative_shift: null });
    expect(values({ shift: 0, q4_pts_per36: 0 })).toMatchObject({ published_shift: 0, relative_shift: -1 });
    for (const missing of [null, NaN, Infinity, "2", undefined]) {
      expect(values({ q4_pts_per36: missing })).toMatchObject({ shift: null, published_shift: 7.72, relative_shift: null });
      expect(values({ q13_pts_per36: missing })).toMatchObject({ shift: null, published_shift: 7.72, relative_shift: null });
    }
  });
});
