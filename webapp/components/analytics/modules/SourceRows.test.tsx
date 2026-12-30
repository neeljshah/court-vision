import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import siteManifest from "@/public/data/showcase/site_manifest.json";
import { ModuleDetail } from "./ModuleDetail";
import { SourceRows, sourceLimits, sourceTables } from "./SourceRows";

const out = (id: string) => JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", `${id}.json`), "utf8"));

it("finds readable tables in every source that has no chart", () => {
  for (const id of ["bookmaker_accuracy", "ess_ledger", "lineup_synergy", "market_favorite_longshot", "mlb_descriptive_leaderboards", "mlb_shrinkage", "nba_momentum_tested", "nba_q4_shift", "rim_deterrence", "soccer_home_advantage", "tennis_grain_and_myths", "verdict_flip_anatomy"]) {
    const tables = sourceTables(out(id));
    if (process.env.SHOW) console.log(id, tables.length, JSON.stringify(tables.slice(0, 3).map((t) => [t.title, t.total, t.columns, Object.fromEntries(t.columns.map((c) => [c, t.rows[0][c]]))])));
    expect(tables.length, id).toBeGreaterThan(0);
    expect(sourceLimits(out(id)).length, id).toBeGreaterThan(0);
    for (const table of tables) expect(table.title, id).not.toBe("");
  }
});

it("keeps file order, says how many rows there are and drops identifiers", () => {
  const [top] = sourceTables(out("lineup_synergy")), source = out("lineup_synergy").top;
  expect(top.total).toBe(source.length);
  expect(top.rows[0]).toEqual(source[0]);
  expect(top.columns).not.toContain("team_id");
  expect(sourceTables({ status: "ok", notes: ["a"], receipt: { rows: [{ a: 1, b: 2, c: 3 }] } })).toEqual([]);
});

it("shows verdict codes with a plain label and both ends of an interval", () => {
  const { container, rerender } = render(<SourceRows limits={[]} tables={sourceTables(out("nba_momentum_tested"))} source="x.json" asOf="2026-07-25" />);
  expect(container).toHaveTextContent("held in my own test (CONFIRMED_LOCAL)");
  rerender(<SourceRows limits={[]} tables={sourceTables(out("market_favorite_longshot"))} source="x.json" asOf="2026-07-25" />);
  expect(container).toHaveTextContent("95% interval, low95% interval, high");
});

it("prints every shown claim's reading and the file's own limits", () => {
  for (const id of ["nba_momentum_tested", "tennis_grain_and_myths"]) {
    const tables = sourceTables(out(id));
    const { container, unmount } = render(<SourceRows tables={tables} limits={sourceLimits(out(id))} source="x.json" asOf="2026-07-25" />);
    for (const row of tables.slice(0, 3).flatMap((table) => table.rows)) expect(container).toHaveTextContent(String(row.reading));
    expect(container.querySelectorAll("li")).toHaveLength(out(id).confounds.length);
    unmount();
  }
});

it("names the ideas in words, keeps the code on the cell and labels every value for the phone layout", () => {
  const { container } = render(<SourceRows limits={[]} tables={sourceTables(out("nba_momentum_tested"))} source="x.json" asOf="2026-07-25" />);
  const cell = container.querySelector('td[title="timeout_interrupts_opponent_run__h1"]');
  expect(cell).toHaveTextContent("Opponent scoring after a timeout");
  expect(container.textContent).not.toMatch(/__h1/);
  for (const td of container.querySelectorAll("td:not([colspan])")) expect(td.getAttribute("data-label")).toBeTruthy();
});

it("prints no rows of a source whose inputs are withdrawn", () => {
  const mod = siteManifest.modules.find(({ id }) => id === "ess_ledger")!;
  const { container } = render(<ModuleDetail mod={mod as never} out={out("ess_ledger")} insight={null} subtitle="" />);
  expect(container.querySelector(".mv-rows")).toBeNull();
  expect(container).toHaveTextContent("its rows are not shown here");
  expect(container).not.toHaveTextContent(/10\.2|18\.7/);
});
