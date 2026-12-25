import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { getBasketballDepthResearch } from "@/lib/analytics/researchBasketballDepth";
import { buildLabCSV } from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";
import { NbaPraComposition } from "./NbaPraComposition";

const analysis = getBasketballDepthResearch().find(item => item.id === "nba-pra-role-composition")!;
const path = "/analytics/research/nba-pra-role-composition/";
const chart = () => within(screen.getByRole("region", { name: "PRA composition" }));
const buttons = () => chart().getAllByRole("button");
beforeEach(() => window.history.replaceState(null, "", path));

describe("PRA composition", () => {
  it("shows every matching entry, three shares and the corresponding rate total", () => {
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(buttons()).toHaveLength(30);
    const initial = buttons()[0];
    expect(initial).toHaveTextContent("Shai Gilgeous-Alexander");
    expect(initial).toHaveTextContent("Box index #9");
    expect(initial).toHaveTextContent("73.41%");
    const parts = initial.querySelectorAll('span[aria-hidden="true"] > span');
    expect(parts).toHaveLength(3);
    expect(Array.from(parts).reduce((sum, el) => sum + parseFloat((el as HTMLElement).style.width), 0)).toBeCloseTo(100, 6);
    fireEvent.change(screen.getByRole("combobox", { name: "Order" }), { target: { value: "asc" } });
    expect(buttons()[29]).toHaveTextContent("Box index #9");
    fireEvent.change(screen.getByRole("combobox", { name: "Measurement" }), { target: { value: "pra_per36" } });
    const tied = buttons().filter(b => b.textContent?.includes("33.76 PRA / 36"));
    expect(tied).toHaveLength(2);
    expect(tied.find(b => b.textContent?.includes("Sharpe"))).toHaveTextContent("48.19%");
    expect(tied.find(b => b.textContent?.includes("Smith"))).toHaveTextContent("57.29%");
  });

  it("keeps accent variants separate through filtering, inspection and CSV", () => {
    window.history.replaceState(null, "", path + "?q=Doncic&view=rank");
    render(<ResearchDetail analysis={analysis} related={[]} />);
    const [first, second] = buttons();
    expect(buttons()).toHaveLength(2);
    expect(first).toHaveTextContent("Box index #5");
    expect(first).toHaveTextContent("129 games");
    expect(second).toHaveTextContent("Box index #11");
    expect(second).toHaveTextContent("55 games");
    second.focus();
    fireEvent.click(second);
    const inspector = screen.getByRole("region", { name: "Selected measurement" });
    expect(inspector).toHaveFocus();
    expect(inspector).toHaveTextContent("top_30[10].pts_per36");
    expect(inspector).toHaveTextContent("Luka Doncic");
    expect(new URLSearchParams(location.search).get("row")).toBe("role-10");
    fireEvent.keyDown(inspector, { key: "Escape" });
    expect(second).toHaveFocus();
    const csv = buildLabCSV(analysis, [analysis.rows[4], analysis.rows[10]]);
    expect(csv).toContain("top_30[4].games");
    expect(csv).toContain("top_30[10].games");
    expect(csv).toContain('""source_rank"":11');
    expect(csv).toContain("2023-24, 2024-25, 2025-26");
  });

  it("keeps rows with unavailable shares inspectable without drawing partial bars", () => {
    const entry = analysis.rows[0];
    const missing = { ...entry, values: { ...entry.values, scoring_share: null } };
    render(<NbaPraComposition rows={[missing]} field={analysis.fields[0]} onSelect={() => {}} />);
    expect(buttons()[0]).toHaveTextContent("Composition unavailable");
    expect(buttons()[0].querySelector('span[aria-hidden="true"] > span')).toBeNull();
  });
});
