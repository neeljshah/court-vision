import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StateReliability } from "./StateReliability";
import type { StateReliabilitySport } from "@/lib/analytics/stateReliability";

const bands = ["0% to 20%", "20% to 40%", "40% to 60%", "60% to 80%", "80% to 100%"];
const buckets = ["0-.2", ".2-.4", ".4-.6", ".6-.8", ".8-1"];
const sports: StateReliabilitySport[] = [
  { sport: "mlb", artifactDate: null, nForecastObservations: 200, nSkippedNoStateField: 26, nCells: 5, timeBuckets: ["early"], probabilityBuckets: buckets, rows: [
    { sport: "mlb", timeBucket: "early", probabilityBucket: ".8-1", source: "model", n: 5037, meanP: 0.9211, meanY: 0.6853, calibrationError: 0.2357 },
    { sport: "mlb", timeBucket: "early", probabilityBucket: ".8-1", source: "market", n: 2771, meanP: 0.9199, meanY: 0.9405, calibrationError: 0.0206 },
  ] },
  { sport: "soccer_intl", artifactDate: null, nForecastObservations: 100, nSkippedNoStateField: 5, nCells: 5, timeBuckets: ["0-15"], probabilityBuckets: buckets, rows: [
    { sport: "soccer_intl", timeBucket: "0-15", probabilityBucket: ".8-1", source: "model", n: 16, meanP: 0.9211, meanY: 1, calibrationError: 0.0789 },
    { sport: "soccer_intl", timeBucket: "0-15", probabilityBucket: ".8-1", source: "market", n: 18, meanP: 0.8583, meanY: 1, calibrationError: 0.1417 },
  ] },
];

function modelHeaders(): string[] {
  return within(screen.getByLabelText("Model source state grid")).getAllByRole("columnheader").map(header => header.textContent || "");
}

describe("StateReliability", () => {
  it("switches the rendered metric without changing source support", () => {
    render(<StateReliability sports={sports} />);
    const cell = screen.getByTestId("model-early-.8-1");
    expect(cell).toHaveTextContent("-23.58 pp");
    expect(within(cell).getByText("n 5,037")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Support (n)" }));
    expect(cell.textContent).toBe("5,037"); // the count once, not twice
    expect(screen.getByTestId("model-early-0-.2").textContent).toBe("not published");
  });

  it("renders numeric columns, distinct coverage nouns, scales, and missing cells for both sports", () => {
    render(<StateReliability sports={sports} />);
    expect(modelHeaders()).toEqual(["Phase", ...bands]);
    expect(within(screen.getByTestId("model-early-0-.2")).getByText("not published")).toBeInTheDocument();
    expect(screen.getByText((_, element) => element?.tagName === "P" && (element.textContent || "").includes("174 forecast observations across 5 cells; 26 more were skipped without a state field."))).toBeInTheDocument();
    expect(screen.getByText("Forecast too low")).toBeInTheDocument();
    expect(screen.queryByText(/of the largest count/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Support (n)" }));
    expect(screen.getAllByText(/of the largest count/)).toHaveLength(3);
    expect(screen.queryByText("Forecast too low")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("State reliability sport"), { target: { value: "soccer_intl" } });
    expect(modelHeaders()).toEqual(["Phase", ...bands]);
    expect(screen.getAllByRole("rowheader", { name: "Minutes 0-15" })).toHaveLength(2);
  });

  it("names the selected sport in its explanation and table", () => {
    render(<StateReliability sports={sports} />);
    fireEvent.change(screen.getByLabelText("State reliability sport"), { target: { value: "soccer_intl" } });
    expect(screen.getByText((_, element) => element?.tagName === "P" && (element.textContent || "").startsWith("Showing Signed gap (pp) for International soccer."))).toBeInTheDocument();
    expect(screen.getByRole("table", { name: /all published state-conditioned rows for international soccer/i })).toBeInTheDocument();
  });

  it("keeps the grids complete and resets row filters when changing sport", () => {
    render(<StateReliability sports={sports} />);
    fireEvent.change(screen.getByLabelText("Minimum row support"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("Row source"), { target: { value: "model" } });
    expect(screen.getByRole("status")).toHaveTextContent("Showing 1 of 2 published rows for MLB.");
    expect(screen.getByTestId("market-early-.8-1")).toHaveTextContent("n 2,771");
    fireEvent.change(screen.getByLabelText("State reliability sport"), { target: { value: "soccer_intl" } });
    expect(screen.getByLabelText("Minimum row support")).toHaveValue("0");
    expect(screen.getByLabelText("Row source")).toHaveValue("all");
    expect(screen.getByRole("status")).toHaveTextContent("Showing 2 of 2 published rows for International soccer.");
    expect(screen.getByTestId("model-0-15-0-.2")).toHaveTextContent("not published");
  });
});
