import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import snapshot from "@/public/data/showcase/mlb_count_leverage.json";
import { buildCountContext } from "@/lib/analytics/countContext";
import * as table from "../lab/LabTable";
import { PitchMixComparison } from "./PitchMixComparison";

const data = buildCountContext(snapshot);
const list = () => within(screen.getByRole("list", { name: "Pitch types by count group" })).getAllByRole("listitem");

describe("Pitch mix by count", () => {
  it("shows the largest gap first, including counts and all three denominators", () => {
    render(<PitchMixComparison data={data} />);
    const items = list();
    expect(items).toHaveLength(10);
    const first = within(items[0]);
    expect(first.getByRole("heading")).toHaveTextContent("Sinker SI");
    for (const n of ["181,462", "304,924", "204,107"]) expect(screen.getByText(n + " classified")).toBeVisible();
    expect(first.getByText("34,992")).toBeVisible();
    expect(first.getByText("21,700")).toBeVisible();
    expect(items[0]).toHaveTextContent("-8.65 pp");
    expect(items[0]).toHaveTextContent("16.54%");
    expect(screen.getByText("1,580 missing type")).toBeVisible();
  });

  it("exports the chosen order, the raw fractions and the indexed source fields", () => {
    const download = vi.spyOn(table, "exportLabCSV").mockImplementation(() => undefined);
    try {
      render(<PitchMixComparison data={data} />);
      fireEvent.change(screen.getByRole("combobox", { name: "Sort pitch types" }), { target: { value: "ahead" } });
      expect(list()[0]).toHaveTextContent("Four-Seam Fastball");
      fireEvent.click(screen.getByRole("button", { name: "Export pitch mix CSV" }));
      const [dataset, rows] = download.mock.calls[0];
      const csv = table.buildLabCSV(dataset, rows);
      expect(rows[0].id).toBe("FF");
      expect(csv).toContain("2026-07-25T11:13:19.794315+00:00");
      expect(csv).toContain("by_leverage_class[0].pitch_mix_top[1]");
      expect(csv).toContain(String(21700 / 204107 - 34992 / 181462));
      expect(csv).not.toContain("by_leverage_class[3]");
    } finally { download.mockRestore(); }
  });

  it("keeps missing endpoint counts out of the gap and distinguishes absent classes", () => {
    const [behind, even, ahead] = data.classes;
    const { rerender } = render(<PitchMixComparison data={{ ...data, classes: [behind, even, { ...ahead, pitchMix: [] }] }} />);
    expect(list()[0]).toHaveTextContent("Gap unavailable");
    rerender(<PitchMixComparison data={{ ...data, classes: [behind, even] }} />);
    expect(screen.queryByRole("button", { name: "Export pitch mix CSV" })).toBeNull();
  });
});
