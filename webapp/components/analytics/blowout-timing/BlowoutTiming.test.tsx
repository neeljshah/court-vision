import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BlowoutTiming } from "./BlowoutTiming";
import type { BlowoutTimingSport } from "@/lib/analytics/blowoutTiming";
import { buildBlowoutTiming } from "@/lib/analytics/blowoutTiming";
import published from "@/public/data/showcase/blowout_dynamics.json";

const sports: BlowoutTimingSport[] = [
  { sport: "mlb", asOf: null, unit: "runs", clockField: "inning", nGamesRaw: 178, nGamesUsable: 178, minTicksFloor: 10, minGamesPerThreshold: 10, thresholds: [{ threshold: 2, nGamesTotal: 20, nGamesDecided: 10, incidence: 0.5, publishedIncidence: 0.5, masked: false, maskReason: null, p25: 4, median: 6, p75: 8 }] },
  { sport: "soccer_intl", asOf: null, unit: "goals", clockField: "minute", nGamesRaw: 29, nGamesUsable: 29, minTicksFloor: 10, minGamesPerThreshold: 10, thresholds: [{ threshold: 1, nGamesTotal: 29, nGamesDecided: 14, incidence: 0.482759, publishedIncidence: 0.4828, masked: false, maskReason: null, p25: 22.75, median: 39.5, p75: 56.25 }, { threshold: 2, nGamesTotal: 29, nGamesDecided: 3, incidence: 0.103448, publishedIncidence: 0.1034, masked: true, maskReason: "Below the published minimum of 10 decided games.", p25: null, median: null, p75: null }] },
];

