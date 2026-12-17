import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ComparisonEntity } from "@/lib/analytics/comparisonData";
import { PitchCountComparison } from "./PitchCountComparison";

const a: ComparisonEntity = {
  slug: "ff", sourceEntity: "pitch_type:FF", name: "pitch_type FF", asOf: "2025-09-28", floors: "all published pitch types retained", values: {
    n_pitches: 220235, count_leverage_pct: { pitcher_ahead: 27.6, even: 43.3, pitcher_behind: 29.2 },
  }, percentiles: {},
};
const b: ComparisonEntity = {
  slug: "sc", sourceEntity: "pitch_type:SC", name: "pitch_type SC", asOf: "2025-09-28", floors: "smallest category n=7 has high sampling noise", values: {
    n_pitches: 7, count_leverage_pct: { pitcher_ahead: 0, even: 42.9 },
  }, percentiles: {},
};

describe("PitchCountComparison", () => {
  it("shows source shares including a true zero, partial missing value, and smallest-category support", () => {
    render(<PitchCountComparison a={a} b={b} sourceHref="/data/showcase/atlas_mlb_pitch_manifest.json" />);
    expect(screen.getByRole("heading", { name: "Recorded count context" })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Published pitch-type count context shares" })).toBeInTheDocument();
    expect(screen.getByText("27.6%")).toBeInTheDocument();
    expect(screen.getByText("0.0%")).toBeInTheDocument();
    expect(screen.getByText("Not reported")).toBeInTheDocument();
    expect(screen.getByText(/rounded totals can differ from 100%/)).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Count context color legend" })).toHaveTextContent("Pitcher ahead");
    expect(screen.getByRole("list", { name: "Count context color legend" })).toHaveTextContent("Even count");
    expect(screen.getByRole("list", { name: "Count context color legend" })).toHaveTextContent("Pitcher behind");
    expect(screen.getByText(/pitch_type SC \(n=7\)/)).toBeInTheDocument();
    expect(screen.getByText(/pitch_type SC has an incomplete published distribution/)).toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(screen.getByRole("img", { name: /pitch_type FF: Pitcher ahead 27.6%/ })).toBeInTheDocument();
    expect(screen.getByText(/strikes > balls/)).toBeInTheDocument();
    expect(screen.queryByText("View all 12 counts")).not.toBeInTheDocument();
  });

  it("opens twelve counts with independent denominators, source precision and no inferred zeros", () => {
    const first = { ...a, values: { ...a.values, count_state_pct: { "0-0": 26.44, "1-2": 0, "3-2": 5.85 } } };
    const second = { ...b, values: { ...b.values, count_state_pct: { "0-0": 28.57, "1-2": 14.29 } } };
    const { rerender } = render(<PitchCountComparison a={first} b={second} sourceHref="/manifest.json" />);
    const toggle = screen.getByText("View all 12 counts");
    expect(toggle.closest("details")).not.toHaveAttribute("open");
    fireEvent.click(toggle);
    expect(toggle.closest("details")).toHaveAttribute("open");
    const table = screen.getByRole("table", { name: "Share of each pitch type by pre-pitch count" });
    const headers = within(table).getAllByRole("columnheader");
    expect(headers[1]).toHaveTextContent("pitch_type FF220,235 pitches3 of 12 counts");
    expect(headers[2]).toHaveTextContent("pitch_type SC7 pitches2 of 12 counts");
    expect(within(table).getAllByRole("rowheader")).toHaveLength(12);
    const cells = (name: RegExp) => within(within(table).getByRole("row", { name })).getAllByRole("cell").map(cell => cell.textContent);
    expect(cells(/0-0 Even count/)).toEqual(["26.44%", "28.57%"]);
    expect(cells(/1-2 Pitcher ahead/)).toEqual(["0.00%", "14.29%"]);
    expect(cells(/3-2 Pitcher behind/)).toEqual(["5.85%", "Unavailable"]);
    rerender(<PitchCountComparison a={second} b={first} sourceHref="/manifest.json" />);
    expect(cells(/3-2 Pitcher behind/)).toEqual(["Unavailable", "5.85%"]);
    fireEvent.click(toggle);
    expect(toggle.closest("details")).not.toHaveAttribute("open");
  });

  it("does not render for entities outside the public pitch-type shape", () => {
    const { container } = render(<PitchCountComparison a={{ ...a, sourceEntity: "team:NYY" }} b={b} sourceHref="/data/showcase/atlas_mlb_pitch_manifest.json" />);
    expect(container).toBeEmptyDOMElement();
  });
});
