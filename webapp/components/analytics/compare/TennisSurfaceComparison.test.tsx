import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ComparisonEntity } from "@/lib/analytics/comparisonData";
import { TennisSurfaceComparison } from "./TennisSurfaceComparison";

const floors = "hard_wr: hard_n>=30 | clay_wr: clay_n>=30 (per metric, career+recent_form independently; below floor shows n/a)";
const a: ComparisonEntity = {
  slug: "alpha", name: "Alpha (ATP)", sourceEntity: "Alpha (ATP)", asOf: "2026-07-19", status: "partial", floors,
  values: { hard_wr_career: .69, hard_wr_recent: .66, clay_wr_career: .74, clay_minus_hard_career: .05, clay_wr_recent: .72, clay_minus_hard_recent: .06 },
  percentiles: { hard_wr_career: 80, clay_wr_career: 90, clay_minus_hard_career: 70 },
};
const b: ComparisonEntity = {
  slug: "beta", name: "Beta (ATP)", sourceEntity: "Beta (ATP)", asOf: "2026-07-19", status: "partial", floors,
  values: { hard_wr_career: .5, clay_wr_career: .4 }, percentiles: { hard_wr_career: 20, clay_wr_career: 10 },
};

describe("TennisSurfaceComparison", () => {
  it("shows paired raw surface records, preserves asymmetric unavailable values, and changes surfaces", () => {
    const onSurfaceChange = vi.fn();
    render(<TennisSurfaceComparison a={a} b={b} surface="hard" onSurfaceChange={onSurfaceChange} sourceHref="/data/showcase/atlas_tennis_manifest.json" nRankedByMetric={{ hard_wr_career: 2, hard_wr_recent: 0 }} />);
    expect(screen.getByRole("heading", { name: "Recorded surface history" })).toBeInTheDocument();
    expect(screen.getByText("69.0%")).toBeInTheDocument();
    expect(screen.getByText("50.0%")).toBeInTheDocument();
    expect(screen.getByText("Not reported")).toBeInTheDocument();
    expect(screen.getByText("Not ranked")).toBeInTheDocument();
    expect(screen.getByText("80th percentile")).toBeInTheDocument();
    expect(screen.getAllByText("Ranked among 2 profiles")).toHaveLength(2);
    expect(screen.getByText(/not head-to-head results or forecasts/i)).toBeInTheDocument();
    expect(screen.getByText(/on or after 2023-01-01.*also count toward the 2015-2025 pooled record/)).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: a.name })).toHaveTextContent(a.name);
    expect(screen.getByRole("columnheader", { name: b.name })).toHaveTextContent(b.name);
    expect(screen.queryByText("Career record")).not.toBeInTheDocument();
    const diff = screen.getByRole("row", { name: /Recent minus pooled/ });
    expect(within(diff).getAllByRole("cell").map(cell => cell.textContent)).toEqual(["-3.00 pp", "Unavailable"]);
    expect(screen.getByRole("link", { name: "Explore hard-court win rates" })).toHaveAttribute("href", expect.stringMatching(/\/analytics\/research\/tennis-hard-recent-career-shift\/?$/));
    fireEvent.click(screen.getByRole("button", { name: "Clay" }));
    expect(onSurfaceChange).toHaveBeenCalledWith("clay");
  });

  it("renders the explicit empty state when neither profile has a published surface measurement", () => {
    render(<TennisSurfaceComparison a={{ ...a, values: {}, percentiles: {} }} b={{ ...b, values: {}, percentiles: {} }} surface="grass" onSurfaceChange={vi.fn()} sourceHref="/data/showcase/atlas_tennis_manifest.json" />);
    expect(screen.getByText(/No published grass measurements/)).toBeInTheDocument();
    expect(screen.queryByText("Recent minus pooled")).not.toBeInTheDocument();
    expect(screen.getByText(/Latest atlas calculation on/)).toBeInTheDocument();
    expect(screen.getByTitle("2026-07-19")).toBeInTheDocument();
  });

  it("keeps an unranked window difference separate from the clay versus hard gaps", () => {
    const positive = { ...b, values: { clay_wr_career: .5679, clay_wr_recent: .7 }, asOf: undefined };
    render(<TennisSurfaceComparison a={positive} b={a} surface="clay" onSurfaceChange={vi.fn()} sourceHref="/manifest.json" />);
    const rows = screen.getAllByRole("row");
    expect(rows[3]).toHaveTextContent("Recent minus pooled");
    expect(within(rows[3]).getAllByRole("cell").map(cell => cell.textContent)).toEqual(["+13.21 pp", "-2.00 pp"]);
    expect(rows[4]).toHaveTextContent("Clay minus hard win rate");
    expect(screen.getByText(/Beta .* computation date unavailable/)).toBeInTheDocument();
    expect(screen.getByTitle("2026-07-19")).toHaveTextContent("Alpha (ATP)");
  });

  it("keeps a zero record ranked while suppressing malformed surface ranks", () => {
    render(<TennisSurfaceComparison a={{ ...a, values: { hard_wr_career: 0, hard_wr_recent: NaN }, percentiles: { hard_wr_career: 0, hard_wr_recent: 50 } }} b={{ ...b, values: { hard_wr_career: .5, hard_wr_recent: .5 }, percentiles: { hard_wr_career: Infinity, hard_wr_recent: 101 } }} surface="hard" onSurfaceChange={vi.fn()} sourceHref="/data/showcase/atlas_tennis_manifest.json" nRankedByMetric={{ hard_wr_career: 2, hard_wr_recent: 2 }} />);
    expect(screen.getByText("0.0%")).toBeInTheDocument();
    expect(screen.getByText("0.00 pp")).toBeInTheDocument();
    expect(screen.getByText("0th percentile")).toBeInTheDocument();
    expect(screen.getAllByText("Ranked among 2 profiles")).toHaveLength(1);
    expect(screen.getAllByText("Not ranked")).toHaveLength(2);
    expect(screen.queryByText("101st percentile")).not.toBeInTheDocument();
  });
});