describe("BlowoutTiming", () => {
  it("renders incidence and conditional timing panels for each sport", () => {
    render(<BlowoutTiming sports={sports} />);
    const mlb = screen.getByRole("heading", { name: "MLB" }).closest("section");
    expect(within(mlb as HTMLElement).getByRole("heading", { name: "Incidence" })).toBeInTheDocument();
    expect(within(mlb as HTMLElement).getByRole("heading", { name: "Conditional timing" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "International soccer" })).toBeInTheDocument();
  });

  it("keeps a masked row visibly identified with its reason", () => {
    const { container } = render(<BlowoutTiming sports={sports} />);
    const masked = container.querySelectorAll('.bt-panels [data-masked="true"]');
    expect(masked).toHaveLength(2);
    expect(masked[0]).toHaveClass("bt-is-masked");
    expect(masked[0]).toHaveTextContent("Below the published minimum of 10 decided games.");
  });

  it("states that timing scales are not pooled across innings and minutes", () => {
    render(<BlowoutTiming sports={sports} />);
    expect(screen.getAllByText(/innings and minutes are not combined/i)).toHaveLength(2);
    expect(screen.getAllByText((_, element) => element?.textContent === "Margin unit: runs | Clock field: inning")[0]).toBeInTheDocument();
    expect(screen.getAllByText((_, element) => element?.textContent === "Margin unit: goals | Clock field: minute")[0]).toBeInTheDocument();
  });

  it("keeps decorative bars hidden while retaining the published text values", () => {
    const { container } = render(<BlowoutTiming sports={sports} />);
    const bars = Array.from(container.querySelectorAll(".bt-bar-track"));
    expect(bars.length).toBeGreaterThan(0);
    expect(bars.every(bar => bar.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(screen.getAllByText("10 / 20 (50.0%)").length).toBeGreaterThan(0);
    expect(screen.getAllByText("inning 4 / inning 6 / inning 8").length).toBeGreaterThan(0);
  });

  it("shows raw and usable game counts beside the panels with both floors", () => {
    render(<BlowoutTiming sports={sports} />);
    const eligibility = screen.getAllByText((_, element) => Boolean(element?.classList.contains("bt-eligibility")));
    expect(eligibility).toHaveLength(2);
    expect(eligibility[0]).toHaveTextContent("178 raw games, 178 usable games with at least 10 parseable score ticks");
    expect(eligibility[1]).toHaveTextContent("29 raw games, 29 usable games with at least 10 parseable score ticks");
    expect(eligibility.every(item => item.textContent?.includes("10 decided games for clock quartiles"))).toBe(true);
  });

  it("keeps each compact card's threshold, conditional support, and labelled quartiles together", () => {
    const { container } = render(<BlowoutTiming sports={sports} />);
    const compactRows = container.querySelectorAll(".bt-compact-row");
    expect(compactRows).toHaveLength(3);
    expect(compactRows[0]).toHaveTextContent("2 runs");
    expect(compactRows[0]).toHaveTextContent("Margin held to the last tick in 10 / 20 (50.0%) games");
    expect(compactRows[0]).toHaveTextContent("p25");
    expect(compactRows[0]).toHaveTextContent("inning 4");
    expect(compactRows[0]).toHaveTextContent("median");
    expect(compactRows[0]).toHaveTextContent("inning 6");
    expect(compactRows[0]).toHaveTextContent("p75");
    expect(compactRows[0]).toHaveTextContent("inning 8");
  });

  it("marks only compact rows as mobile-visible", () => {
    const { container } = render(<BlowoutTiming sports={sports} />);
    const panels = container.querySelectorAll(".bt-panels");
    const compactRows = container.querySelectorAll(".bt-compact-rows");
    expect(panels).toHaveLength(2);
    expect(compactRows).toHaveLength(2);
    expect(Array.from(panels).every(item => item.classList.contains("bt-mobile-hidden"))).toBe(true);
    expect(Array.from(compactRows).every(item => item.classList.contains("bt-mobile-visible"))).toBe(true);
    expect(container.querySelectorAll(".bt-panels.bt-mobile-visible")).toHaveLength(0);
  });

  it("withholds source-masked incidence bars and percentages while retaining both counts", () => {
    render(<BlowoutTiming sports={buildBlowoutTiming(published)} />);
    const incidence = screen.getByRole("list", { name: "International soccer incidence by threshold" });
    const rows = within(incidence).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("12 / 26 (46.2%)");
    expect(rows[0].querySelector(".bt-incidence-bar")).not.toBeNull();
    for (const [index, count] of [[1, 3], [2, 0]]) {
      expect(rows[index]).toHaveTextContent(`${count} / 26`);
      expect(rows[index]).toHaveTextContent("Below the published minimum of 10 decided games.");
      expect(rows[index]).not.toHaveTextContent("%");
      expect(rows[index].querySelector(".bt-bar-track")).toBeNull();
    }
    const compact = screen.getByRole("list", { name: "International soccer compact threshold details" });
    const cards = within(compact).getAllByRole("listitem");
    expect(cards[1]).toHaveTextContent("3 / 26");
    expect(cards[2]).toHaveTextContent("0 / 26");
    for (const card of cards.slice(1)) {
      expect(card).not.toHaveTextContent("%");
      expect(card).toHaveTextContent("Below the published minimum of 10 decided games.");
      expect(within(card).getAllByText("Not published")).toHaveLength(3);
    }
  });

  it("shows source date and usable-game populations while keeping the observation window unknown", () => {
    render(<BlowoutTiming sports={buildBlowoutTiming(published)} />);
    expect(screen.getAllByText("Source as of 2026-09-17")).toHaveLength(2);
    expect(screen.getAllByText("Observation window not published.")).toHaveLength(2);
    expect(screen.getByText("n usable games=174")).toBeInTheDocument();
    expect(screen.getByText("n usable games=26")).toBeInTheDocument();
    expect(screen.queryByText("n not published")).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "MLB incidence by threshold" })).toHaveTextContent("130 / 174 (74.7%)");
  });

  it.each([null, "published snapshot", "2026-02-30"])("retains the missing-date fallback for %s", asOf => {
    render(<BlowoutTiming sports={[{ ...sports[0], asOf }]} />);
    expect(screen.getByText("Date not published.")).toBeInTheDocument();
    expect(screen.getByText("Observation window not published.")).toBeInTheDocument();
  });

  it("distinguishes missing eligibility counts from a published zero", () => {
    const { rerender } = render(<BlowoutTiming sports={[{ ...sports[0], nGamesRaw: null, nGamesUsable: null }]} />);
    expect(screen.getByText("raw game count not published")).toBeInTheDocument();
    expect(screen.getByText("usable game count not published")).toBeInTheDocument();
    expect(screen.getByText("n not published")).toBeInTheDocument();
    expect(screen.queryByText("0 usable games")).not.toBeInTheDocument();
    rerender(<BlowoutTiming sports={[{ ...sports[0], nGamesRaw: 0, nGamesUsable: 0 }]} />);
    expect(screen.getByText("0 raw games")).toBeInTheDocument();
    expect(screen.getByText("0 usable games")).toBeInTheDocument();
    expect(screen.getByText("n usable games=0")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "MLB incidence by threshold" })).toHaveTextContent("10 / 20 (50.0%)");
  });
});
