import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { PitchSequencing } from "./PitchSequencing";
import { contrastRatio } from "@/lib/analytics/chartInk";
import { countClassLabel } from "@/components/analytics/pitchLabels";

const data = { pitchTypes: ["FF", "SL"], rowMinN: 200, asOf: "2026-07-25", classes: [{ id: "all", definition: "all rows", overlapping: false, coverage: 0.9, transitionsInClass: 1200, transitionsInMatrix: 1080, rowNFrom: [10, 4], rowBelowFloor: [false, true], countMatrix: [[2, 3], [1, 1]], probabilityMatrix: [[0.2, 0.3], [0.25, 0.25]] }, { id: "two_strike", definition: "overlap", overlapping: true, coverage: 0.8, transitionsInClass: 800, transitionsInMatrix: 640, rowNFrom: [8, 3], rowBelowFloor: [false, false], countMatrix: [[4, 1], [1, 1]], probabilityMatrix: [[0.5, 0.125], [0.2, 0.2]] }] };

describe("PitchSequencing", () => {
  beforeEach(() => window.history.replaceState(null, "", "/analytics/pitch-sequencing"));
  it("updates published class support independently of the selected row denominator", () => {
    const { container } = render(<PitchSequencing data={data} />);
    const caption = container.querySelector("figcaption")!;
    expect(caption).toHaveTextContent("Class transitions: 1,200; displayed-matrix transitions: 1,080");
    expect(caption).not.toHaveTextContent("n not published");
    fireEvent.click(screen.getByRole("button", { name: "Two strikes" }));
    expect(caption).toHaveTextContent("Class transitions: 800; displayed-matrix transitions: 640");
    fireEvent.click(screen.getByRole("button", { name: "Select FF to SL: 12.5%" }));
    expect(caption).toHaveTextContent("Class transitions: 800; displayed-matrix transitions: 640");
    expect(within(container.querySelector<HTMLElement>(".ps-detail")!).getByText("8")).toBeInTheDocument();
    expect(within(container.querySelector<HTMLElement>(".ps-detail")!).getByText("12.5%")).toBeInTheDocument();
  });

  it("keeps missing class support separate from published zero", () => {
    const partial = { ...data, classes: [{ ...data.classes[0], transitionsInClass: null, transitionsInMatrix: 0 }, { ...data.classes[1], transitionsInClass: 0, transitionsInMatrix: null }] };
    const { container } = render(<PitchSequencing data={partial} />);
    const caption = container.querySelector("figcaption")!;
    expect(caption).toHaveTextContent("Class transitions: Not published; displayed-matrix transitions: 0");
    fireEvent.click(screen.getByRole("button", { name: "Two strikes" }));
    expect(caption).toHaveTextContent("Class transitions: 0; displayed-matrix transitions: Not published");
  });

  it("maps selected cells to their published row, column, count, and denominator", () => {
    render(<PitchSequencing data={data} />);
    fireEvent.click(screen.getByRole("button", { name: "FF to SL: 30.0%" }));
    expect(screen.getAllByText("3").length).toBeGreaterThan(0);
    expect(screen.getAllByText("10").length).toBeGreaterThan(0);
  });

  it("keeps the selected transition when the count class changes and names the pitch codes", () => {
    render(<PitchSequencing data={data} />);
    expect(screen.getByText("Statcast pitch codes: Four-Seam Fastball (FF), Slider (SL).")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Select FF to SL: 30.0%" }));
    expect(screen.getByText(/hatched cells/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Two strikes" }));
    expect(screen.getByRole("button", { name: "Select FF to SL: 12.5%" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText(/hatched cells/)).not.toBeInTheDocument();
  });

  it("states masked rows and the published floor", () => {
    render(<PitchSequencing data={data} />);
    expect(screen.getByTestId("pitch-sequencing-heatmap").querySelector(".ps-cell-missing")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /SL to FF: masked row/i }));
    expect(screen.getByText(/below the floor of 200 transitions/i)).toBeInTheDocument();
  });

  it("labels the shared probability scale and retains selected cells", () => {
    render(<PitchSequencing data={data} />);
    expect(screen.getByText(/Sequential scale: 0.0% to 30.0%/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "FF to SL: 30.0%" }));
    expect(screen.getByTestId("pitch-sequencing-heatmap").querySelector(".ps-selected")).toBeInTheDocument();
  });

  it("retains the overlap explanation and unnormalized row note", () => {
    render(<PitchSequencing data={data} />);
    expect(screen.getByText(/overlapping views, not additive/i)).toBeInTheDocument();
    expect(screen.getByText(/Rows can total below 100%/i)).toBeInTheDocument();
  });

  it("publishes an accessible companion table for the selected class", () => {
    render(<PitchSequencing data={data} />);
    const tableRegion = screen.getByRole("region", { name: "All counts pitch sequencing table" });
    expect(within(tableRegion).getByRole("table", { name: "All counts: conditional pitch sequencing probabilities" })).toBeInTheDocument();
    expect(within(tableRegion).getByRole("cell", { name: "FF to SL: 30.0%; count 3" })).toHaveTextContent("30.0%");
    expect(within(tableRegion).getByRole("cell", { name: /^SL to FF: masked row/ })).toHaveTextContent("Masked");
    fireEvent.click(screen.getByRole("button", { name: "Two strikes" }));
    expect(screen.getByRole("region", { name: "Two strikes pitch sequencing table" })).toBeInTheDocument();
  });

  it("renders every class with complete rows, columns, and published denominators", () => {
    render(<PitchSequencing data={data} />);
    for (const item of data.classes) {
      fireEvent.click(screen.getByRole("button", { name: countClassLabel(item.id) }));
      const table = within(screen.getByRole("region", { name: `${countClassLabel(item.id)} pitch sequencing table` })).getByRole("table");
      expect(within(table).getAllByRole("row")).toHaveLength(data.pitchTypes.length + 1);
      expect(within(table).getAllByRole("columnheader")).toHaveLength(data.pitchTypes.length + 2);
      expect(within(table).getAllByRole("button", { name: /Select/ })).toHaveLength(data.pitchTypes.length ** 2);
      expect(within(table).getByRole("row", { name: new RegExp(`FF ${item.rowNFrom[0]}`) })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("button", { name: "All counts" }));
    const table = within(screen.getByRole("region", { name: "All counts pitch sequencing table" })).getByRole("table");
    expect(within(table).getByRole("row", { name: /SL 4/i })).toHaveTextContent("Masked below floor");
  });

  it("restores a shared class and cell selection from the permalink", () => {
    window.history.replaceState(null, "", "/analytics/pitch-sequencing?class=two_strike&from=SL&to=FF");
    render(<PitchSequencing data={data} />);
    expect(screen.getByRole("button", { name: "Two strikes" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Select SL to FF: 20.0%" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("opens the table with a button and keeps one figure per view", () => {
    const { container } = render(<PitchSequencing data={data} />);
    const button = screen.getByRole("button", { name: /^Show as a table/ });
    expect(container.querySelector(".ps-table-open")).toBeNull();
    fireEvent.click(button);
    expect(container.querySelector(".ps-table-open")).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("has dark cell steps that differ from their neighbours and carry their ink", () => {
    const css = readFileSync(join(process.cwd(), "app/(analytics)/analytics/pitch-sequencing/pitch-sequencing.css"), "utf8");
    const dark = css.split("\n").find((line) => line.startsWith(':root[data-theme="dark"] .ps-page {'))!;
    const steps = [...dark.matchAll(/--ps-\d: (#[0-9A-F]{6})/g)].map((match) => match[1]);
    expect(steps).toHaveLength(5);
    steps.forEach((fill, step) => {
      expect(contrastRatio(fill, step < 3 ? "#FFFFFF" : "#182630")).toBeGreaterThanOrEqual(4.5);
      if (step) expect(contrastRatio(fill, steps[step - 1])).toBeGreaterThan(1.4);
    });
  });

  it("inks each cell from its own fill and keeps the heatmap out of the img role", () => {
    render(<PitchSequencing data={data} />);
    const heatmap = screen.getByTestId("pitch-sequencing-heatmap");
    expect(heatmap).not.toHaveAttribute("role", "img");
    expect(heatmap.querySelectorAll("[role='button']")).toHaveLength(data.pitchTypes.length ** 2);
    fireEvent.click(screen.getByRole("button", { name: "Two strikes" }));
    expect(screen.getByRole("button", { name: "FF to FF: 50.0%" }).querySelector("text")).toHaveAttribute("data-ink", "light");
    expect(screen.getByRole("button", { name: "FF to SL: 12.5%" }).querySelector("text")).toHaveAttribute("data-ink", "dark");
    expect(screen.getByRole("button", { name: "Select FF to FF: 50.0%" })).toHaveAttribute("data-ink", "light");
    expect(screen.getByRole("button", { name: "Select FF to SL: 12.5%" })).toHaveAttribute("data-ink", "dark");
  });
});
