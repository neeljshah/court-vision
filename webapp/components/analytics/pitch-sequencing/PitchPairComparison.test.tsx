import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { loadPitchSequencing } from "@/lib/analytics/pitchSequencing.server";
import { PitchSequencing } from "./PitchSequencing";

const data = loadPitchSequencing();
const path = "/analytics/pitch-sequencing/";
const panel = () => within(screen.getByRole("region", { name: "Compare a pitch pair" }));
const matrix = () => screen.getByTestId("pitch-sequencing-heatmap");
const cell = (r: number, c: number) => matrix().querySelector<SVGGElement>(`[data-pair="${r}-${c}"]`)!;
const previous = () => panel().getByRole("combobox", { name: "Previous pitch" });
const next = () => panel().getByRole("combobox", { name: "Next pitch" });

beforeEach(() => window.history.replaceState(null, "", path));

describe("Pitch pair comparison", () => {
  it("uses published probabilities and complete row denominators across all count groups", () => {
    render(<PitchSequencing data={data} />);
    expect(panel().getByText("30,400 of 59,116")).toBeVisible();
    expect(panel().getByText("51.42%")).toBeVisible();
    expect(panel().getByText("14,514 of 38,880")).toBeVisible();
    expect(panel().getByText("26,500 of 67,183")).toBeVisible();
    expect(panel().getByText("Overlapping groups")).toBeVisible();
    expect(panel().getByText(/main groups\. Differences/)).toBeVisible();
    expect(panel().getByText("11,882 of 20,541")).toBeVisible();
    expect(panel().getAllByText(/Outside grid [0-9]/)).toHaveLength(6);
  });

  it("keeps both selectors, the heatmap and shared links in sync", () => {
    window.history.replaceState(null, "", path + "?class=even&from=FF&to=SL&keep=1");
    render(<PitchSequencing data={data} />);
    expect(next()).toHaveValue("SL");
    fireEvent.change(previous(), { target: { value: "SI" } });
    fireEvent.change(next(), { target: { value: "CH" } });
    expect(cell(1, 3)).toHaveAttribute("aria-pressed", "true");
    const params = new URLSearchParams(window.location.search);
    expect(Object.fromEntries(params)).toMatchObject({ class: "even", from: "SI", to: "CH", keep: "1" });
    fireEvent.click(cell(2, 0));
    expect(previous()).toHaveValue("SL");
    expect(next()).toHaveValue("FF");
    fireEvent.click(screen.getByRole("button", { name: /Select FF to SI/ }));
    expect(previous()).toHaveValue("FF");
    expect(next()).toHaveValue("SI");
  });

  it("moves focus and selection together without wrapping at an edge", () => {
    render(<PitchSequencing data={data} />);
    cell(0, 0).focus();
    function move(key: string, r: number, c: number, ctrlKey = false) {
      fireEvent.keyDown(document.activeElement!, { key, ctrlKey });
      expect(cell(r, c)).toHaveFocus();
      expect(cell(r, c)).toHaveAttribute("aria-pressed", "true");
      expect(matrix().querySelectorAll('[tabindex="0"]')).toHaveLength(1);
      expect(previous()).toHaveValue(data.pitchTypes[r]);
      expect(next()).toHaveValue(data.pitchTypes[c]);
    }
    move("ArrowLeft", 0, 0);
    move("ArrowRight", 0, 1);
    move("ArrowDown", 1, 1);
    move("ArrowLeft", 1, 0);
    move("End", 1, 7);
    move("ArrowRight", 1, 7);
    move("Home", 1, 0);
    move("End", 7, 7, true);
    move("ArrowDown", 7, 7);
    move("ArrowUp", 6, 7);
    move("Home", 0, 0, true);
    move("ArrowUp", 0, 0);
  });

  it("keeps masked results, missing probabilities and zero apart", () => {
    const [all, behind, even] = data.classes;
    render(<PitchSequencing data={{ ...data, classes: [
      { ...all, rowBelowFloor: [true] },
      { ...behind, probabilityMatrix: [[null]], countMatrix: [[null]] },
      { ...even, probabilityMatrix: [[0]], countMatrix: [[0]] },
    ] }} />);
    expect(panel().getByText("Masked below the published floor")).toBeVisible();
    expect(panel().queryByText("43.23%")).toBeNull();
    expect(panel().getByText("Unavailable")).toBeVisible();
    expect(panel().getByText("0.00%")).toBeVisible();
    expect(panel().getByText("0 of 38,880")).toBeVisible();
    expect(panel().queryByText(/Overlapping groups include/)).toBeNull();
    expect(panel().getByText(/100% scale\. Differences/)).toBeVisible();
  });
});
