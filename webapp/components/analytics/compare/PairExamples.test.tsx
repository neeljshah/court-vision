import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { PairExamples, pairExamples } from "./PairExamples";

it("prints one ranked pair per sport with its sample, date and a link that opens it", () => {
  const pairs = pairExamples();
  expect(pairs.map((pair) => pair.key)).toEqual(["nba_players", "mlb_batters", "soccer", "tennis"]);
  const { container } = render(<PairExamples />);
  expect(container.querySelectorAll("details table")).toHaveLength(4);
  for (const pair of pairs) {
    expect(pair.rows.every((row) => row.cells.every((cell) => cell.value !== "Not reported"))).toBe(true);
    expect(container.querySelector(`a[href="/analytics/compare/?pack=${pair.key}&a=${pair.sides[0].slug}&b=${pair.sides[1].slug}"]`)).not.toBeNull();
  }
  // Clay minus hard is ranked among fewer players than the tennis group holds.
  const ranked = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/entity_percentiles.json"), "utf8")).packs;
  for (const pair of pairs) for (const row of pair.rows) expect(row.ranked).toBe(ranked[pair.key].fields[row.field].n_ranked);
  expect(container).toHaveTextContent(`among the ${ranked.tennis.fields[pairs[3].widest.field].n_ranked} tennis players`);
  expect(container).not.toHaveTextContent(/out of \d|\brank \d/);
  if (process.env.SHOW) console.log(container.textContent);
});

it("draws both profiles of every measurement at their published percentile", () => {
  const packs = JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase/entity_percentiles.json"), "utf8")).packs;
  const { container } = render(<PairExamples />);
  const figures = container.querySelectorAll("figure");
  expect(figures).toHaveLength(4);
  let drawn = 0;
  pairExamples().forEach((pair, index) => {
    const rows = figures[index].querySelectorAll("ol li");
    expect(rows).toHaveLength(4);
    pair.rows.forEach((row, place) => {
      const published = pair.sides.map((side) => packs[pair.key].entities[side.slug][row.field]);
      const marks = [...rows[place].querySelectorAll<HTMLElement>("i")].filter((mark) => mark.style.left);
      expect(marks.map((mark) => Math.round(1000 * parseFloat(mark.style.left)) / 1000)).toEqual(published);
      published.forEach((value) => expect(rows[place]).toHaveTextContent(`percentile ${value}`));
      drawn += 1;
    });
    expect(figures[index].querySelector("figcaption")).toHaveTextContent("the rank is only among the profiles in this file");
  });
  expect(drawn).toBe(16);
});

it("names every measurement that shares the widest gap", () => {
  const { container } = render(<PairExamples />);
  pairExamples().forEach((pair, index) => {
    const gaps = pair.rows.map(({ cells }) => Math.abs(cells[0].percentile - cells[1].percentile));
    const title = container.querySelectorAll("figure h3")[index].textContent!.toLowerCase();
    // Whole names, not substrings: "clay minus hard-court win rate, career" contains another row's label.
    const named = title.slice(title.indexOf("differ most on ") + "differ most on ".length, title.lastIndexOf(": ")).split(" and on ");
    expect(named).toEqual(pair.rows.filter((_, place) => gaps[place] === Math.max(...gaps)).map((row) => row.label.toLowerCase()));
  });
});
