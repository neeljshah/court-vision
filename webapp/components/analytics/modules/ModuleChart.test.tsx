import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { ModuleChart } from "./ModuleChart";
import { CHARTED_MODULES, moduleChart } from "./moduleCharts";

const out = (id: string) => JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", `${id}.json`), "utf8"));

it.each(CHARTED_MODULES)("%s: draws finite values with a title, a unit and a caption", (id) => {
  const { container } = render(<ModuleChart id={id} artifact={out(id)} />);
  expect(container.querySelector("h3")?.textContent).not.toMatch(/undefined|NaN/);
  expect(container.querySelector(".rc-axis-label")?.textContent).toBeTruthy();
  expect(container.querySelector("figcaption")?.textContent).toBeTruthy();
  const rows = moduleChart(id, out(id))!.rows;
  expect(new Set(rows.map((row) => row.key)).size).toBe(rows.length);
  for (const row of rows) for (const point of row.points) expect(Number.isFinite(point.value), row.label).toBe(true);
});

it("names the true ends of the catcher list in the title and draws the lowest five", () => {
  const { top, bottom } = out("mlb_descriptive_leaderboards").catcher_ooz;
  const chart = moduleChart("mlb_descriptive_leaderboards", out("mlb_descriptive_leaderboards"))!;
  const rates = [...top, ...bottom].map((p: { ooz_strike_rate: number }) => 100 * p.ooz_strike_rate).sort((x, y) => x - y);
  expect(chart.title).toContain(`from ${rates[0].toFixed(1)}% to ${rates.at(-1)!.toFixed(1)}%`);
  const drawn = chart.rows.filter((row) => row.group === "Lowest five").map((row) => row.points[0].value).sort((x, y) => x - y);
  expect(drawn).toEqual(rates.slice(0, 5));
});

it("names the measure behind the most even season, and where the other two differ", () => {
  const source = out("league_parity_index");
  const chart = moduleChart("league_parity_index", source)!;
  const lowest = (key: string) => source.seasons.find((s: Record<string, number>) => s[key] === Math.min(...source.seasons.map((x: Record<string, number>) => x[key]))).season;
  expect(chart.title).toBe(`By the Gini coefficient, wins were spread most evenly in ${lowest("win_share_gini")}`);
  expect(chart.caption).toContain(`standard deviation of win rates is lowest in ${lowest("win_pct_stdev")}`);
  expect(chart.caption).toContain(`Herfindahl index of win shares is lowest in ${lowest("win_share_hhi")}`);
});

it("draws nothing for a withdrawn or missing source", () => {
  expect(moduleChart("ess_ledger", out("ess_ledger"))).toBeNull();
  expect(moduleChart("lineup_synergy", null)).toBeNull();
});

const drawn = (id: string) => moduleChart(id, out(id))!;
const rounded = (id: string, digits: number) => drawn(id).rows.map((row) => row.points.map((point) => Number(point.value.toFixed(digits))));

it("sets NBA prices beside results without the added-up game counts", () => {
  expect(rounded("xsport_structure", 2)).toEqual([[89.48, 89.97], [6.94, 6.82]]);
  const words = JSON.stringify(drawn("xsport_structure"));
  expect(words).toContain("1,593 NBA games");
  expect(words).toContain("recorded after the final buzzer");
  expect(words).not.toMatch(/13,423|7,636/);
});

it("draws all 28 player-file categories from most to least filled", () => {
  const rows = drawn("dossier_completeness").rows, values = rows.map((row) => row.points[0].value);
  expect(rows).toHaveLength(28);
  expect(values).toEqual([...values].sort((x, y) => y - x));
  expect(drawn("dossier_completeness").title).toBe("Rebounding profile is filled in 95.4% of player files, pace fit in 1.0%");
  expect(drawn("dossier_completeness").caption).toBe("28 categories in 1,249 NBA player files. Filled does not mean correct.");
});

it("draws the three crowded-schedule groups with their player-games", () => {
  expect(rounded("schedule_density", 3)).toEqual([[-0.209], [-0.169], [-0.152]]);
  expect(drawn("schedule_density").rows.map((row) => row.sub)).toEqual(["12,000 player-games", "17,531 player-games", "20,120 player-games"]);
  expect(drawn("schedule_density").caption).toContain("The three classes overlap");
});

it("draws the four NBA time windows in percentage points", () => {
  expect(rounded("micro_absorption", 3)).toEqual([[0.007], [0.022], [0.016], [0.117]]);
  expect(drawn("micro_absorption").title).toContain("in the last hour before the start: 0.117");
  expect(drawn("micro_absorption").caption).toContain("do not compare sports");
});

it("draws nothing when a source lacks the rows, and folds a table of the numbers on request", () => {
  for (const id of ["xsport_structure", "dossier_completeness", "schedule_density", "micro_absorption"]) {
    expect(moduleChart(id, { sports: {} })).toBeNull();
    const { container, unmount } = render(<ModuleChart id={id} artifact={out(id)} table />);
    expect(container.querySelectorAll("details tbody tr")).toHaveLength(drawn(id).rows.length);
    unmount();
  }
});
