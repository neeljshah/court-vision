import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { basketballResearch } from "@/lib/analytics/researchBasketball";
import * as table from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";

const analysis = basketballResearch().find(a => a.id === "nba-lineup-expectation-reversals")!;
const button = (name: string) => screen.getByRole("button", { name });
const search = () => screen.getByRole("textbox", { name: "Search analysis rows" });
const selected = () => screen.queryByRole("region", { name: "Selected measurement" });
const group = () => screen.getByRole("combobox", { name: "Residual sign" });
beforeEach(() => window.history.replaceState(null, "", `/analytics/research/${analysis.id}/`));
afterEach(() => vi.restoreAllMocks());

describe("lineup crossings", () => {
  it("opens each count in source order and exports the same rows with the season and source fields", () => {
    const download = vi.spyOn(table, "exportLabCSV").mockImplementation(() => undefined);
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(screen.getByText("8 of 23 crossed zero")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("23 matching rows. Both rates available for 23. 8 crossed zero.");
    expect(screen.queryByRole("region", { name: "Measurement summary" })).toBeNull();
    fireEvent.click(button("Next"));
    for (const [sign, n] of [["Negative to positive", 5], ["Positive to negative", 3], ["Both positive", 10], ["Both negative", 5]] as const) {
      const choice = button(`${sign} ${n}`);
      fireEvent.click(choice);
      expect(choice).toHaveAttribute("aria-pressed", "true");
      expect(new URLSearchParams(window.location.search).get("sign")).toBe(sign);
      expect(window.location.search).not.toContain("page=");
      expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(n + 1);
      expect(screen.getByRole("status").textContent).toBe(`${n} matching rows. Both rates available for ${n}. ${sign.startsWith("Both") ? 0 : n} crossed zero.`);
      fireEvent.click(button("Export CSV"));
      const [dataset, rows] = download.mock.calls.at(-1)!;
      expect(rows).toEqual(analysis.rows.filter(row => row.lineup?.sign === sign));
      const csv = table.buildLabCSV(dataset, rows);
      expect(csv).toContain("2024-25");
      expect(csv).toContain(sign);
      expect(csv).toContain("].net_per48");
      fireEvent.click(choice);
      expect(screen.getByRole("status")).toHaveTextContent("23 matching rows");
    }
  });

  it("combines a team or player search with sign and residual filters without losing a zero-count selection", () => {
    render(<ResearchDetail analysis={analysis} related={[]} />);
    fireEvent.change(search(), { target: { value: "Houston" } });
    expect(screen.getByText("1 of 2 crossed zero")).toBeVisible();
    fireEvent.click(button("Positive to negative 1"));
    expect(search()).toHaveValue("Houston");
    expect(screen.getByRole("table")).toHaveTextContent("Fred VanVleet");
    fireEvent.change(group(), { target: { value: "Positive residuals" } });
    expect(button("Export CSV")).toBeDisabled();
    fireEvent.click(button("Positive to negative 0"));
    expect(screen.getByRole("table")).toHaveTextContent("Dillon Brooks");
    fireEvent.click(button("Reset view"));
    expect(search()).toHaveValue("");
    expect(window.location.search).toBe("");
  });

  it("restores old chart links, validates sign links and updates the inspector on navigation", () => {
    window.history.replaceState(null, "", "?q=Westbrook&row=lineup-1&metric=residual&group=Positive+residuals&view=distribution");
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(selected()).toHaveTextContent("Denver Nuggets");
    expect(selected()).toHaveTextContent("20.67");
    expect(selected()).toHaveTextContent("top[1].synergy_residual");
    expect(screen.queryByRole("region", { name: "Measurement context" })).toBeNull();
    const navigate = (url: string) => act(() => {
      window.history.pushState(null, "", url);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    navigate("?sign=Positive+to+negative&row=lineup-19");
    expect(selected()).toHaveTextContent("Houston Rockets");
    expect(button("Positive to negative 3")).toHaveAttribute("aria-pressed", "true");
    navigate("?sign=Both+negative&row=lineup-19");
    expect(selected()).toBeNull();
    navigate("?sign=nonsense");
    expect(window.location.search).toBe("");
    expect(screen.getByRole("status")).toHaveTextContent("23 matching rows");
  });
});
