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
import { apart, widestShare } from "@/components/analytics/calibration/CalibrationDisagreement";
import { stackDots } from "@/components/analytics/observation-dependence/ObservationDependence";
import { binRange, ReliabilityBins, tickLabel } from "./ReliabilityBins";
import { axisTicks, markOffsets, RowChart } from "./RowChart";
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
  it("sets marks that would cover each other one above the other, and leaves the rest on the line", () => {
    expect(markOffsets([0.249, 0.128, 0.1279], 0.25)).toEqual([0, -6.5, 6.5]);
    expect(markOffsets([0.1, 0.9], 1)).toEqual([0, 0]);
    expect(markOffsets([0.5, 0.5, 0.5], 1)).toEqual([-13, 0, 13]);
    const { container } = render(<RowChart id="t" title="T" axisLabel="A" caption="C" rows={[{ key: "a", label: "Row", points: [{ name: "Score-only", value: 0.128 }, { name: "Combined", value: 0.128 }] }]} />);
    expect([...container.querySelectorAll<HTMLElement>(".rc-track .rc-dot")].map((dot) => dot.style.top)).toEqual([expect.stringMatching(/- ?6\.5px/), expect.stringMatching(/\+ 6\.5px/)]);
    expect(container.querySelector(".rc-legend")).toHaveTextContent("only left to right counts");
  });
  it("says in the caption when an interval is as narrow as its dot", () => {
    const rows = [{ key: "a", label: "Narrow", ci: [0.0028, 0.0051] as const, points: [{ name: "Gap", value: 0.0039 }] }, { key: "b", label: "Wide", ci: [0.0488, 0.127] as const, points: [{ name: "Gap", value: 0.0852 }] }];
    const { container } = render(<RowChart id="t" title="T" axisLabel="A" caption="C" rows={rows} />);
    expect(container.querySelector("figcaption")).toHaveTextContent("In 1 of 2 rows the interval is about as narrow as its dot");
  });
});

describe("ReliabilityBins", () => {
  const bin = (p: number, y: number) => ({ p, y, n: 10, source: "model" as const });
  it("labels both ends of the axis", () => {
    expect([0, 0.25, 0.7, 1].map(tickLabel)).toEqual(["0", ".25", ".70", "1"]);
    const { container } = render(<ReliabilityBins bins={[bin(0.05, 0.1), bin(0.95, 0.9)]} />);
    const texts = [...container.querySelectorAll("text")].map((text) => text.textContent);
    expect(texts.filter((text) => text === "1")).toHaveLength(2);
    expect(texts).not.toContain(".00");
  });
  it("draws the range the bins have when they fill half the scale or less, and says so", () => {
    expect(binRange([bin(0.36, 0.4), bin(0.68, 0.65)])).toEqual([0.3, 0.7]);
    expect(binRange([bin(0.05, 0.1), bin(0.95, 0.9)])).toEqual([0, 1]);
    const { container } = render(<ReliabilityBins bins={[bin(0.36, 0.4), bin(0.68, 0.65)]} />);
    expect(container).toHaveTextContent("PREDICTED, .30 to .70 only");
    expect(container.querySelector("svg")!.getAttribute("aria-label")).toContain("both axes from 0.3 to 0.7");
  });
});

describe("observation dependence dots", () => {
  it("keeps every game: low values share one pile, equal values stack", () => {
    expect(stackDots([0.2, 0.95, 0.95, -0.1, 1])).toEqual([{ column: -1, level: 0 }, { column: 26, level: 0 }, { column: 26, level: 1 }, { column: -1, level: 1 }, { column: 35, level: 0 }]);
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

  it("sets the three soccer averages side by side with what each one counts", () => {
    const table = within(render(<StateReliability />).container).getByRole("table", { name: "International soccer, model only" });
    const minutes = showcase("soccer_calibration_pack").minute_ece;
    const market = showcase("calibration_by_market_type").market_types.soccer_match;
    const state = showcase("state_conditioned_calibration").sports.soccer_intl;
    const cells = within(table).getAllByRole("row").slice(1).map((r) => [...r.children].slice(1, 3).map((cell) => cell.textContent));
    const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
    const kept = state.n_records - state.n_skipped_no_state_field;
    expect(kept).toBe(minutes.n);
    expect(cells).toEqual([
      [market.n_rows.toLocaleString("en-US"), pct(market.model_ece)],
      [kept.toLocaleString("en-US"), pct(state.model_ece_n_weighted)],
      [minutes.n.toLocaleString("en-US"), pct(minutes.overall_weighted_ece)],
    ]);
  });

  it("splits the in-play gap by size of disagreement, and the parts rebuild the published gap", () => {
    expect(["<.02", ".05-.10", ">=.10"].map(apart)).toEqual(["Under 2 points apart", "5 to 10 points apart", "10 points or more apart"]);
    const profile = showcase("market_disagreement_profile").sports;
    const types = showcase("calibration_by_market_type").market_types;
    for (const [sport, type] of [["mlb", "mlb_moneyline"], ["soccer_intl", "soccer_match"]]) {
      const n = profile[sport].reduce((sum: number, b: { n: number }) => sum + b.n, 0);
      const gap = profile[sport].reduce((sum: number, b: { n: number; model_brier: number; market_brier: number }) => sum + b.n * (b.model_brier - b.market_brier), 0) / n;
      expect(n).toBe(types[type].n_rows);
      expect(gap).toBeCloseTo(types[type].brier_gap_model_minus_market, 5);
      expect(widestShare(profile[sport])).toBeGreaterThan(0.5);
    }
  });

  it("prints each month's gap and each range's games", () => {
    const months = render(<Calibration />).container.querySelector('table[aria-label="The gap in each month"]')!;
    const july = showcase("calibration_over_time").mlb["2026-07"];
    expect(months).toHaveTextContent(`+${(july.model_brier - july.market_brier).toFixed(4)}`);
    const bins = render(<ScoreDecomposition />).container.querySelector('table[aria-label="International soccer, model"]')!;
    const first = showcase("calibration_stability").sports.soccer_intl.sides.model_prob.bins[0];
    expect(within(bins as HTMLElement).getAllByRole("row")[1]).toHaveTextContent(`${first.n.toLocaleString("en-US")}${first.n_games}`);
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
