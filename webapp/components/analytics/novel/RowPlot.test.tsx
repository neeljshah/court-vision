import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageContents, points, RowPlot } from "./RowPlot";

describe("RowPlot", () => {
  it("places marks, ranges and bars on the axis and prints every value in words", () => {
    const { container } = render(<RowPlot id="t" title="A finding" caption="Two rows." axis="Share" ticks={[-1, 0, 1]} tickText={String}
      source="public/data/showcase/blowout_dynamics.json" zero={0} bars
      rows={[{ id: "a", label: "First", points: [{ value: 0.5, lo: 0, hi: 1 }], text: "a half" }, { id: "b", label: "Second", points: [{ value: 9, mark: "ring" }], text: "off the axis" }]} />);
    const figure = screen.getByRole("figure", { name: "A finding" });
    expect(within(figure).getAllByRole("listitem")).toHaveLength(2);
    expect(figure).toHaveTextContent("a half");
    const tracks = container.querySelectorAll("li [aria-hidden='true']");
    const styles = [...tracks[0].querySelectorAll("i")].map((item) => item.getAttribute("style"));
    expect(styles).toEqual(["left: 50%;", "left: 50%; width: 25%;", "left: 50%; width: 50%;", "left: 75%;"]);
    expect([...tracks[1].querySelectorAll("i")].pop()).toHaveStyle({ left: "100%" });
  });

  it("links the contents to ids and signs point differences", () => {
    render(<PageContents items={[["part", "A part"]]} />);
    expect(screen.getByRole("link", { name: "A part" })).toHaveAttribute("href", "#part");
    expect([points(0.0367), points(-0.0081)]).toEqual(["+3.7 points", "-0.8 points"]);
  });
});
