import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { basketballResearch } from "@/lib/analytics/researchBasketball";
import * as table from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";

const analysis = basketballResearch().find(a => a.id === "nba-q4-role-redistribution")!;
const statistic = () => screen.getByRole("combobox", { name: "Statistic" });
const inspector = () => screen.queryByRole("region", { name: "Selected measurement" });
beforeEach(() => window.history.replaceState(null, "", `/analytics/research/${analysis.id}/`));
afterEach(() => vi.restoreAllMocks());

describe("quarter shifts in the research explorer", () => {
  it("keeps the selected lists in source order and separates two statistics for one name", () => {
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("60 matching rows");
    expect(screen.getByRole("region", { name: "Population comparison notice" })).toHaveTextContent("409 qualifying players");
    expect(screen.queryByRole("region", { name: "Measurement summary" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ranked bars" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Order" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Search analysis rows" }), { target: { value: "Micah Potter" } });
    const buttons = screen.getAllByRole("button", { name: "Inspect Micah Potter" });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]);
    expect(inspector()).toHaveTextContent("Scoring decreases");
    expect(inspector()).toHaveTextContent("pts_shift.top_fallers[4].shift");
    expect(screen.queryByRole("region", { name: "Measurement context" })).not.toBeInTheDocument();
    fireEvent.change(statistic(), { target: { value: "Playmaking" } });
    expect(inspector()).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("1 matching row");
    fireEvent.click(screen.getByRole("button", { name: "Inspect Micah Potter" }));
    expect(inspector()).toHaveTextContent("ast_shift.top_risers[11].shift");
    expect(window.location.search).toContain("row=ast-11");
  });

  it("keeps statistic, search, metric and row from chart links without pooling or stale pagination", () => {
    window.history.replaceState(null, "", "?group=Playmaking&metric=shift&row=ast-2&q=Kleber&view=distribution&page=3&order=asc");
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(statistic()).toHaveValue("Playmaking");
    expect(screen.getByRole("combobox", { name: "Measurement" })).toHaveValue("shift");
    expect(inspector()).toHaveTextContent("Maxi Kleber");
    expect(inspector()).toHaveTextContent("published change differs");
    expect(within(screen.getByRole("table")).getByText("2.95")).toBeVisible();
    expect(within(screen.getByRole("table")).getByText("2.96")).toBeVisible();
    expect(screen.queryByRole("region", { name: "Measurement distribution" })).toBeNull();
    for (const key of ["view", "page", "order"]) expect(new URLSearchParams(window.location.search).has(key)).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Reset view" }));
    expect(statistic()).toHaveValue("all");
    expect(screen.getByRole("status")).toHaveTextContent("60 matching rows");
    expect(inspector()).toBeNull();
  });

  it("exports only the selected statistic, both differences and exact paths", () => {
    const download = vi.spyOn(table, "exportLabCSV").mockImplementation(() => undefined);
    render(<ResearchDetail analysis={analysis} related={[]} />);
    fireEvent.change(statistic(), { target: { value: "Rebounding" } });
    expect(screen.getByRole("status")).toHaveTextContent("15 matching rows");
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    const [data, rows] = download.mock.calls[0];
    expect(rows.map(r => r.id)).toEqual(Array.from({ length: 15 }, (_, i) => `reb-${i}`));
    const csv = table.buildLabCSV(data, rows);
    expect(csv).toContain("3.82,3.83");
    expect(csv).toContain("reb_shift.top_risers[0].shift");
    expect(csv).not.toContain("pts_shift.");
    expect(csv).toContain("25 Q4 appearances");
    expect(csv).toContain("unrounded Q4 rate");
  });
});
