import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { getMultisportDepthResearch } from "@/lib/analytics/researchMultisportDepth";
import { buildLabCSV } from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";

const analysis = getMultisportDepthResearch().find(a => a.id === "mlb-velocity-band-concentration")!;
const articles = () => screen.getAllByRole("article", { name: /monthly speeds/ });

beforeEach(() => {
  window.history.replaceState(null, "", "/analytics/research/" + analysis.id + "/");
  render(<ResearchDetail analysis={analysis} related={[]} />);
  fireEvent.click(screen.getByText("Monthly release speeds"));
});

describe("Monthly release speeds", () => {
  it("keeps noncomparable types visible after sorting and opens the source row", () => {
    expect(screen.getByText(/9 of 10 matching pitch types/)).toBeVisible();
    fireEvent.change(screen.getByRole("combobox", { name: "Measurement" }), { target: { value: "six_month_range" } });
    expect(articles()).toHaveLength(13);
    expect(articles()[0]).toHaveAccessibleName("KC monthly speeds");
    expect(articles()[0]).toHaveTextContent("1.4 mph");
    fireEvent.click(within(articles()[0]).getByRole("button"));
    const selected = screen.getByRole("region", { name: "Selected measurement" });
    expect(selected).toHaveFocus();
    expect(selected).toHaveTextContent("monthly_drift_by_pitch_type[8].months[2]");
  });

  it("restores focus when a pitch is inspected a second time", () => {
    const trigger = within(articles()[0]).getByRole("button");
    for (let i = 0; i < 2; i++) {
      trigger.focus();
      fireEvent.click(trigger);
      expect(screen.getByRole("region", { name: "Selected measurement" })).toHaveFocus();
    }
    fireEvent.keyDown(screen.getByRole("region", { name: "Selected measurement" }), { key: "Escape" });
    expect(trigger).toHaveFocus();
  });

  it("matches two-letter codes without incidental group or sample text", () => {
    const input = screen.getByRole("textbox", { name: "Search analysis rows" });
    for (const code of ["ST", "CH", "EP"]) {
      fireEvent.change(input, { target: { value: " " + code.toLowerCase() + " " } });
      expect(articles()).toHaveLength(1);
      expect(articles()[0]).toHaveAccessibleName(code + " monthly speeds");
    }
    fireEvent.change(input, { target: { value: "92-95" } });
    expect(articles().length).toBeGreaterThan(1);
  });

  it("keeps partial coverage in the filter and the download", () => {
    fireEvent.change(screen.getByRole("textbox", { name: "Search analysis rows" }), { target: { value: "FO" } });
    expect(articles()).toHaveLength(1);
    expect(articles()[0]).toHaveTextContent("436 pitches across 2 of 6 months");
    expect(screen.getByText(/No matching pitch type has all six months/)).toBeVisible();
    const csv = buildLabCSV(analysis, analysis.rows.filter(r => r.label === "FO"));
    expect(csv).toContain("monthly_drift_by_pitch_type[10].months[1]");
    expect(csv).toContain("April to September change (mph; raw value)");
    expect(csv).toContain("84.1,223,83.2,213,");
  });
});
