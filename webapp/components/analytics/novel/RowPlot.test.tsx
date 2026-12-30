import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FigureBand, PageContents, points, RowPlot } from "./RowPlot";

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

  it("keeps every row when some stand under a summary line", () => {
    const rows = [1, 2, 3, 4, 5].map((n) => ({ id: String(n), label: `Row ${n}`, points: [{ value: n / 10 }], text: `value ${n}` }));
    const { container } = render(<RowPlot id="f" title="Folded" caption="" axis="Share" ticks={[0, 1]} tickText={String} source="public/data/showcase/blowout_dynamics.json" rows={rows} open={2} />);
    expect(container.querySelector("summary")).toHaveTextContent("Show the other 3 rows");
    expect([...container.querySelectorAll("details li")].map((li) => li.textContent)).toEqual(["Row 3value 3", "Row 4value 4", "Row 5value 5"]);
    expect(container.querySelectorAll("li")).toHaveLength(5);
  });

  it("prints a key figure with its sample and the day of its file", () => {
    render(<FigureBand items={[{ value: "2 of 3", text: "things", sample: "9 games", date: "2026-07-25T11:13:31", share: 2 / 3 }, { value: "5%", text: "more", sample: "8 games" }]} />);
    const [dated, undated] = within(screen.getByRole("list", { name: "Key figures" })).getAllByRole("listitem");
    expect(dated).toHaveTextContent("2 of 3 things9 games. File dated 2026-07-25.");
    expect(undated).toHaveTextContent("The file carries no date.");
  });

  it("links the contents to ids and signs point differences", () => {
    render(<PageContents items={[["part", "A part"]]} />);
    expect(screen.getByRole("link", { name: "A part" })).toHaveAttribute("href", "#part");
    expect([points(0.0367), points(-0.0081)]).toEqual(["+3.7 points", "-0.8 points"]);
  });
});
