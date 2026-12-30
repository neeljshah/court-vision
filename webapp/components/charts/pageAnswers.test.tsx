import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { loadCalibrationReliability } from "@/lib/analytics/calibrationReliability";
import { BANNED_COPY, RETRACTED_TOKENS } from "@/lib/packetVerdicts";
import { bandName, phaseName, weightedGap, wilson95 } from "./answerMath";
import { exampleBins, HowToReadReliability, ReliabilityReading } from "./HowToReadReliability";
import StateReliability from "@/app/(analytics)/analytics/state-reliability/page";
import ScoreDecomposition from "@/app/(analytics)/analytics/score-decomposition/page";
import ResidualAnatomy from "@/app/(analytics)/analytics/residual-anatomy/page";
import ObservationDependence from "@/app/(analytics)/analytics/observation-dependence/page";
import BlowoutTiming from "@/app/(analytics)/analytics/blowout-timing/page";
import StateContrasts from "@/app/(analytics)/analytics/state-contrasts/page";
import CrossSport from "@/app/(analytics)/analytics/cross-sport-comparability/page";
import CountContext from "@/app/(analytics)/analytics/count-context/page";
import PitchSequencing from "@/app/(analytics)/analytics/pitch-sequencing/page";
import Forecaster from "@/app/(analytics)/analytics/forecaster/page";
import TheLoop from "@/app/(analytics)/analytics/the-loop/page";
import Calibration from "@/app/(analytics)/analytics/calibration/page";

describe("answerMath", () => {
  it("names buckets in plain words and derives the two figures", () => {
    expect(phaseName("mid(inn4-6)")).toBe("innings 4-6");
    expect(phaseName("late(inn7+)")).toBe("innings 7 and later");
    expect(phaseName("75-90+")).toBe("minutes 75-90+");
    expect(bandName(".8-1")).toBe("80% to 100%");
    expect(weightedGap([{ n: 1, calibrationError: -0.1 }, { n: 3, calibrationError: 0.2 }])).toBeCloseTo(0.175, 9);
    expect(weightedGap([])).toBeNull();
    const [lo, hi] = wilson95(5, 10)!;
    expect(lo).toBeCloseTo(0.2366, 4);
    expect(hi).toBeCloseTo(0.7634, 4);
    expect(wilson95(1, 0)).toBeNull();
  });
});

describe("reliability chart guide", () => {
  it("picks one bin whose gap interval excludes zero and one whose interval does not", () => {
    const series = loadCalibrationReliability();
    const { clear, unclear } = exampleBins(series.find((s) => s.sport === "mlb" && s.side === "model")!.bins);
    expect(clear!.gapCi[0] > 0 || clear!.gapCi[1] < 0).toBe(true);
    expect(unclear!.gapCi[0] <= 0 && unclear!.gapCi[1] >= 0).toBe(true);
    render(<><HowToReadReliability series={series} /><ReliabilityReading series={series} /></>);
    expect(screen.getByRole("heading", { name: "How to read a reliability chart" })).toBeInTheDocument();
    for (const { diagnostics: d } of series) expect(screen.getByTestId("reliability-reading")).toHaveTextContent(`${d.nSignificantBins} of ${d.nEligibleBins}`);
  });
});

describe("the answer box", () => {
  it.each([
    ["calibration", Calibration], ["state-reliability", StateReliability], ["score-decomposition", ScoreDecomposition],
    ["residual-anatomy", ResidualAnatomy], ["observation-dependence", ObservationDependence], ["blowout-timing", BlowoutTiming],
    ["state-contrasts", StateContrasts], ["cross-sport-comparability", CrossSport], ["count-context", CountContext],
    ["pitch-sequencing", PitchSequencing], ["forecaster", Forecaster], ["the-loop", TheLoop],
  ])("%s states question, answer, sample and limits with no hole in the figures", (name, Page) => {
    render(<Page />);
    const box = screen.getByRole("region", { name: "The answer in short" });
    const text = (box.textContent ?? "").replace(/\s+/g, " ");
    if (process.env.PRINT_ANSWERS) console.log(`[${name}] ${text}`);
    for (const label of ["Question", "Answer", "Sample and interval", "Not shown here"]) expect(text).toContain(label);
    expect(text).toMatch(/\d/);
    expect(text).not.toMatch(/undefined|NaN|null|not published (games|ticks|forecasts)/);
    expect(BANNED_COPY.test(text)).toBe(false);
    for (const token of RETRACTED_TOKENS) expect(text).not.toContain(token);
  });
});
