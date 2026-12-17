import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeComparisonPack, type ComparisonEntity, type RawManifest } from "./comparisonData";
import { isPitchTypeComparisonEntity, pitchCountComparison } from "./pitchCountComparison";

const entity = (slug: string, values: Record<string, unknown>, floors = "published floor", asOf = "2025-09-28"): ComparisonEntity => ({
  slug, name: slug.toUpperCase(), sourceEntity: `pitch_type:${slug.toUpperCase()}`, values, percentiles: {}, floors, asOf,
});

describe("pitchCountComparison", () => {
  it("keeps source percentages, true zero, support, floors, and date unchanged", () => {
    const a = entity("ff", { n_pitches: 220235, count_leverage_pct: { pitcher_ahead: 27.6, even: 43.3, pitcher_behind: 29 } });
    const b = entity("un", { n_pitches: 13, count_leverage_pct: { pitcher_ahead: 53.8, even: 46.2, pitcher_behind: 0 } }, "rare codes retained");
    const result = pitchCountComparison(a, b)!;
    expect(result.rows.map(row => row.key)).toEqual(["pitcher_ahead", "even", "pitcher_behind"]);
    expect(result.rows.map(row => row.b)).toEqual([53.8, 46.2, 0]);
    expect(result.entities).toMatchObject({ a: { nPitches: 220235, floors: "published floor" }, b: { nPitches: 13, floors: "rare codes retained" } });
    expect(result.sameAsOf).toBe(true);
    expect(result.definition).toContain("strikes > balls");
  });

  it("marks missing and invalid nested shares unavailable without renormalizing", () => {
    const a = entity("a", { n_pitches: 10, count_leverage_pct: { pitcher_ahead: 25, even: NaN, pitcher_behind: -1 } });
    const b = entity("b", { n_pitches: 20, count_leverage_pct: { pitcher_ahead: 20, even: 30, pitcher_behind: 101 } });
    const result = pitchCountComparison(a, b)!;
    expect(result.rows).toMatchObject([
      { a: 25, b: 20 }, { a: null, b: 30 }, { a: null, b: null },
    ]);
    expect(result.rows.reduce((sum, row) => sum + (row.a ?? 0), 0)).toBe(25);
  });

  it("returns no panel for team, count-family, or malformed entities", () => {
    const pitch = entity("ff", { n_pitches: 20, count_leverage_pct: { pitcher_ahead: 30, even: 40, pitcher_behind: 30 } });
    const validShape = { n_pitches: 20, count_leverage_pct: { pitcher_ahead: 30, even: 40, pitcher_behind: 30 } };
    expect(pitchCountComparison(pitch, { ...entity("team", validShape), sourceEntity: "team:NYY" })).toBeNull();
    expect(pitchCountComparison(pitch, { ...entity("count", validShape), sourceEntity: "count:1-2" })).toBeNull();
    expect(pitchCountComparison(pitch, { ...entity("unknown", validShape), sourceEntity: undefined })).toBeNull();
    expect(pitchCountComparison(pitch, entity("bad", { n_pitches: Infinity, count_leverage_pct: {} }))).toBeNull();
    for (const n_pitches of [0, -1, .5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(pitchCountComparison(pitch, entity("bad", { ...validShape, n_pitches }))).toBeNull();
    }
    expect(pitchCountComparison(pitch, { ...pitch, sourceEntity: "pitch_type:" })).toBeNull();
  });

  it("keeps a partial map, including a zero, independent of the grouped percentages", () => {
    const a = entity("ff", { n_pitches: 50, count_leverage_pct: { pitcher_behind: 0 }, count_state_pct: { "0-1": 10, "0-0": 0 } });
    const b = entity("ch", { n_pitches: 30, count_leverage_pct: {}, count_state_pct: { "1-1": 100 } });
    const { counts } = pitchCountComparison(a, b)!;
    expect(counts).toHaveLength(12);
    expect(counts.find(row => row.key === "0-0")).toMatchObject({ a: 0, b: null, category: "even" });
    expect(counts.find(row => row.key === "0-1")).toMatchObject({ a: 10, b: null, category: "pitcher_ahead" });
    expect(counts.find(row => row.key === "1-1")).toMatchObject({ a: null, b: 100 });
    expect(counts.find(row => row.key === "3-2")).toMatchObject({ a: null, b: null, category: "pitcher_behind" });
  });

  it("isolates malformed maps and suppresses the breakdown when neither side has support", () => {
    const valid = entity("ff", { n_pitches: 10, count_leverage_pct: {}, count_state_pct: { "0-0": 100 } });
    for (const count_state_pct of [null, [], {}, { "0-0": "10" }, { "0-0": NaN }, { "4-0": 100 }, { "0-1": 85, "1-2": 20 }]) {
      const bad = entity("bad", { n_pitches: 3, count_leverage_pct: { even: 100 }, count_state_pct });
      const result = pitchCountComparison(bad, valid)!;
      expect(result.counts.every(row => row.a === null)).toBe(true);
      expect(result.counts.find(row => row.key === "0-0")?.b).toBe(100);
      expect(result.rows[1].a).toBe(100);
      expect(pitchCountComparison(bad, bad)?.counts).toEqual([]);
    }
  });

  it("recognizes exactly the 19 public pitch-type entries and retains SC support", () => {
    const manifest: RawManifest = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/atlas_mlb_pitch_manifest.json"), "utf8"));
    const { entities: entries } = normalizeComparisonPack("mlb_pitch", manifest, {}, {});
    const pitchTypes = entries.filter(isPitchTypeComparisonEntity);
    expect(pitchTypes).toHaveLength(19);
    expect(entries).toHaveLength(61);
    const sc = pitchTypes.find(entry => entry.sourceEntity === "pitch_type:SC")!;
    expect(sc.values.n_pitches).toBe(7);
    expect(sc.floors).toContain("smallest category n=7 (SC)");
    let published = 0;
    const sparse: string[] = [];
    for (const item of pitchTypes) {
      const result = pitchCountComparison(item, item)!;
      expect(result.rows.every(row => row.a !== null && row.a === row.b)).toBe(true);
      expect(result.entities.a.asOf).toBe("2025-09-28");
      const source = item.values.count_state_pct as Record<string, number>;
      expect(new Set(result.counts.map(row => row.key)).size).toBe(12);
      for (const row of result.counts) {
        expect(row.a).toBe(source[row.key] ?? null);
        expect(row.b).toBe(row.a);
        if (row.a !== null) published++;
      }
      if (result.counts.some(row => row.a === null)) sparse.push(item.slug);
    }
    expect(published).toBe(207);
    expect(sparse.sort()).toEqual(["cs", "kn", "po", "sc", "un"]);
  });
});
