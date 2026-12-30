import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StateContrasts } from "./StateContrasts";
import type { StateContrastSport } from "@/lib/analytics/stateContrasts";

const sports: StateContrastSport[] = [
  { sport: "mlb", adjacentTimePairs: [{ id: "early(inn1-3)__mid(inn4-6)", fromTime: "early(inn1-3)", toTime: "mid(inn4-6)" }, { id: "mid(inn4-6)__late(inn7+)", fromTime: "mid(inn4-6)", toTime: "late(inn7+)" }], contrasts: [
    { sport: "mlb", from: { time: "early(inn1-3)", probabilityBand: ".2-.4", meanOutcomeFrequency: 0.35, n: 100 }, to: { time: "mid(inn4-6)", probabilityBand: ".2-.4", meanOutcomeFrequency: 0.48, n: 120 }, winprobDelta: 0.13, minSupportN: 100 },
    { sport: "mlb", from: { time: "mid(inn4-6)", probabilityBand: ".6-.8", meanOutcomeFrequency: 0.70, n: 80 }, to: { time: "late(inn7+)", probabilityBand: ".6-.8", meanOutcomeFrequency: 0.28, n: 90 }, winprobDelta: -0.42, minSupportN: 80 },
  ] },
  { sport: "soccer_intl", adjacentTimePairs: [{ id: "45-60__60-75", fromTime: "45-60", toTime: "60-75" }, { id: "60-75__75-90", fromTime: "60-75", toTime: "75-90" }], contrasts: [
    { sport: "soccer_intl", from: { time: "45-60", probabilityBand: ".4-.6", meanOutcomeFrequency: 0.39, n: 109 }, to: { time: "60-75", probabilityBand: ".4-.6", meanOutcomeFrequency: 1, n: 41 }, winprobDelta: 0.61, minSupportN: 41 },
    { sport: "soccer_intl", from: { time: "60-75", probabilityBand: ".6-.8", meanOutcomeFrequency: 0.61, n: 75 }, to: { time: "75-90", probabilityBand: ".6-.8", meanOutcomeFrequency: 0.73, n: 52 }, winprobDelta: 0.12, minSupportN: 52 },
  ] },
];

describe("StateContrasts", () => {
  it("filters rows when the adjacent time bucket changes", () => {
    render(<StateContrasts sports={sports} />);
    fireEvent.change(screen.getByLabelText("Adjacent time buckets"), { target: { value: "mid(inn4-6)__late(inn7+)" } });
    const table = screen.getByRole("table");
    expect(within(table).getByText("innings 4-6, forecast 60% to 80%")).toBeInTheDocument();
    expect(within(table).queryByText("innings 1-3, forecast 20% to 40%")).not.toBeInTheDocument();
  });

  it("prints the artifact date and says where the observation counts are", () => {
    const { container } = render(<StateContrasts sports={sports} asOf="2026-09-17" />);
    expect(container.querySelector("figcaption")).toHaveTextContent("2026-09-17");
    expect(container.querySelector("figcaption")).toHaveTextContent("Forecast observations are shown per row");
  });

  it("puts the difference beside the two phases, before the columns it is made of", () => {
    render(<StateContrasts sports={sports} />);
    expect(screen.getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Earlier phase", "Later phase", "Difference in outcome frequency",
      "Earlier outcome frequency", "Later outcome frequency", "Earlier forecasts", "Later forecasts", "Smaller group"]);
    const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell").map((td) => td.textContent);
    expect(cells).toEqual(["innings 1-3, forecast 20% to 40%", "innings 4-6, forecast 20% to 40%", "+13.00 pp", "35.00%", "48.00%", "100", "120", "100"]);
  });

  it("keeps all forecast-band contrasts behind an explicit control", () => {
    render(<StateContrasts sports={sports} />);
    const control = screen.getByLabelText("Forecast band");
    expect(within(control).getByRole("option", { name: "All forecast ranges" })).toBeInTheDocument();
    fireEvent.change(control, { target: { value: "all" } });
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("filters the table when the sport selector changes", () => {
    render(<StateContrasts sports={sports} />);
    fireEvent.change(screen.getByLabelText("State contrast sport"), { target: { value: "soccer_intl" } });
    const table = screen.getByRole("table");
    expect(within(table).getByText("minutes 45-60, forecast 40% to 60%")).toBeInTheDocument();
    expect(within(table).getByText("minutes 60-75, forecast 40% to 60%")).toBeInTheDocument();
    expect(within(table).getByText("109")).toBeInTheDocument();
    expect(within(table).getAllByText("41")[0]).toBeInTheDocument();
  });

  it("resets an unavailable origin band to same band when the time pair changes", () => {
    render(<StateContrasts sports={sports} />);
    fireEvent.change(screen.getByLabelText("State contrast sport"), { target: { value: "soccer_intl" } });
    const bandControl = screen.getByLabelText("Forecast band");
    fireEvent.change(bandControl, { target: { value: ".4-.6" } });
    fireEvent.change(screen.getByLabelText("Adjacent time buckets"), { target: { value: "60-75__75-90" } });
    expect(bandControl).toHaveValue("same");
    expect(within(screen.getByRole("table")).getByText("minutes 60-75, forecast 60% to 80%")).toBeInTheDocument();
  });

  it("states the definition that rules out transition and paired-game readings without an independence claim", () => {
    render(<StateContrasts sports={sports} />);
    const definition = screen.getByText(/differences BETWEEN GROUPS of forecasts/);
    expect(definition).toHaveTextContent("not transition frequencies and not paired movements within individual games");
    expect(definition).toHaveTextContent("does not follow identical games");
    expect(screen.queryByText(/independent published populations/i)).not.toBeInTheDocument();
  });

  it("keeps both populations and the difference together in compact cards, with a full-table control", () => {
    const { container } = render(<StateContrasts sports={sports} />);
    const compact = screen.getByRole("list", { name: "MLB compact state contrasts" });
    expect(within(compact).getByText("Earlier phase: innings 1-3, forecast 20% to 40%")).toBeInTheDocument();
    expect(within(compact).getByText("Later phase: innings 4-6, forecast 20% to 40%")).toBeInTheDocument();
    expect(within(compact).getByText((_, element) => Boolean(element?.classList.contains("sc-compact-values") && element.textContent === "Outcome frequency 35.00% | Forecast observations 100"))).toBeInTheDocument();
    expect(within(compact).getByText((_, element) => Boolean(element?.classList.contains("sc-compact-values") && element.textContent === "Outcome frequency 48.00% | Forecast observations 120"))).toBeInTheDocument();
    expect(within(compact).getByText((_, element) => Boolean(element?.classList.contains("sc-compact-delta") && element.textContent === "Difference +13.00 pp | Smaller group 100"))).toBeInTheDocument();
    const control = screen.getByRole("button", { name: "Full table" });
    expect(container.querySelector(".sc-full-table-open")).toBeNull();
    fireEvent.click(control);
    expect(container.querySelector(".sc-full-table-open")).toBeInTheDocument();
    expect(control).toHaveAttribute("aria-expanded", "true");
  });
});
