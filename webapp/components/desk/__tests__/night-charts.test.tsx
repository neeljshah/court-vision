// night-charts.test.tsx -- the night charts print the counts of the files they read, and a
// night without a receipt is named, not drawn as zero.
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { loadDesk } from "@/lib/desk.server";
import { loadPaperLedger } from "../paperLedger.server";
import { loadQuoteLife } from "../deskExtras.server";
import { LedgerNightsChart, NightCalendar, QuoteLifeChart, calendarDays } from "../NightCharts";

describe("LedgerNightsChart", () => {
  it("one line per ledger night, and the title carries the file's totals", () => {
    const ledger = loadPaperLedger()!;
    render(<LedgerNightsChart ledger={ledger} />);
    const chart = screen.getByTestId("ledger-nights-chart");
    const items = within(chart).getAllByRole("listitem");
    expect(items).toHaveLength(ledger.length);
    ledger.forEach((n, i) => expect(items[i].textContent).toContain(`${n.date}${n.fills} fills`));
    expect(chart.textContent).toContain(`${ledger.reduce((a, n) => a + n.fills, 0)} simulated fills in ${ledger.length} nights`);
  });
});

describe("QuoteLifeChart", () => {
  it("the one-contract count agrees with the one-night table and with the ledger", () => {
    const fr = loadDesk()!.execution!.fill_realism!;
    const cell = (ttl: string) => fr.grid_table.find((g) => g.ttl_s === ttl && g.units === "1")!.fills_credited;
    expect(loadQuoteLife(fr.date)).toMatchObject({ five: cell("5"), thirty: cell("30") });
    for (const n of loadPaperLedger()!) expect(loadQuoteLife(n.date)?.five, n.date).toBe(n.fills);
  });

  it("draws nights with a receipt and names the others", () => {
    const nights = loadDesk()!.record!.nights;
    const rows = nights.flatMap((n) => loadQuoteLife(n.date) ?? []);
    const without = nights.filter((n) => !rows.some((r) => r.date === n.date)).map((n) => n.date);
    render(<QuoteLifeChart rows={rows} missing={without} ledger={loadPaperLedger()!} />);
    const chart = screen.getByTestId("quote-life-chart");
    expect(within(chart).getAllByRole("listitem")).toHaveLength(nights.length - without.length);
    for (const d of without) expect(chart.querySelector("figcaption")!.textContent).toContain(d);
  });
});

describe("NightCalendar", () => {
  it("shows every calendar day, with the days that have no record", () => {
    const nights = [
      { date: "2026-10-30", status: "COMPLETE", reasons: [] },
      { date: "2026-11-02", status: "PARTIAL", reasons: ["a", "a", "b"] },
    ];
    expect(calendarDays(nights).map((d) => [d.date, d.night?.status ?? null])).toEqual([
      ["2026-10-30", "COMPLETE"], ["2026-10-31", null], ["2026-11-01", null], ["2026-11-02", "PARTIAL"]]);
    render(<NightCalendar nights={nights} words={[["a", "ran out of time"]]} />);
    const text = screen.getByTestId("night-calendar").textContent ?? "";
    expect(text).toContain("Every step finished on 1 of 4 days; 2 days have no record at all");
    expect(text).toMatch(/ran out of time1b1/);
  });
});
