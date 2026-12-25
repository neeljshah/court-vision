import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { basketballResearch } from "@/lib/analytics/researchBasketball";
import * as table from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";

const analysis = basketballResearch().find(a => a.id === "nba-rim-two-axis-pressure")!;
const season = () => screen.getByRole("combobox", { name: "Season" });
const button = (name: string) => screen.getByRole("button", { name });
const selected = () => screen.queryByRole("region", { name: "Selected measurement" });
beforeEach(() => window.history.replaceState(null, "", `/analytics/research/${analysis.id}/`));
afterEach(() => vi.restoreAllMocks());

describe("season-specific opponent rim selections", () => {
  it("shows stable per-season denominators and filters the table and CSV to each count", () => {
    const download = vi.spyOn(table, "exportLabCSV").mockImplementation(() => undefined);
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("30 matching rows");
    expect(screen.queryByRole("region", { name: "Measurement summary" })).toBeNull();
    expect(screen.getByRole("article", { name: "2025-26 rim changes" })).toHaveTextContent("15 selected of 370 qualifiers");
    expect(screen.getByRole("article", { name: "2024-25 rim changes" })).toHaveTextContent("15 selected of 387 qualifiers");
    fireEvent.click(button("Next"));
    for (const summary of analysis.rimSeasons!) {
      for (const mixed of [true, false]) {
        const count = mixed ? summary.mixed : summary.both;
        const label = mixed ? "Lower share, higher eFG%" : "Both lower";
        const trigger = button(`${label}, ${count} of 15 in ${summary.season}`);
        fireEvent.click(trigger);
        expect(trigger).toHaveAttribute("aria-pressed", "true");
        expect(season()).toHaveValue(summary.season);
        expect(screen.getByRole("textbox", { name: "Search analysis rows" })).toHaveValue(label);
        expect(screen.getByRole("status")).toHaveTextContent(`${count} matching rows`);
        expect(new URLSearchParams(window.location.search).has("page")).toBe(false);
        fireEvent.click(button("Export CSV"));
        const [dataset, rows] = download.mock.calls.at(-1)!;
        expect(rows).toHaveLength(count);
        expect(rows.every(r => r.group === summary.season && (mixed ? r.values.efg_reduction! < 0 : r.values.efg_reduction! > 0))).toBe(true);
        const csv = table.buildLabCSV(dataset, rows);
        expect(csv).toContain("Row source paths (JSON)");
        expect(csv).toContain("Source share rank");
        expect(csv).toContain("complete NBA season");
        expect(csv).toContain("500 on-court minute floor");
        fireEvent.click(trigger);
        expect(screen.getByRole("status")).toHaveTextContent("15 matching rows");
      }
    }
    fireEvent.click(button("Reset view"));
    expect(screen.getByRole("status")).toHaveTextContent("30 matching rows");
  });

  it("restores a saved selection with its source signs and drops it when the season changes", () => {
    window.history.replaceState(null, "", "?group=2025-26&view=distribution&metric=efg_reduction&row=2025-26-2");
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(season()).toHaveValue("2025-26");
    expect(selected()).toHaveTextContent("Dorian Finney-Smith");
    expect(selected()).toHaveTextContent("Lower share, higher eFG%");
    expect(selected()).toHaveTextContent("0.625 pp");
    expect(selected()).toHaveTextContent("-4.2 pp");
    expect(selected()).toHaveTextContent("seasons[0].leaders[2].delta");
    expect(within(selected()!).queryByRole("region", { name: "Measurement context" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Measurement distribution" })).toBeNull();
    fireEvent.change(season(), { target: { value: "2024-25" } });
    expect(selected()).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("15 matching rows");
  });

  it("keeps both Steven Adams rows and their different signs", () => {
    render(<ResearchDetail analysis={analysis} related={[]} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Search analysis rows" }), { target: { value: "Steven Adams" } });
    const inspect = screen.getAllByRole("button", { name: "Inspect Steven Adams" });
    expect(inspect).toHaveLength(2);
    fireEvent.click(inspect[0]);
    expect(selected()).toHaveTextContent("-1.255 pp");
    expect(selected()).toHaveTextContent("Lower share, higher eFG%");
    fireEvent.click(inspect[1]);
    expect(selected()).toHaveTextContent("3.38 pp");
    expect(selected()).toHaveTextContent("Both lower");
  });
});
