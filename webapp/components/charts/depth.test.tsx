// The depth sections of the forecast-quality pages: every figure re-derived from its public file.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BANNED_COPY, RETRACTED_TOKENS } from "@/lib/packetVerdicts";
import { buildCalibrationReliability } from "@/lib/analytics/calibrationReliability";
import { binContributions } from "@/components/analytics/score-decomposition/DecompositionDepth";
import { widestPhase } from "@/components/analytics/state-reliability/WidestPhase";
import { loadStateReliability } from "@/lib/analytics/stateReliability.server";
import { axisTicks, RowChart } from "./RowChart";
import { crpsTally, gapTally, marketGaps, sampleTables } from "./marketGaps.server";
import Calibration from "@/app/(analytics)/analytics/calibration/page";
import StateReliability from "@/app/(analytics)/analytics/state-reliability/page";
import ScoreDecomposition from "@/app/(analytics)/analytics/score-decomposition/page";
import ResidualAnatomy from "@/app/(analytics)/analytics/residual-anatomy/page";
import ObservationDependence from "@/app/(analytics)/analytics/observation-dependence/page";
import CrossSport from "@/app/(analytics)/analytics/cross-sport-comparability/page";
import Forecaster from "@/app/(analytics)/analytics/forecaster/page";

const read = (path: string) => JSON.parse(readFileSync(join(process.cwd(), path), "utf8"));
const showcase = (id: string) => read(`public/data/showcase/${id}.json`);
const row = (container: HTMLElement, chart: string, key: string) => container.querySelector(`[data-chart="${chart}"] [data-row="${key}"]`)!;

describe("RowChart", () => {
  it("keeps zero and every value inside round ticks", () => {
    expect(axisTicks(-0.0042, 0.127)).toEqual([-0.05, 0, 0.05, 0.1, 0.15]);
    expect(axisTicks(0.2, 0.41)[0]).toBe(0);
    expect(axisTicks(0, 0)).toContain(0);
  });
  it("places the interval and prints its values beside it", () => {
    const { container } = render(<RowChart id="t" title="T" axisLabel="A" caption="C" signed rows={[{ key: "a", label: "Row", ci: [-1, 3], points: [{ name: "Gap", value: 1 }] }]} />);
    const item = row(container, "t", "a");
    expect(item).toHaveTextContent("[-1.0000, +3.0000]");
    // ticks run from -1 to 3
    expect((item.querySelector(".rc-ci") as HTMLElement).style.left).toBe("0%");
    expect((item.querySelector(".rc-dot") as HTMLElement).style.left).toBe("50%");
  });
});

describe("gaps to the market", () => {
  it("holds every canonical and checkpoint Brier gap on one sign convention", () => {
    const rows = marketGaps();
    const canon = read("../docs/evidence/CANONICAL_FIGURES.json").figures.filter((f: { metric: string; ci95?: unknown }) => f.metric === "Brier" && f.ci95);
    const board = showcase("cross_sport_scoreboard").rows.filter((r: { market: string }) => r.market.includes("Brier"));
    expect(rows).toHaveLength(canon.length + board.length);
    for (const f of canon) expect(rows.find((r) => r.key === f.key)).toMatchObject({ gap: f.gap, ci: f.ci95, n: f.n });
    for (const f of board) expect(rows.find((r) => r.key === `${f.sport}-${f.checkpoint}`)!.gap).toBeCloseTo(-f.paired_delta_mean, 4);
    const tally = gapTally(rows);
    expect(tally.worse + tally.better + tally.unclear).toBe(rows.length);
    expect(tally.better).toBe(0);
  });
  it("counts the CRPS rows it leaves out, and prints no date for the checkpoint rows", () => {
    const crps = showcase("cross_sport_scoreboard").rows.filter((r: { market: string }) => r.market.includes("CRPS"));
    const better = crps.filter((r: { paired_delta_95ci: number[] }) => r.paired_delta_95ci[0] > 0);
    expect(crpsTally()).toMatchObject({ rows: crps.length, better: better.length });
    const checkpoints = sampleTables().flatMap((table) => table.rows).filter((r) => r[0].endsWith("one per game"));
    expect(checkpoints.length).toBeGreaterThan(0);
    for (const r of checkpoints) expect(r[3]).toBe("not published");
  });
  it("lists the repaired in-play corpus of each sport once", () => {
    const mlb = sampleTables().find((table) => table.sport === "mlb")!.rows;
    const kept = showcase("calibration_stability").sports.mlb;
    expect(mlb.at(-1)).toEqual(expect.arrayContaining([kept.n_games.toLocaleString("en-US"), kept.n_rows.toLocaleString("en-US")]));
    expect(sampleTables().find((table) => table.sport === "nba")!.rows.filter((r) => r[0].startsWith("Moneyline"))).toHaveLength(1);
  });
});

