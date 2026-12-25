import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { getBasketballDepthResearch } from "@/lib/analytics/researchBasketballDepth";
import { researchComparisonPolicy } from "@/lib/analytics/researchComparisonPolicy";
import { NbaVenueGaps } from "./NbaVenueGaps";
import ResearchDetail from "./ResearchDetail";

const analysis = getBasketballDepthResearch().find(a => a.id === "nba-venue-box-profile")!;
const path = "/analytics/research/nba-venue-box-profile/";
const population = () => screen.getByRole("combobox", { name: "Population" });
const selected = () => screen.getByRole("region", { name: "Selected measurement" });

beforeEach(() => window.history.replaceState(null, "", path));

describe("NBA venue windows", () => {
  it("shows both directions across seasons only, then opens the matching season and measurement", () => {
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(population()).toHaveValue("partition=pooled");
    expect(screen.getByRole("status")).toHaveTextContent("15 matching rows");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Steals" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Measurement" }), { target: { value: "away_mean" } });
    fireEvent.click(screen.getByText("7 of 15 categories changed sign across seasons"));
    expect(screen.getAllByRole("button", { name: /^Inspect .+, 20/ })).toHaveLength(21);
    const choice = screen.getByRole("button", { name: "Inspect Rebounds, 2024-25, -0.541%" });
    choice.focus();
    fireEvent.click(choice);
    expect(population()).toHaveValue("partition=2024-25");
    expect(screen.getByRole("textbox")).toHaveValue("");
    expect(screen.getByRole("combobox", { name: "Measurement" })).toHaveValue("relative_gap");
    expect(selected()).toHaveFocus();
    expect(selected()).toHaveTextContent("13,170");
    expect(selected()).toHaveTextContent("by_season.2024-25.league_deltas.reb.delta");
    expect(new URLSearchParams(location.search).get("row")).toBe("2024-25-reb");
    choice.focus();
    fireEvent.click(choice);
    expect(selected()).toHaveFocus();
    fireEvent.keyDown(selected(), { key: "Escape" });
    expect(choice).toHaveFocus();
    fireEvent.change(population(), { target: { value: "all" } });
    expect(screen.getByRole("status")).toHaveTextContent("60 matching rows");
    expect(screen.queryByRole("region", { name: "Measurement summary" })).toBeNull();
    expect(within(screen.getByRole("table")).getAllByText("Pooled seasons")).toHaveLength(12);
  });

  it("restores a legacy pooled row and clears it on season change", () => {
    window.history.replaceState(null, "", path + "?view=table&group=Pooled+player-game+means&row=pooled-oreb");
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(selected()).toHaveTextContent("Offensive rebounds");
    expect(selected()).toHaveTextContent("-1.503%");
    fireEvent.change(population(), { target: { value: "partition=2023-24" } });
    expect(screen.queryByRole("region", { name: "Selected measurement" })).toBeNull();
    expect(screen.getByRole("table")).toHaveTextContent("0.914%");
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(population()).toHaveValue("partition=pooled");
  });

  it("excludes missing seasons from complete cases and never counts zero or a pooled sign", () => {
    const rows = analysis.rows.map(row => {
      const overrides: Record<string, number | null> = { "2023-24-reb": null, "2023-24-oreb": 0, "pooled-pts": -1 };
      return row.id in overrides ? { ...row, values: { ...row.values, relative_gap: overrides[row.id] } } : row;
    });
    render(<NbaVenueGaps rows={rows} populations={researchComparisonPolicy(rows, analysis).populations} onInspect={() => {}} />);
    fireEvent.click(screen.getByText("5 of 14 categories changed sign across seasons"));
    expect(screen.queryByRole("button", { name: /^Inspect (Rebounds|Offensive rebounds|Points),/ })).toBeNull();
  });
});
