import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PairExamples, pairExamples } from "./PairExamples";

it("prints one ranked pair per sport with its sample, date and a link that opens it", () => {
  const pairs = pairExamples();
  expect(pairs.map((pair) => pair.key)).toEqual(["nba_players", "mlb_batters", "soccer", "tennis"]);
  const { container } = render(<PairExamples />);
  expect(screen.getAllByRole("table")).toHaveLength(4);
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
