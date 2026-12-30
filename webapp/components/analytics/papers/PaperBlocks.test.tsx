import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/analytics/papers.server", () => ({
  paperFigure: () => ({ id: "fixture", title: "Fixture chart", chartSrc: "/chart.png", source: "fixture.json", asOf: "2026-09-15", dateKind: "snapshot", fallback: { headers: [], rows: [] } }),
}));
vi.mock("@/lib/analytics/publishedChartPresentation", () => ({
  getPublishedChartPresentation: () => ({ approved: true, reason: "" }),
}));
import { numericColumns, PaperBlockView, tableOverflow } from "./PaperBlocks";

describe("PaperBlockView", () => {
  it("names table regions with the horizontal-scroll instruction and renders the phone hint", () => {
    render(
      <PaperBlockView
        block={{
          type: "table",
          caption: "Published calibration table",
          columns: ["Bin", "Observed"],
          rows: [["0.4 to 0.5", "0.43"]],
        }}
      />,
    );

    expect(screen.getByRole("region", { name: /Published calibration table, scroll horizontally for all columns$/ })).toBeInTheDocument();
    expect(screen.getByText("Scroll horizontally to see all columns.")).toHaveClass("paper-scroll-hint");
  });

  it("forwards resolved artifact date kind to the figure receipt", () => {
    render(<PaperBlockView block={{ type: "figure", module: "fixture", caption: "Published fixture chart" }} />);
    expect(screen.getByText("Snapshot generated 2026-09-15")).toBeInTheDocument();
  });
});

describe("paper tables", () => {
  it("lines a gap up with the numbers of its column and leaves text columns left", () => {
    expect(numericColumns({ columns: ["Bin", "Brier", "Reading"], rows: [["a", "0.1668", "close"], ["b", "n/a", "far"], ["c", "0.1510", "close"]] })).toEqual([false, true, false]);
  });
  it("asks for a sideways scroll only where the table is wider than its box", () => {
    expect(tableOverflow({ columns: ["A", "B"], rows: [["one", "1"]] })).toBe("never");
    expect(tableOverflow({ columns: Array(6).fill("Reading"), rows: [Array(6).fill("1,234")] })).toBe("phone");
    expect(tableOverflow({ columns: Array(9).fill("Reconstructed"), rows: [Array(9).fill("0.166759")] })).toBe("always");
  });
});
