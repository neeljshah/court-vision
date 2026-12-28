import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import pack from "@/public/data/showcase/statcast_showcase.json";
import { velocityAnalysis } from "@/lib/analytics/researchVelocity";
import { buildLabCSV } from "../lab/LabTable";
import ResearchDetail from "./ResearchDetail";

const analysis = velocityAnalysis(pack);
const chart = () => screen.getByRole("region", { name: "Release speed ranges" });
const buttons = () => within(chart()).getAllByRole("button");
const query = (value: string) => fireEvent.change(screen.getByRole("textbox", { name: "Search analysis rows" }), { target: { value } });

beforeEach(() => window.history.replaceState(null, "", "/analytics/research/mlb-velocity-shape/"));

describe("release speed ranges", () => {
  it("uses the entire snapshot for the scale after filtering and sorting", () => {
    render(<ResearchDetail analysis={analysis} related={[]} />);
    expect(buttons()).toHaveLength(16);
    expect(buttons()[0]).toHaveAccessibleName(/Inspect KN.*26.2 mph.*135/);
    const positions = () => {
      const range = within(chart()).getByRole("button", { name: /Inspect CH/ });
      const line = range.querySelector<HTMLElement>("[style*='width']")!;
      const dot = line.nextElementSibling as HTMLElement;
      return [line.style.left, line.style.width, dot.style.left].map(value => parseFloat(value));
    };
    const initial = positions();
    expect(initial[0]).toBeCloseTo(100 * (80.5 - 30) / 70);
    expect(initial[1]).toBeCloseTo(100 * 9.6 / 70);
    expect(initial[2]).toBeCloseTo(100 * (86.3 - 30) / 70);
    query("ch, FS");
    expect(buttons()).toHaveLength(2);
    expect(buttons()[0]).toHaveAccessibleName(/CH.*Changeup.*9.6 mph.*80.5.*86.3.*90.1.*71,270/);
    expect(positions()).toEqual(initial);
    fireEvent.change(screen.getByRole("combobox", { name: "Order" }), { target: { value: "asc" } });
    expect(buttons()[0]).toHaveAccessibleName(/FS.*Splitter.*8.7 mph/);
    fireEvent.change(screen.getByRole("combobox", { name: "Measurement" }), { target: { value: "n" } });
    expect(buttons()[0]).toHaveAccessibleName(/Recorded speeds 22,473/);
    query("CH");
    expect(buttons()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Data table" }));
    expect(screen.getAllByRole("button", { name: /^Inspect / })).toHaveLength(1);
    query("SC");
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  });

  it("restores previous row links and returns focus after inspection", () => {
    window.history.replaceState(null, "", "?row=2025+pitch+types-3&q=CH&metric=p50");
    render(<ResearchDetail analysis={analysis} related={[]} />);
    const panel = screen.getByRole("region", { name: "Selected measurement" });
    expect(panel).toHaveTextContent("velo_percentiles_by_pitch_type[3].p50");
    expect(panel).toHaveTextContent("71,270");
    const button = buttons()[0];
    button.focus();
    fireEvent.click(button);
    expect(panel).toHaveFocus();
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(button).toHaveFocus();
  });

  it("keeps unsupported ranges out of the plot and missing values blank in CSV", () => {
    const partial = velocityAnalysis({ ...pack, velo_percentiles_by_pitch_type: [{ ...pack.velo_percentiles_by_pitch_type[0], p50: null }] });
    render(<ResearchDetail analysis={partial} related={[]} />);
    expect(buttons()[0]).toHaveTextContent("Range unavailable");
    expect(buttons()[0].querySelector("[style]")).toBeNull();
    const csv = buildLabCSV(partial, partial.rows);
    expect(csv).toContain('"FF","2025 pitch types",,91.3,,97.7,220233,,,');
    expect(csv).toContain("velo_percentiles_by_pitch_type[0].n");
    expect(csv).not.toMatch(/NaN|Infinity/);
  });
});
