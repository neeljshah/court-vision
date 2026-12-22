import { describe, expect, it } from "vitest";
import { entityMeasurements } from "./entityMeasurements";

function stored(values: unknown[], rank: number, nRanked: number, population = values.length) {
  const rows = values.map((v, i) => ({ entity: String(i), key_numbers: { grass_wr_career: v } }));
  const pct = {
    n_in_pack: population,
    entities: { target: { grass_wr_career: rank } },
    fields: { grass_wr_career: { n_ranked: nRanked } },
  };
  return entityMeasurements("tennis", rows[0], "target", pct, rows).scalars.find(s => s.key === "grass_wr_career");
}

describe("profile counts behind percentile ranks", () => {
  it("measures exact published values before display rounding and excludes missing and nonnumeric entries", () => {
    const s = stored([0.4001, 0.4, 0.4001, 0.4002, null, false, NaN, "0.4", Infinity], 50, 4);
    expect(s?.value).toBe("40.0%");
    expect(s?.counts).toEqual({ lower: 1, same: 2, higher: 1 });
  });

  it("uses the stored midpoint rule with nearest-even rounding, including measured zeros", () => {
    expect(stored([0, 0.1, 0.2, 0.3], 12, 4)?.counts).toEqual({ lower: 0, same: 1, higher: 3 });
    expect(stored([0.1, 0, 0.2, 0.3], 38, 4)?.counts).toEqual({ lower: 1, same: 1, higher: 2 });
  });

  it("keeps the published rank but withholds counts if the rank, denominator or pack size disagrees", () => {
    const values = [0, 0.1, 0.2, 0.3];
    expect(stored(values, 13, 4)?.percentile).toBe(13);
    expect(stored(values, 13, 4)?.counts).toBeUndefined();
    expect(stored(values, 12, 3)?.counts).toBeUndefined();
    expect(stored(values, 12, 4, 5)?.counts).toBeUndefined();
  });

  it("uses only measured MLB peers from the same group and includes all ties in the percentile", () => {
    const rows = ["pitch_type:CH", "pitch_type:KC", "pitch_type:FF", "pitch_type:CS", "team:KC", "count:0-2"]
      .map((entity, i) => ({ entity, key_numbers: { n_pitches: [8, 8, 9, null, 8, 1][i] } }));
    const value = (entries: typeof rows) => entityMeasurements("mlb_pitch", rows[0], "ch", null, entries)
      .scalars.find(s => s.key === "n_pitches");
    expect(value(rows)).toMatchObject({ percentile: 66.666667, nRanked: 3, counts: { lower: 0, same: 2, higher: 1 } });
    expect(value([rows[0], rows[4]])?.counts).toBeUndefined();
  });
});
