// The results band prints what its files say, and its fixed sentences stay true of them.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PALETTE } from "@/lib/palette";
import { NBA_PRICE_NOTE, SOCCER_PROVISIONAL } from "./calibration/CalibrationVerdictTable";
import { IndexResults } from "./IndexResults";
import { gapResult, inplayResult, otherCounts, patternResult } from "./indexResults.server";

const read = (path: string) => JSON.parse(readFileSync(join(process.cwd(), path), "utf8"));
const card = (name: RegExp) => screen.getByRole("article", { name });

describe("/analytics/ results band", () => {
  it("prints the three pregame gaps with interval, sample and date", () => {
    render(<IndexResults />);
    const box = card(/no forecast scored better than the closing price/);
    const figures = read("../docs/evidence/CANONICAL_FIGURES.json").figures as Array<{ key: string; gap: number; ci95: number[]; n: number; as_of: string }>;
    for (const key of ["mlb_ml_pregame_vs_close", "soccer_ou25_pregame_vs_close", "nba_ml_pregame_vs_close_shin"]) {
      const f = figures.find((row) => row.key === key)!;
      for (const v of [f.gap, ...f.ci95]) expect(box).toHaveTextContent(`${v >= 0 ? "+" : ""}${v.toFixed(4)}`);
      expect(box).toHaveTextContent(f.n.toLocaleString("en-US"));
    }
    const g = gapResult();
    expect(g.behind).toBe(2);
    for (const r of g.rows) for (const v of [r.lo, r.gap, r.hi, 0]) { expect(g.at(v)).toBeGreaterThanOrEqual(0); expect(g.at(v)).toBeLessThanOrEqual(100); }
  });

  it("marks the soccer row as provisional and the NBA price as unverified", () => {
    render(<IndexResults />);
    const box = card(/no forecast scored better than the closing price/);
    expect(box).toHaveTextContent("the soccer result is provisional");
    expect(box).toHaveTextContent(`(1) ${SOCCER_PROVISIONAL}`);
    expect(box).toHaveTextContent(`(2) ${NBA_PRICE_NOTE}`);
    const rows = [...box.querySelectorAll("li")].map((li) => li.textContent ?? "");
    expect(rows.find((t) => t.startsWith("Soccer"))).toContain("(1)");
    expect(rows.find((t) => t.startsWith("NBA"))).toContain("(2)");
  });

  it("draws MLB innings 1 to 9 and names the weaker soccer result", () => {
    render(<IndexResults />);
    const d = inplayResult()!;
    const mlb = read("public/data/showcase/info_arrival_curve.json").checkpoints.mlb;
    expect(d.innings.map((r) => r.inning)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(d.prices).toBe(d.innings.reduce((s, r) => s + mlb[r.inning].n, 0));
    const gaps = d.innings.map((r) => r.model - r.market);
    expect(Math.min(...gaps)).toBe(gaps.at(-1)); // "smallest in the last inning drawn"
    const box = card(/^During MLB games/);
    expect(box).toHaveTextContent(`${d.soccerBehind} of ${d.soccerAll} checkpoints`);
    expect(box).toHaveTextContent(d.prices.toLocaleString("en-US"));
    expect(screen.getByRole("img", { name: /Inning 9: model/ })).toBeInTheDocument();
  });

  it("draws every soccer checkpoint beside the baseball picture, the score-only line included", () => {
    render(<IndexResults />);
    const soccer = read("public/data/showcase/info_arrival_curve.json").checkpoints.soccer_intl as Record<string, { n: number; model_brier: number; market_brier: number; naive_brier: number }>;
    const d = inplayResult()!;
    expect(d.minutes.map((r) => Number(r.label))).toEqual(Array.from({ length: 19 }, (_, i) => i * 5));
    for (const r of d.minutes) expect([r.n, r.model, r.market, r.naive]).toEqual([soccer[r.label].n, soccer[r.label].model_brier, soccer[r.label].market_brier, soccer[r.label].naive_brier]);
    expect(d.scoreOnlyAheadOfModel).toBe(19);
    expect(d.scoreOnlyAheadOfMarket).toBe(9);
    const box = card(/^During soccer games, my model scored worse than the score alone at 19 of 19 checkpoints/);
    expect(box).toHaveTextContent("The market scores better than the model at 19 of 19 checkpoints");
    expect(box).toHaveTextContent("27 international games");
    expect(within(box).getAllByRole("row", { hidden: true })).toHaveLength(20);
    expect(box).toHaveTextContent("falls to 33 at minute 90. A draw is scored as half a win.");
    expect(screen.getByRole("heading", { level: 2, name: "The results in five pictures" })).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(5);
  });

  it("draws the baseball lines in the style of the soccer card: market solid, model dashed", () => {
    const css = readFileSync(join(process.cwd(), "components/analytics/IndexResults.module.css"), "utf8");
    const curves = readFileSync(join(process.cwd(), "components/analytics/findings/CheckpointCurves.tsx"), "utf8");
    expect(curves).toContain('["market", "Market", "var(--series-2)", undefined], ["model", "Model", "var(--series-1)", "7 3"]');
    expect(css).toContain(".model { stroke: var(--series-1); stroke-dasharray: 7 3; }");
    expect(css).toContain(".market { stroke: var(--series-2); }");
    expect(css).toContain(".keyMarket { border-top: 3px solid var(--series-2); }");
    expect(css).toContain(".keyModel { border-top: 3px dashed var(--series-1); }");
  });

  it("explains counts that differ between pages", () => {
    render(<IndexResults />);
    const d = inplayResult()!;
    expect(d.allPrices! - d.prices - d.extra).toBe(668);
    expect(card(/^During MLB games/)).toHaveTextContent("counts 27,351 prices for these games: 52 of the difference are extra innings, and the file does not explain the other 668.");
    expect(otherCounts()).toEqual({ familiesHeld: 121, families: 259, runsHeld: 130, runs: 287, ledgerHeld: 168, ledgerNull: 351 });
    expect(card(/checks of known sports patterns held up/)).toHaveTextContent("121 of 259 held");
  });

  it("adds the sports up to the published totals", () => {
    const p = patternResult()!;
    expect(p.sports.reduce((s, r) => s + r.tested, 0)).toBe(p.tested);
    expect(p.sports.reduce((s, r) => s + r.confirmed, 0)).toBe(p.confirmed);
    expect(new Set(p.sports.map((s) => s.sport)).size).toBe(p.sports.length);
  });

  it("gives every analytics page the chart palette in both themes", () => {
    const css = readFileSync(join(process.cwd(), "app/(analytics)/analytics.css"), "utf8");
    for (const theme of [PALETTE.light, PALETTE.dark]) expect(css).toContain(theme.map((hex, i) => `--series-${i + 1}: ${hex};`).join(" "));
  });
});
