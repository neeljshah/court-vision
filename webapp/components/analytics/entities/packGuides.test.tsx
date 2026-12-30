import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PackGuide, binCounts } from "./PackGuide";
import { calibrationGuide, packGuide, quantile, sampleLine, type GuideEntry } from "./packGuides";

const entries = (file: string) => (JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", file), "utf8")) as { entries: GuideEntry[] }).entries;
const of = (all: GuideEntry[], kind: string) => all.filter((entry) => entry.entity.startsWith(`${kind}:`));

it("puts every value in one bin and reads quartiles", () => {
  expect(binCounts([0, 1, 2, 3, 4], 2)).toEqual([2, 3]);
  expect(binCounts([5, 5], 4)).toEqual([2, 0, 0, 0]);
  expect(quantile([4, 1, 2, 3], 0.5)).toBe(2.5);
});

it("builds a guide for every group from its manifest", () => {
  const pitch = entries("atlas_mlb_pitch_manifest.json"), calibration = entries("atlas_calibration_manifest.json");
  const guides = [
    packGuide("nba_players", entries("atlas_nba_manifest.json")), packGuide("nba_teams", entries("atlas_nba_teams_manifest.json")),
    packGuide("mlb_batters", entries("atlas_mlb_batters_manifest.json")), packGuide("soccer", entries("atlas_soccer_manifest.json")),
    packGuide("tennis", entries("atlas_tennis_manifest.json")),
    ...["pitch_type", "team", "count"].map((kind) => packGuide("mlb_pitch", of(pitch, kind))),
    ...(["time_checkpoint", "prob_band"] as const).map((kind) => calibrationGuide(kind, calibration.filter((entry) => entry.card_type === kind))),
  ];
  for (const guide of guides) {
    const text = [guide!.measures, guide!.floor, guide!.example, guide!.spread?.title].join(" ");
    expect(text).not.toMatch(/undefined|NaN|null|\b[a-z]+_[a-z]+\b/);
    if (process.env.SHOW) console.log(text);
  }
});

it("recounts the players' worked example and labels the chart", () => {
  const all = entries("atlas_nba_manifest.json"), rate = (entry: GuideEntry) => entry.key_numbers.career_pts_per36 as number;
  const most = [...all].sort((a, b) => (b.key_numbers.career_minutes as number) - (a.key_numbers.career_minutes as number))[0];
  const guide = packGuide("nba_players", all)!;
  expect(guide.example).toContain(`above ${all.filter((entry) => rate(entry) < rate(most)).length} of ${all.length} players`);
  render(<PackGuide guide={guide} />);
  expect(screen.getByRole("img", { name: new RegExp(`${all.length} values from .* ${most.entity} is at`) })).toBeInTheDocument();
  expect(binCounts(guide.spread!.values).reduce((a, b) => a + b)).toBe(all.length);
});

it("states a sample or the floor for every card, and stops on a changed floors sentence", () => {
  const files = { nba_players: "nba", nba_teams: "nba_teams", mlb_batters: "mlb_batters", mlb_pitch: "mlb_pitch", soccer: "soccer", tennis: "tennis", calibration: "calibration" };
  for (const [pack, file] of Object.entries(files)) for (const entry of entries(`atlas_${file}_manifest.json`)) expect(sampleLine(pack, entry)).toMatch(/\d/);
  expect(() => packGuide("nba_players", [{ ...entries("atlas_nba_manifest.json")[0], floors: "changed" }])).toThrow(/floors sentence/);
});
