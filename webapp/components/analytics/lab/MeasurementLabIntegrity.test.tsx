import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import MeasurementLab from "./MeasurementLab";
import type { LabData } from "@/lib/analytics/labTypes";

const data: LabData = {
  datasets: [{
    id: "clear", title: "Clear dataset", sport: "nba", category: "Fixture", source: "clear-source", description: "Clear source.", scope: "Fixture scope.", caveat: "Fixture caveat.", status: "Descriptive",
    fields: [{ key: "value", label: "Value", unit: "number" }], rows: [{ id: "row", label: "Row", group: "Published", values: { value: 1 } }],
  }],
  novel: [
    { stat_name: "Live Clock Fraction", abbrev: "LCF", module: "novel_live_clock_fraction", formula: "live clock / total", prior_art_verdict: "incremental", headline: "Published timing measurement." },
    { stat_name: "Clear card", abbrev: "CLR", module: "novel_line_half_life", formula: "clear formula", prior_art_verdict: "incremental", headline: "Clear measurement." },
    { stat_name: "Overreaction card", abbrev: "OHG", module: "novel_overreaction_harvest_gap", formula: "gap formula", prior_art_verdict: "incremental", headline: "Superseded gap figure.", is_honest_null: true },
  ],
};

describe("MeasurementLab novel integrity notices", () => {
  beforeEach(() => window.history.replaceState(null, "", "/analytics/lab"));

  it("labels an affected novel card between its title and its headline and leaves clear cards unmarked", () => {
    render(<MeasurementLab data={data} />);
    const affected = screen.getByRole("heading", { name: "Live Clock Fraction" }).closest("article");
    const clear = screen.getByRole("heading", { name: "Clear card" }).closest("article");
    expect(affected).not.toBeNull();
    expect(clear).not.toBeNull();
    const notice = within(affected!).getByRole("note", { name: /^Data integrity/ });
    expect(notice).toHaveTextContent("revision 2");
    expect(notice.compareDocumentPosition(within(affected!).getByRole("heading", { name: "Live Clock Fraction" })) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(within(affected!).getByText(/^Rebuilt data:/)).toBeVisible();
    expect(notice.compareDocumentPosition(within(affected!).getByText("Published timing measurement.")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(clear!).queryByRole("note", { name: /^Data integrity/ })).not.toBeInTheDocument();
  });

  it("marks a card awaiting recomposition as under review and withholds its superseded headline", () => {
    render(<MeasurementLab data={data} />);
    const card = screen.getByRole("heading", { name: "Overreaction card" }).closest("article");
    expect(within(card!).getByText("Under review")).toBeInTheDocument();
    expect(within(card!).queryByText("Honest null")).not.toBeInTheDocument();
    expect(within(card!).queryByText("Superseded gap figure.")).not.toBeInTheDocument();
  });
});
