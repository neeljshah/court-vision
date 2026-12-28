import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPitchProfilesLabDataset } from "@/lib/analytics/labPitchProfiles";
import { getAtlasPackResearch } from "@/lib/analytics/researchAtlasPacks";
import { multisportResearch } from "@/lib/analytics/researchMultisport";
import MeasurementLab from "./lab/MeasurementLab";
import * as table from "./lab/LabTable";
import ResearchDetail from "./library/ResearchDetail";

const lab = getPitchProfilesLabDataset();
const atlas = getAtlasPackResearch().find(a => a.id === "mlb-pitch-type-atlas-measurements")!;
const ranges = multisportResearch().find(a => a.id === "mlb-velocity-shape")!;
const pick = (code: string) => within(screen.getByRole("group", { name: "Pitch types" }))
  .getByRole("button", { name: new RegExp("^" + code + " ") });
const open = () => fireEvent.click(screen.getByText("Choose pitch types"));
const url = () => new URL(window.location.href).searchParams;

beforeEach(() => window.history.replaceState(null, "", "/analytics/research/" + atlas.id + "/"));
afterEach(() => vi.restoreAllMocks());

describe("pitch picker", () => {
  it("keeps atlas selection, inspection, URL and export together", () => {
    const csv = vi.spyOn(table, "exportLabCSV").mockImplementation(() => undefined);
    render(<ResearchDetail analysis={atlas} related={[]} />);
    open();
    fireEvent.click(pick("CH"));
    fireEvent.click(pick("FS"));
    expect(url().get("q")).toBe("CH, FS");
    expect(pick("CH")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Data table" }));
    fireEvent.click(screen.getByRole("button", { name: "Inspect pitch type CH" }));
    expect(screen.getByRole("link", { name: "Open entity card" })).toHaveAttribute("href", "/analytics/players/mlb_pitch/ch");
    fireEvent.click(pick("CH"));
    expect(url().has("row")).toBe(false);
    expect(screen.queryByRole("region", { name: "Selected measurement" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(csv.mock.calls[0][1].map(row => row.label)).toEqual(["pitch type FS"]);
    fireEvent.click(screen.getByRole("button", { name: "Clear pitches" }));
    expect(url().has("q")).toBe(false);
  });

  it("offers only available types and calls out absent rows in a saved comparison", () => {
    window.history.replaceState(null, "", "?q=CH,SC");
    render(<ResearchDetail analysis={ranges} related={[]} />);
    expect(screen.getByText("No row in this group for SC.")).toBeVisible();
    open();
    expect(screen.getByRole("group", { name: "Pitch types" }).children).toHaveLength(16);
    expect(pick("CH")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /SC Screwball/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(pick("CH")).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText(/No row in this group/)).toBeNull();
  });

  it("keeps distinct UN and UNK samples in lab rows and preserves their absent speeds", () => {
    window.history.replaceState(null, "", "/analytics/lab/?dataset=pitch-profiles&q=un&view=table");
    render(<MeasurementLab data={{ datasets: [lab], novel: [] }} />);
    open();
    expect(pick("UN")).toHaveAttribute("aria-pressed", "true");
    expect(pick("UNK")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(pick("UNK"));
    expect(url().get("q")).toBe("UN, UNK");
    const result = within(screen.getByRole("table"));
    expect(result.getAllByRole("button", { name: /^Inspect / })).toHaveLength(2);
    expect(result.getAllByRole("cell", { name: "Unavailable" })).toHaveLength(12);
    expect(result.getByRole("cell", { name: "13" })).toBeVisible();
    expect(result.getByRole("cell", { name: "2,544" })).toBeVisible();
    fireEvent.change(screen.getByRole("textbox", { name: "Search measurement rows" }), { target: { value: "changeup" } });
    expect(pick("CH")).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "Inspect UN" })).toBeNull();
    expect(screen.getByRole("button", { name: "Inspect CH (changeup)" })).toBeVisible();
  });
});
