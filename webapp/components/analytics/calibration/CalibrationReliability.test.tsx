import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CalibrationReliability from "./CalibrationReliability";
import type { ReliabilitySeries } from "@/lib/analytics/calibrationReliability";

const series: ReliabilitySeries[] = ["mlb", "soccer_intl"].flatMap(sport => (["model", "market"] as const).map(side => ({ sport, side, meta: { nBoot: 1000, ciPct: [2.5, 97.5], clusterUnit: "game_id", minGamesPerBinFloor: 5, asOf: null, nRows: 20, nGames: 5, lowPower: false }, diagnostics: { brier: sport === "mlb" ? 0.2 : 0.3, nEligibleBins: 10, nSignificantBins: sport === "mlb" ? 2 : 7, nWithinNoiseBins: 8 }, bins: [{ binLo: 0, binHi: 0.1, meanP: side === "model" ? 0.04 : 0.06, meanY: sport === "mlb" ? 0.08 : 0.12, meanYCi: [0.02, 0.15], gap: 0.04, gapCi: [-0.01, 0.09], n: 20, nGames: 5, lowN: false }] })));

describe("CalibrationReliability", () => {
  it("renders the published bins and their table", async () => {
    render(<CalibrationReliability series={series} />);
    expect(await screen.findByTestId("reliability-diagram")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: /published reliability bins for mlb/i })).toHaveTextContent("0% to 10%");
    expect(screen.getAllByText("20").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("MLB:")).toBeInTheDocument();
    expect(screen.getByText(/20 ticks from 5 games; ticks are not independent games/i)).toBeInTheDocument();
    expect(screen.getByRole("table", { name: /published reliability bins for mlb/i })).toHaveTextContent("Gap (pp)");
    expect(screen.getByRole("table", { name: /published reliability bins for mlb/i })).toHaveTextContent("4.00 pp");
  });

  it("switches sports", async () => {
    render(<CalibrationReliability series={series} />);
    fireEvent.change(await screen.findByLabelText("Reliability sport"), { target: { value: "soccer_intl" } });
    expect(screen.getByRole("table", { name: /international soccer/i })).toBeInTheDocument();
    await waitFor(() => expect(window.location.search).toContain("sport=soccer_intl"));
  });

  it("updates the worked example and diagnostics with the selected sport", async () => {
    window.history.replaceState(null, "", "/analytics/calibration");
    render(<CalibrationReliability series={series} />);
    expect(await screen.findByText("MLB / Model worked example")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Reliability sport"), { target: { value: "soccer_intl" } });
    expect(screen.getByText("International soccer / Model worked example")).toBeInTheDocument();
    expect(screen.getAllByText("0.300000").length).toBeGreaterThan(0);
  });

  it("filters the table to one selected series", async () => {
    render(<CalibrationReliability series={series} />);
    fireEvent.click(await screen.findByRole("button", { name: "Model" }));
    const table = screen.getByRole("table", { name: /published reliability bins/i });
    expect(within(table).getAllByText("Model")).toHaveLength(1);
    expect(within(table).queryByText("Market")).not.toBeInTheDocument();
  });

  it("restores the exact requested reliability bin from the URL", async () => {
    const exactBinSeries: ReliabilitySeries[] = [{ ...series[0], bins: [...series[0].bins, { binLo: 0.5, binHi: 0.6, meanP: 0.5436, meanY: 0.4619, meanYCi: [0.3685, 0.5575], gap: -0.0818, gapCi: [-0.1736, 0.0137], n: 17652, nGames: 186, lowN: false }] }];
    window.history.replaceState(null, "", "/analytics/calibration?sport=mlb&series=model&bin_lo=0.5&bin_hi=0.6");
    render(<CalibrationReliability series={exactBinSeries} />);
    expect(await screen.findByRole("heading", { name: "50% to 60% probability bin" })).toBeInTheDocument();
  });

  it("writes the inspected bin to the URL over the one the link carried", async () => {
    window.history.replaceState(null, "", "/analytics/calibration?sport=mlb&series=model&bin_lo=0.5&bin_hi=0.6");
    render(<CalibrationReliability series={series} />);
    fireEvent.click(await screen.findByRole("button", { name: "Inspect bin, Model 0% to 10%" }));
    await waitFor(() => expect(new URLSearchParams(window.location.search).get("bin_lo")).toBe("0"));
    expect(new URLSearchParams(window.location.search).get("bin_hi")).toBe("0.1");
  });

  it("draws on the validated palette with direct labels, hover targets and a table toggle", async () => {
    window.history.replaceState(null, "", "/analytics/calibration");
    render(<CalibrationReliability series={series} />);
    const svg = await screen.findByTestId("reliability-diagram");
    const first = series[0].bins.find(bin => bin.meanP !== null && bin.meanY !== null)!;
    expect(svg.getAttribute("aria-label")).toContain(`${first.meanP!.toFixed(2)} predicted, ${first.meanY!.toFixed(2)} observed`);
    const strokes = [...svg.querySelectorAll("path")].map(p => p.getAttribute("stroke"));
    expect(strokes).toEqual(["var(--series-1)", "var(--series-2)"]);
    expect(within(svg).getByText("Model")).toBeInTheDocument();
    expect(screen.getAllByTestId("cr-hit")[0].querySelector("title")?.textContent).toMatch(/5 games/);
    fireEvent.click(screen.getByRole("button", { name: "Show as table" }));
    expect(screen.queryByTestId("reliability-diagram")).not.toBeInTheDocument();
    expect(screen.getByRole("table", { name: /published reliability bins/i })).toBeInTheDocument();
  });
});
