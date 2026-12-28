import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import pack from "@/public/data/showcase/soccer_calibration_pack.json";
import { minuteAnalysis } from "@/lib/analytics/researchSoccerMinutes";
import { buildLabCSV } from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";

const analysis = minuteAnalysis(pack);
const chart = () => screen.getByRole("region", { name: "Minute contributions" });
const bars = () => within(chart()).getAllByRole("button");

beforeEach(() => {
  window.history.replaceState(null, "", "/analytics/research/" + analysis.id + "/");
});

describe("soccer minute overview", () => {
  it("keeps time order and the full scale when the ranking is sorted and searched", () => {
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(chart()).toHaveTextContent("37.48 pp");
    expect(chart()).toHaveTextContent("882 exclusions");
    expect(bars()).toHaveLength(6);
    expect(bars()[5]).toHaveAccessibleName(/75-90 minutes.*390 rows.*48.24 pp.*5.56 pp/);
    fireEvent.change(screen.getByRole("combobox", { name: "Measurement" }), { target: { value: "contribution" } });
    expect(bars()[0]).toHaveTextContent("0-14");
    expect(document.querySelector(".lab-rank")).toHaveTextContent("45-59 minutes");
    const original = bars()[5].querySelector<HTMLElement>("[style]")!.style.width;
    expect(parseFloat(original)).toBeCloseTo(70.8, 0);
    fireEvent.change(screen.getByRole("textbox", { name: "Search analysis rows" }), { target: { value: "75-90" } });
    expect(bars()).toHaveLength(1);
    expect(bars()[0].querySelector<HTMLElement>("[style]")!.style.width).toBe(original);
    expect(bars()[0]).toHaveTextContent("5.56 pp");
    expect(chart()).toHaveTextContent("3,383 of 4,265");
    expect(chart()).toHaveTextContent("A full bar represents 7.85 pp");
  });

  it("matches a single minute against interval boundaries, including interior minutes", () => {
    render(<ResearchDetail analysis={analysis} related={[]} />);
    const search = screen.getByRole("textbox", { name: "Search analysis rows" });
    for (const [query, label] of [["0", "0-14"], ["14", "0-14"], ["15", "15-29"], ["minute 47", "45-59"], ["90 min", "75-90"]]) {
      fireEvent.change(search, { target: { value: query } });
      expect(bars()).toHaveLength(1);
      expect(bars()[0]).toHaveTextContent(label);
    }
    fireEvent.change(search, { target: { value: "91" } });
    expect(within(chart()).queryByRole("button")).toBeNull();
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  });

  it("preserves old minute queries and returns focus after repeated inspection", () => {
    window.history.replaceState(null, "", "?q=75-91&row=Published+minute+buckets-5");
    render(<ResearchDetail analysis={analysis} related={[]} />);
    const selected = screen.getByRole("region", { name: "Selected measurement" });
    expect(selected).toHaveTextContent("75-90 minutes");
    expect(selected).toHaveTextContent("minute_ece.buckets[5].ece");
    const button = bars()[0];
    button.focus();
    fireEvent.click(button);
    expect(selected).toHaveFocus();
    fireEvent.keyDown(selected, { key: "Escape" });
    expect(button).toHaveFocus();
  });

  it("exports full-sample fractions and indexed inputs when a single range is visible", () => {
    const row = analysis.rows[1];
    const csv = buildLabCSV(analysis, [row]);
    expect(csv).toContain("Weighted contribution (pp; raw value)");
    expect(csv).toContain(String(row.values.contribution));
    expect(csv).toContain("minute_ece.buckets[1].minute_hi");
    expect(csv).toContain("minute_ece.overall_weighted_ece");
    expect(csv).toContain("2026-09-16");
    expect(csv).toContain("3,383 of 4,265");
  });
});
