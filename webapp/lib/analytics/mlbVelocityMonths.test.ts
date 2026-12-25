import { describe, expect, it } from "vitest";
import { snapshot } from "./labHelpers";
import { velocityWindow, type VelocitySnapshot } from "./mlbVelocityMonths";
import { getMultisportDepthResearch } from "./researchMultisportDepth";

const data = snapshot<VelocitySnapshot>("mlb_velo_bands");
const bands = getMultisportDepthResearch().find(a => a.id === "mlb-velocity-band-concentration")!;
const row = (code: string) => bands.rows.find(r => r.label === code)!;

describe("MLB monthly medians", () => {
  it("preserves the original band rows and uses exactly the 62 published cells", () => {
    expect(bands.rows).toHaveLength(13);
    let cells = 0;
    for (const [i, band] of data.velo_band_shares_by_pitch_type.entries()) {
      const r = row(band.pitch_type);
      expect(r.id).toBe(r.group + "-" + i);
      expect(r.values.n).toBe(band.n);
      expect(r.values.largest_share).toBeCloseTo(Math.max(...Object.values(band.band_share_pct)) / 100, 6);
      const j = data.monthly_drift_by_pitch_type.findIndex(s => s.pitch_type === band.pitch_type);
      for (const [k, cell] of (data.monthly_drift_by_pitch_type[j]?.months ?? []).entries()) {
        const key = ["apr", "may", "jun", "jul", "aug", "sep"][cell.month - 4];
        expect(r.values[key + "_mph"]).toBe(cell.median_velo);
        expect(r.values[key + "_n"]).toBe(cell.n);
        expect(r.sourcePaths).toContain(`monthly_drift_by_pitch_type[${j}].months[${k}]`);
        cells++;
      }
    }
    expect(cells).toBe(62);
  });

  it("distinguishes signed endpoint movement from the span of the monthly medians", () => {
    expect(row("KC").values).toMatchObject({ apr_sep_change: 0.1, six_month_range: 1.4, jun_mph: 84, aug_mph: 82.6 });
    expect(row("FS").values).toMatchObject({ apr_sep_change: -0.2, six_month_range: 0.8 });
    expect(bands.rows.filter(r => r.values.apr_sep_change != null)).toHaveLength(10);
  });

  it("keeps April and May for FO and leaves absent observations blank", () => {
    expect(row("FO").values).toMatchObject({
      n: 721, apr_n: 223, may_n: 213, apr_mph: 84.1, may_mph: 83.2,
      jun_n: null, sep_mph: null, apr_sep_change: null, six_month_range: null,
    });
    for (const code of ["FA", "EP"]) {
      expect(row(code).values).toMatchObject({ apr_n: null, may_mph: null, apr_sep_change: null, six_month_range: null });
      expect(row(code).sourcePaths?.some(path => path.startsWith("monthly"))).toBe(false);
    }
  });

  it("treats a real zero change differently from missing or under-floor months", () => {
    const months = [9, 5, 7, 8, 6, 4].map(month => ({ month, median_velo: 88, n: 200 }));
    const get = () => velocityWindow({ ...data, monthly_drift_by_pitch_type: [{ pitch_type: "FF", months }] }, "FF").values;
    expect(get()).toMatchObject({ apr_sep_change: 0, six_month_range: 0 });
    months[2].n = 199;
    expect(get()).toMatchObject({ jul_n: null, jul_mph: null, apr_sep_change: null, six_month_range: null });
    months.splice(2, 1);
    expect(get().apr_sep_change).toBeNull();
  });
});
