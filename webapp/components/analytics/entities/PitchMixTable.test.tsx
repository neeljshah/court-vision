import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { entityMeasurements } from "@/lib/analytics/entityMeasurements";
import manifest from "../../../public/data/showcase/atlas_mlb_pitch_manifest.json";
import { EntityMeasurements } from "./EntityMeasurements";

const sourceArtifact = "webapp/public/data/showcase/atlas_mlb_pitch_manifest.json";

function profile(entity: string) {
  const entry = manifest.entries.find(item => item.entity === entity)!;
  render(<EntityMeasurements measurements={entityMeasurements("mlb_pitch", entry, entity)}
    sourceArtifact={sourceArtifact} asOf={entry.as_of} />);
}

function table(label = "Pitch outcome mix") {
  return screen.getByRole("table", { name: label + " distribution" });
}

function checkRows(element: HTMLElement, labels: string[], values: (number | null)[]) {
  const rows = within(element).getAllByRole("row");
  expect(rows.map(row => within(row).getByRole("rowheader").textContent)).toEqual(labels);
  rows.forEach((row, index) => {
    const value = values[index];
    const cell = within(row).getByRole("cell");
    expect(cell).toHaveTextContent(value === null ? "Unavailable" : value.toFixed(1) + "%");
    const bar = cell.querySelector<HTMLElement>("[aria-hidden] > span");
    if (value === null) expect(bar).toBeNull();
    else expect(bar?.style.width).toBe(value + "%");
  });
}

const outcomes = ["Ball", "Strike", "In play"];
const leverage = ["Pitcher ahead", "Even count", "Pitcher behind"];

describe("MLB profile pitch shares", () => {
  it.each([
    ["count:3-2", [23, 48.3, 28.8]],
    ["count:3-0", [39.3, 57.2, 3.4]],
    ["pitch_type:FF", [34, 49.6, 16.4]],
    ["pitch_type:CH", [40.7, 40.1, 19.2]],
    ["team:ATL", [36.4, 46.6, 17]],
    ["pitch_type:SC", [57.1, null, 42.9]],
    ["pitch_type:PO", [100, null, null]],
    ["pitch_type:UN", [92.3, 7.7, null]],
  ] as [string, (number | null)[]][])("uses the published shares in one order without rescaling %s", (entity, values) => {
    profile(entity);
    checkRows(table(), outcomes, values);
  });

  it("preserves the recorded zero, sample size, definitions and receipt", () => {
    profile("pitch_type:PO");
    const countTable = table("Pitch share by count leverage");
    checkRows(countTable, leverage, [54.7, 45.3, 0]);
    expect(countTable.closest("section")).toHaveTextContent("before the pitch");
    const section = table().closest("section")!;
    expect(section).toHaveTextContent("53 pitches");
    expect(section).toHaveTextContent("fouls");
    fireEvent.click(within(section).getByRole("button"));
    expect(section).toHaveTextContent("n=53");
    expect(section).toHaveTextContent("2025-09-28");
    expect(within(section).getByRole("link", { name: sourceArtifact })).toHaveAttribute("href", "/data/showcase/atlas_mlb_pitch_manifest.json");
  });

  it("retains invalid shares as gaps without using unknown keys or inferring sample size", () => {
    const entry = { entity: "pitch_type:EX", key_numbers: { n_pitches: null,
      outcome_mix_pct: { strike: 0, ball: NaN, "in-play": 103, extra: 20 } } };
    render(<EntityMeasurements measurements={entityMeasurements("mlb_pitch", entry, "ex")} sourceArtifact={sourceArtifact} />);
    checkRows(table(), outcomes, [null, 0, null]);
    expect(table().closest("section")).not.toHaveTextContent(/\d+ pitches/);
  });

  it("keeps a wholly unavailable mix out of the distribution count", () => {
    for (const mix of [{}, { ball: -1, "in-play": Infinity }, { unexpected: 33 }, [10], "0"]) {
      const entry = { entity: "team:EX", key_numbers: { outcome_mix_pct: mix } };
      const data = entityMeasurements("mlb_pitch", entry, "ex");
      expect(data.distributions).toHaveLength(0);
      expect(data.unavailable.map(item => item.key)).toContain("outcome_mix_pct");
    }
  });
});