describe("the depth sections", () => {
  it.each([
    ["calibration", Calibration], ["state-reliability", StateReliability], ["score-decomposition", ScoreDecomposition], ["residual-anatomy", ResidualAnatomy],
    ["observation-dependence", ObservationDependence], ["cross-sport-comparability", CrossSport], ["forecaster", Forecaster],
  ])("%s: contents links resolve, one h1, each chart has a caption and clean words", (name, Page) => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll("h1")).toHaveLength(1);
    const links = within(screen.getByRole("navigation", { name: "On this page" })).getAllByRole("link");
    for (const link of links) expect(container.querySelector(link.getAttribute("href")!), link.textContent!).not.toBeNull();
    const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
    const landmarks = [...container.querySelectorAll('section[aria-label], section[aria-labelledby], [role="region"], nav')]
      .map((el) => el.getAttribute("aria-label") ?? container.querySelector(`[id="${el.getAttribute("aria-labelledby")}"]`)?.textContent);
    expect(landmarks.filter((label, index) => landmarks.indexOf(label) !== index)).toEqual([]);
    const charts = [...container.querySelectorAll("[data-chart]")];
    expect(charts.length).toBeGreaterThan(0);
    for (const chart of charts) {
      const text = chart.textContent!.replace(/\s+/g, " ");
      if (process.env.PRINT_ANSWERS) console.log(`[${name}] ${chart.querySelector("h3")!.textContent} || ${text}`);
      expect(chart.querySelector("figcaption")!.textContent!.length).toBeGreaterThan(60);
      expect(text).not.toMatch(/undefined|NaN|null|Infinity/);
      expect(BANNED_COPY.test(text)).toBe(false);
      for (const token of RETRACTED_TOKENS) expect(text).not.toContain(token);
    }
  });

  it("prints the published phase, month and bin figures", () => {
    const phase = showcase("brier_skill_scores").sports.mlb.grains["early(inn1-3)"];
    const state = render(<StateReliability />).container;
    expect(row(state, "phase-brier", "mlb-early(inn1-3)")).toHaveTextContent(phase.brier_model.toFixed(4));
    const late = showcase("state_conditioned_calibration").sports.soccer_intl.buckets.filter((b: { source: string; time_bucket: string }) => b.source === "model" && b.time_bucket === "75-90+");
    const low = late.find((b: { prob_bucket: string }) => b.prob_bucket === "0-.2");
    expect(state.querySelector('[data-chart="phase-brier"] figcaption')).toHaveTextContent(`${low.n} of the model's ${late.reduce((sum: number, b: { n: number }) => sum + b.n, 0)} forecasts were below 20% (average ${(low.mean_p * 100).toFixed(1)}%). The average result of those ${low.n} was ${(low.mean_y * 100).toFixed(1)}%`);
    const calibration = render(<Calibration />).container;
    expect(row(calibration, "brier-months", "mlb-2026-06")).toHaveTextContent(showcase("calibration_over_time").mlb["2026-06"].market_brier.toFixed(4));
    const bins = calibration.querySelector('[data-testid="bin-counts-model"]')!;
    for (const bin of showcase("calibration_stability").sports.mlb.sides.model_prob.bins) expect(bins).toHaveTextContent(bin.n.toLocaleString("en-US"));
  });

  it("the ranges of the widest phase add up to its average gap", () => {
    for (const sport of loadStateReliability()) {
      const top = widestPhase(sport)!;
      expect(top.rows.reduce((sum, item) => sum + item.points[0].value, 0)).toBeCloseTo(top.gap * 100, 6);
    }
  });

  it("bin contributions add up to the published reliability part", () => {
    for (const series of buildCalibrationReliability(showcase("calibration_stability"))) {
      const total = binContributions(series).reduce((sum, value) => sum + value, 0);
      expect(total).toBeCloseTo(showcase("murphy_decomposition").sports[series.sport][`${series.side}_prob`].reliability, 4);
    }
  });
});
