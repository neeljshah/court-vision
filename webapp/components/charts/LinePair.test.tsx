import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LinePair, type LinePanel } from "./LinePair";

const panel: LinePanel = { key: "a", name: "Panel A", xLabel: "Inning", ticks: [1, 3], sample: "Two games", rows: [
  { x: 1, n: 40, values: { model: 1, market: 0.5 } }, { x: 2, n: 30, values: { model: 0.5, market: 0.5 } }, { x: 3, label: "Inning 3 and later", n: 20, values: { model: 0, market: 0.25 } }] };

describe("LinePair", () => {
  it("puts zero at the foot and the largest value at the top, with one mark for each value", () => {
    const { container } = render(<LinePair id="t" title="T" yLabel="Bits" format={(value) => value.toFixed(2)} caption="C" panels={[panel]}
      series={[{ key: "model", name: "Model", tone: "model" }, { key: "market", name: "Market", tone: "market" }]} />);
    const model = [...container.querySelectorAll('[data-line="model"] circle')];
    expect(model.map((mark) => Number(mark.getAttribute("cy")))).toEqual([28, 111, 194]);
    expect(model[0].querySelector("title")).toHaveTextContent("Inning 1: Model 1.00, 40 forecasts");
    expect(model[2].querySelector("title")).toHaveTextContent("Inning 3 and later: Model 0.00, 20 forecasts");
    expect(container.querySelector('[data-line="model"] path')!.getAttribute("stroke-dasharray")).toBeNull();
    expect(container.querySelector('[data-line="market"] path')!.getAttribute("stroke-dasharray")).toBe("6 4");
    expect(container.querySelector("[data-panel] svg")!.getAttribute("aria-label")).toContain("Panel A: Model and Market by inning");
    for (const words of ["Bits", "Inning", "Two games"]) expect(container).toHaveTextContent(words);
  });
  it("draws nothing without rows and no legend for a single line", () => {
    const one = [{ key: "model", name: "Gap", tone: "third" as const }];
    const props = { id: "t", title: "T", yLabel: "Y", caption: "C", format: String, series: one };
    expect(render(<LinePair {...props} panels={[]} />).container).toBeEmptyDOMElement();
    expect(render(<LinePair {...props} panels={[panel]} />).container.querySelector(".rc-legend")).toBeNull();
  });
});
