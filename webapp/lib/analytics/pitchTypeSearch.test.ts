import { describe, expect, it } from "vitest";
import { getPitchProfilesLabDataset } from "./labPitchProfiles";
import { getAtlasPackResearch } from "./researchAtlasPacks";
import { multisportResearch } from "./researchMultisport";
import { getMultisportDepthResearch } from "./researchMultisportDepth";
import { pitchSearchNames, pitchSelection, rowPitchCode } from "./pitchTypeSearch";
import { researchRowMatcher } from "./searchText";
import { labRowMatcher, readLabViewState } from "@/components/analytics/lab/labViewState";

const lab = getPitchProfilesLabDataset();
const data = { datasets: [lab], novel: [] };
const atlas = getAtlasPackResearch();
const pitchAtlas = atlas.find(a => a.id === "mlb-pitch-type-atlas-measurements")!;
const mix = multisportResearch().find(a => a.id === "mlb-pitch-mix-concentration")!;
const ranges = multisportResearch().find(a => a.id === "mlb-velocity-shape")!;
const bands = getMultisportDepthResearch().find(a => a.id === "mlb-velocity-band-concentration")!;

describe("pitch type queries", () => {
  it.each([lab, mix, pitchAtlas, ranges, bands])("matches available codes and pitch names in $id", dataset => {
    const find = (query: string) => dataset.rows.filter(
      dataset === lab ? labRowMatcher(query, dataset.id) : researchRowMatcher(query, dataset.id),
    ).map(rowPitchCode).sort();
    const codes = dataset.rows.map(rowPitchCode);
    expect(codes).not.toContain(undefined);
    for (const [code, name] of Object.entries(pitchSearchNames)) {
      const expected = codes.includes(code) ? [code] : [];
      expect(find(" " + code.toLowerCase() + " ")).toEqual(expected);
      expect(find(name)).toEqual(code === "FA" ? ["FA", "FF"] : expected);
    }
    expect(find("CH, fs, CH")).toEqual(["CH", "FS"]);
    expect(find("Changeup, Splitter")).toEqual(["CH", "FS"]);
    expect(find("four seam fastball")).toEqual(["FF"]);
    expect(find("pitch type CH")).toEqual(["CH"]);
    expect(find("ZZ")).toEqual([]);
    expect(find("")).toHaveLength(dataset.rows.length);
  });

  it("distinguishes missing classifications from the published unknown code", () => {
    for (const [query, expected] of [["UN", 13], ["UNK", 2544], ["SC", 7], ["CH", 71270]] as const) {
      const [row] = pitchAtlas.rows.filter(researchRowMatcher(query, pitchAtlas.id));
      expect(row.values.n_pitches).toBe(expected);
      expect(row.href).toBe("/analytics/players/mlb_pitch/" + query.toLowerCase());
      expect(mix.rows.filter(researchRowMatcher(query, mix.id))[0].values.n).toBe(expected);
    }
  });

  it("restores only lab rows included by the saved code comparison", () => {
    const ff = lab.rows[0].id;
    const read = (query: string) => readLabViewState("?" + new URLSearchParams({ dataset: lab.id, q: query, row: ff }), data);
    expect(read("CH").selectedId).toBeNull();
    expect(read("CH, FF").selectedId).toBe(ff);
    expect(read("four-seam fastball").selectedId).toBe(ff);
    expect(read("fastball").selectedId).toBe(ff);
    expect(read("FA").selectedId).toBeNull();
  });

  it("preserves ordinary group searches and leaves non-pitch datasets alone", () => {
    expect(pitchSelection("92-95")).toEqual([]);
    expect(pitchSelection("2025")).toEqual([]);
    expect(bands.rows.filter(researchRowMatcher("92-95", bands.id)).length).toBeGreaterThan(1);
    expect(lab.rows.filter(labRowMatcher("2025 Statcast", lab.id))).toHaveLength(19);
    expect(lab.rows.filter(labRowMatcher("CH", "other"))).toHaveLength(19);
    const teams = atlas.find(a => a.id === "mlb-team-pitch-atlas-measurements")!;
    expect(teams.rows.find(r => r.label === "team KC" && researchRowMatcher("KC", teams.id)(r))?.href)
      .toBe("/analytics/players/mlb_pitch/team_kc");
  });
});
