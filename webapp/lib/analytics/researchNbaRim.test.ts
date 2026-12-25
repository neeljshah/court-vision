import { describe, expect, it } from "vitest";
import source from "@/public/data/showcase/rim_deterrence.json";
import { buildRimProfileLabDataset } from "./labRimProfile";
import { buildNbaRimResearch } from "./researchNbaRim";
import { displayMeasurement } from "./labTypes";

describe("opponent rim changes by season", () => {
  const analysis = buildNbaRimResearch(source);
  it("counts direction pairs per selected list rather than pooling qualifiers", () => {
    expect(analysis.rimSeasons).toEqual([
      { season: "2025-26", selected: 15, qualified: 370, both: 10, mixed: 5, mixedPositive: 4, unchanged: 0, higherShare: 0, missing: 0 },
      { season: "2024-25", selected: 15, qualified: 387, both: 11, mixed: 4, mixedPositive: 2, unchanged: 0, higherShare: 0, missing: 0 },
    ]);
    expect(analysis.rows).toHaveLength(30);
    expect(new Set(analysis.rows.map(r => r.label)).size).toBe(26);
    expect(analysis.scope).toContain("500 on-court minute floor");
    expect(analysis.caveat).toContain("off-court minutes");
    expect(analysis.asOf).toBeUndefined();
  });

  it("preserves the Lab identities and windows, reversing the source deltas only for the research reductions", () => {
    const lab = buildRimProfileLabDataset(source);
    analysis.rows.forEach((row, i) => {
      const original = lab.rows[i];
      const block = i < 15 ? 0 : 1;
      const leader = source.seasons[block].leaders[i % 15];
      expect(row).toMatchObject({ id: original.id, group: original.group, label: original.label, definition: original.definition });
      expect(row.values).toMatchObject({
        share_on: leader.rim_share_allowed_on, share_off: leader.rim_share_allowed_off, minutes: leader.min_on,
        frequency_reduction: -leader.delta, efg_reduction: -leader.rim_efg_delta, source_rank: leader.rank,
      });
      expect(row.sourcePaths).toContain(`seasons[${block}].leaders[${i % 15}].rim_efg_delta`);
    });
    const row = analysis.rows[2];
    expect(row.label).toBe("Dorian Finney-Smith");
    expect(row.values.two_axis_pressure).toBe(0.00625);
    expect(displayMeasurement(row.values.two_axis_pressure, analysis.fields[0])).toBe("0.625 pp");
  });

  it("keeps unavailable, flat, reverse and offsetting cases distinct without reconstructing absent values", () => {
    const leaders = [
      { delta: -0.01 }, { delta: null, rim_efg_delta: 0.02 }, { delta: -0.01, rim_efg_delta: NaN },
      { delta: 0, rim_efg_delta: -0.03 }, { delta: -0.02, rim_efg_delta: 0 },
      { delta: 0.01, rim_efg_delta: 0.03 }, { delta: -0.02, rim_efg_delta: 0.02 },
    ].map((entry, i) => ({ ...entry, player_name: `Player ${i}`, rim_share_allowed_on: 0.1, rim_share_allowed_off: 0.2 }));
    const fixture = buildNbaRimResearch({ seasons: [{ season: "Example", leaders }] });
    expect(fixture.rimSeasons![0]).toMatchObject({ both: 0, mixed: 1, mixedPositive: 0, unchanged: 2, higherShare: 1, missing: 3, qualified: null });
    expect(fixture.rows[0].values).toMatchObject({ source_rank: null, efg_reduction: null, two_axis_pressure: null, minutes: null });
    expect(fixture.rows[1].values.frequency_reduction).toBeNull();
    expect(fixture.rows[6].values.two_axis_pressure).toBe(0);
    expect(fixture.rows[6].values.frequency_reduction).toBe(0.02);
  });
});
