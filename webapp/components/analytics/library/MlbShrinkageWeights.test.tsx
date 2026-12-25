import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mlbShrinkageAnalysis } from "@/lib/analytics/researchMlbShrinkage";
import { buildLabCSV } from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";

const analysis = mlbShrinkageAnalysis();
function openPage(params: Record<string, string> = {}) {
  window.history.replaceState(null, "", "/analytics/research/" + analysis.id + "/?" + new URLSearchParams(params));
  render(<ResearchDetail analysis={analysis} related={[]} />);
}
const weights = () => screen.getByRole("region", { name: "Rate weights" });
const population = () => screen.getByRole("combobox", { name: "Population" });
const search = () => screen.getByRole("textbox", { name: "Search analysis rows" });

describe("Published shrinkage comparisons", () => {
  it("shows both sides of each weight, sorts by group weight and restores focus", () => {
    openPage();
    expect(weights()).toHaveTextContent("28.13% across 113 source rows");
    expect(within(weights()).getAllByRole("button")).toHaveLength(12);
    const trigger = within(weights()).getByRole("button", { name: /Inspect Drew Millas/ });
    expect(trigger).toHaveTextContent("Raw 21.2%Shrunk 25.28%Change +4.08 pp");
    expect(trigger).toHaveTextContent("Raw weight 41.2%Group weight 58.8%");
    for (let i = 0; i < 2; i++) {
      trigger.focus();
      fireEvent.click(trigger);
      expect(screen.getByRole("region", { name: "Selected measurement" })).toHaveFocus();
    }
    const selected = screen.getByRole("region", { name: "Selected measurement" });
    expect(selected).toHaveTextContent("groups[0].biggest_regressors[0].n");
    fireEvent.keyDown(selected, { key: "Escape" });
    expect(trigger).toHaveFocus();
    fireEvent.change(population(), { target: { value: "partition=umpire_ooz" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Measurement" }), { target: { value: "group_weight" } });
    const lowest = Math.min(...analysis.rows.slice(12, 24).map(r => r.values.n!));
    expect(within(weights()).getAllByRole("button")[0]).toHaveTextContent(lowest.toLocaleString("en-US") + " pitches");
    expect(weights()).toHaveTextContent("Change -2.79 pp");
    expect(weights()).toHaveTextContent("2,830.5");
  });

  it("keeps the combined table in source order without a pooled distribution", () => {
    openPage({ population: "all", view: "scatter" });
    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Order" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Scatter plot" })).toBeNull();
    expect(screen.queryByText("Median")).toBeNull();
    fireEvent.change(search(), { target: { value: "carlos perez" } });
    expect(screen.getByRole("button", { name: /Inspect Carlos.*1277/ })).toBeVisible();
    expect(screen.getByRole("button", { name: /Inspect Carlos.*2234/ })).toBeVisible();
  });

  it("restores older group and row links and exports the original paths and both weights", () => {
    const row = analysis.rows[24];
    openPage({ group: row.group, row: row.id });
    expect(population()).toHaveValue("partition=platoon_vs_lhp");
    expect(screen.getByRole("region", { name: "Selected measurement" })).toHaveTextContent(row.label);
    expect(weights()).toHaveTextContent("105 plate appearances");
    const csv = buildLabCSV(analysis, [row]);
    expect(csv).toContain("Group mean weight");
    expect(csv).toContain(String(row.values.raw_weight));
    expect(csv).toContain("groups[2].biggest_regressors[0].n");
    expect(csv).toContain("2022-2023");
  });

  it("distinguishes an old cross-group search from a new search in the default group", () => {
    openPage({ q: "Rosenberg" });
    expect(population()).toHaveValue("all");
    expect(screen.getByRole("table")).toHaveTextContent("Randy Rosenberg");
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    fireEvent.change(search(), { target: { value: "Rosenberg" } });
    expect(screen.getByText(/No published rows match/)).toBeVisible();
    expect(new URLSearchParams(window.location.search).get("population")).toBe("partition=catcher_ooz");
  });
});
