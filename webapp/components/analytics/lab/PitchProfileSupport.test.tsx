import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { establishedDatasets } from "@/lib/analytics/labEstablished";
import MeasurementLab from "./MeasurementLab";
import * as table from "./LabTable";

const dataset = establishedDatasets().find(item => item.id === "pitch-profiles")!;
const data = { datasets: [dataset], novel: [] };
beforeEach(() => window.history.replaceState(null, "", "/analytics/lab/?dataset=pitch-profiles&field=velocity_span&view=table"));
afterEach(() => vi.restoreAllMocks());

describe("pitch-profile velocity support", () => {
  it("shows the span and recorded-speed coverage with their source notes", () => {
    render(<MeasurementLab data={data} />);
    expect(screen.getByRole("button", { name: "Data table" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.change(screen.getByRole("textbox", { name: "Search measurement rows" }), { target: { value: "FF" } });
    const measurements = screen.getByRole("table");
    expect(within(measurements).getByRole("cell", { name: "6.4 mph" })).toBeInTheDocument();
    expect(within(measurements).getByRole("cell", { name: "99.99909%" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Inspect FF (four-seam fastball)" }));
    const details = screen.getByRole("region", { name: "Selected measurement" });
    expect(details).toHaveTextContent("pitch_type_distribution[0]");
    expect(details).toHaveTextContent("velo_percentiles_by_pitch_type[0]");
    expect(details).toHaveTextContent(/round/i);
    expect(screen.getByRole("region", { name: "Measurement summary" })).toBeInTheDocument();
    const definition = screen.getByRole("region", { name: "Published definition" });
    expect(within(definition).getByText("Sport").nextElementSibling).toHaveTextContent("MLB");
    expect(within(definition).getByText("Population").nextElementSibling).toHaveTextContent("693,037 pitches");
    expect(within(definition).getByText("Observation window").nextElementSibling).toHaveTextContent("2025 Statcast pull (season named by the source path; exact dates not published)");
  });

  it("keeps omitted velocity groups unavailable and exports the original denominators", () => {
    const exportCSV = vi.spyOn(table, "exportLabCSV").mockImplementation(() => undefined);
    render(<MeasurementLab data={data} />);
    fireEvent.click(screen.getByRole("button", { name: "Export rows" }));
    const rows = exportCSV.mock.calls[0][1];
    expect(rows).toHaveLength(19);
    const ff = rows.find(row => row.label === "FF (four-seam fastball)")!;
    expect(ff.values.velocity_span).toBeCloseTo(6.4);
    expect(ff.values.velocity_coverage).toBe(220233 / 220235);
    expect(ff.values.mix_n).toBe(220235);
    expect(ff.values.velocity_n).toBe(220233);
    for (const label of ["UNK (missing pitch type)", "UN (unknown)", "SC (screwball)"]) {
      const row = rows.find(item => item.label === label)!;
      expect(row.values.velocity_span).toBeNull();
      expect(row.values.velocity_coverage).toBeNull();
      expect(row.values.velocity_n).toBeNull();
    }
    const csv = table.buildLabCSV(dataset, rows);
    expect(csv).toContain(String(220233 / 220235));
    expect(csv).toContain("velo_percentiles_by_pitch_type[0]");
    fireEvent.change(screen.getByRole("textbox", { name: "Search measurement rows" }), { target: { value: "UNK" } });
    expect(within(screen.getByRole("table")).getAllByRole("cell", { name: "Unavailable" })).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Export rows" }));
    expect(exportCSV.mock.calls[1][1].map(row => row.label)).toEqual(["UNK (missing pitch type)"]);
  });
});
