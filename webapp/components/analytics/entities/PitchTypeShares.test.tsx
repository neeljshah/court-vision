import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildCountContext } from "@/lib/analytics/countContext";
import { entityMeasurements } from "@/lib/analytics/entityMeasurements";
import { pitchTypeShares } from "@/lib/analytics/pitchTypeShares";
import atlas from "../../../public/data/showcase/atlas_mlb_pitch_manifest.json";
import counts from "../../../public/data/showcase/mlb_count_leverage.json";
import { EntityMeasurements } from "./EntityMeasurements";

const sourceArtifact = "webapp/public/data/showcase/atlas_mlb_pitch_manifest.json";
const ff = { type: "FF", pitches: 220235, asOf: "2025-09-28",
  shares: new Map([["pitcher_ahead", 27.6], ["even", 43.3], ["pitcher_behind", 29]]) };

function renderProfile(entity: string) {
  const entry = atlas.entries.find(item => item.entity === entity)!;
  return render(<EntityMeasurements measurements={entityMeasurements("mlb_pitch", entry, entity)}
    sourceArtifact={sourceArtifact} asOf={entry.as_of} />);
}

describe("pitch shares by count group", () => {
  it("links the published 2025 samples through all 12 pre-pitch counts and all 19 types", () => {
    const exact = counts.by_exact_count;
    expect(new Set(exact.map(row => [row.balls, row.strikes].join("-"))).size).toBe(12);
    for (const row of exact) {
      const entry = atlas.entries.find(item => item.entity === `count:${row.balls}-${row.strikes}`)!;
      expect(entry.key_numbers.n_pitches).toBe(row.n);
      expect(entry.as_of).toBe(ff.asOf);
    }
    const types = atlas.entries.filter(entry => entry.entity.startsWith("pitch_type:"));
    expect(types).toHaveLength(19);
    expect(types.reduce((sum, entry) => sum + entry.key_numbers.n_pitches, 0)).toBe(counts.n_pitches_total);
    expect(counts.n_pitches_valid_count).toBe(counts.n_pitches_total);
    const groups = counts.by_leverage_class.filter(group => group.overlapping === false);
    expect(groups).toHaveLength(3);
    for (const group of groups) {
      expect(group.n).toBe(exact.filter(row => row.leverage_class === group.class).reduce((sum, row) => sum + row.n, 0));
    }
    expect(groups.reduce((sum, group) => sum + group.n - group.pitch_type_n, 0))
      .toBe(types.find(entry => entry.entity === "pitch_type:UNK")!.key_numbers.n_pitches);
  });

  it("uses each shared count with two denominators, excludes missing types and links the generation date", () => {
    renderProfile("pitch_type:FF");
    const summary = screen.getByText("How often was FF thrown in each count group?");
    fireEvent.click(summary);
    const table = screen.getByRole("table", { name: "FF shares by pre-pitch count group" });
    const rows = within(table).getAllByRole<HTMLTableRowElement>("row");
    expect(rows.map(row => Array.from(row.cells, cell => cell.textContent))).toEqual([
      ["Pitcher", "Of all FF", "Of group"],
      ["Ahead", "27.6%60,824 of 220,235", "29.80%60,824 of 204,107"],
      ["Even", "43.3%95,441 of 220,235", "31.30%95,441 of 304,924"],
      ["Behind", "29.0%63,970 of 220,235", "35.25%63,970 of 181,462"],
    ]);
    const panel = summary.closest("details")!;
    expect(panel).toHaveTextContent("exclude 2,544 pitches");
    fireEvent.click(within(panel).getByRole("button"));
    expect(panel).toHaveTextContent("Snapshot generated");
    expect(panel).toHaveTextContent("2026-07-25");
    expect(within(panel).getByRole("link", { name: /mlb_count_leverage/ })).toHaveAttribute("href", "/data/showcase/mlb_count_leverage.json");
  });

  it("offers both percentages only for the ten complete types and never for a team or count", () => {
    const matched = [];
    for (const entry of atlas.entries) {
      const { container, unmount } = renderProfile(entry.entity);
      if (Array.from(container.querySelectorAll("summary")).some(el => el.textContent?.includes("count group"))) matched.push(entry.entity);
      unmount();
    }
    expect(matched.sort()).toEqual(["CH", "CU", "FC", "FF", "FS", "KC", "SI", "SL", "ST", "SV"].map(t => "pitch_type:" + t));
  });

  it("withholds a comparison if the snapshot, support, share or partition changes", () => {
    const data = buildCountContext(counts);
    expect(pitchTypeShares({ ...ff, pitches: ff.pitches + 1 }, data)).toBeNull();
    expect(pitchTypeShares({ ...ff, asOf: undefined }, data)).toBeNull();
    expect(pitchTypeShares(ff, { ...data, asOf: null })).toBeNull();
    expect(pitchTypeShares({ ...ff, shares: new Map() }, data)).toBeNull();
    const [first, ...rest] = data.classes;
    const pitch = first.pitchMix.find(item => item.pitchType === "FF")!;
    for (const change of [
      { pitchTypeN: first.n }, { pitchTypeN: null }, { overlapping: true }, { pitchMix: [] },
      { pitchMix: [pitch, pitch] }, { pitchMix: [{ ...pitch, n: null }] }, { pitchMix: [{ ...pitch, pct: 29 }] },
    ]) expect(pitchTypeShares(ff, { ...data, classes: [{ ...first, ...change }, ...rest] })).toBeNull();
    expect(pitchTypeShares(ff, { ...data, classes: [first, ...data.classes] })).toBeNull();
  });
});
