import { describe, expect, it } from "vitest";
import { getLabData } from "./labData";
import { displayMeasurement, rankedRows } from "./labTypes";
import { snapshot } from "./labHelpers";
const data = getLabData();
describe("measurement lab source contracts", () => {
  it("reads experimental headlines from each artifact instead of the older index copy", () => {
    for (const card of data.novel.filter(card => !["novel_live_clock_fraction", "novel_market_foresight_premium", "novel_schedule_fatigue_tax"].includes(card.module))) {
      expect(card.headline).toBe(snapshot<{ headline: string }>(card.module).headline);
    }
    const fatigueHeadline = data.novel.find(card => card.module === "novel_schedule_fatigue_tax")!.headline;
    expect(fatigueHeadline).toContain("Under review");
    expect(fatigueHeadline).not.toMatch(/-1\.73|-0\.38|ORtg season-averaged/);
    const liveClock = data.novel.find(card => card.module === "novel_live_clock_fraction")!.headline;
    expect(liveClock).toContain("LCF 0.7368 at 3 runs (inning clock; 174 usable score paths)");
    expect(liveClock).toContain("LCF 0.5994 at 1 goals (minute clock; 26 usable score paths)");
    expect(liveClock).toContain("these values do not rank sports");
    expect(liveClock).not.toMatch(/0\.833|stays contested later|than soccer/);
    const foresight = data.novel.find(card => card.module === "novel_market_foresight_premium")!.headline;
    expect(foresight).toContain("MLB / 1: MFP 0.051 (3589 checkpoint observations)");
    expect(foresight).toContain("MLB / 10: MFP 0.411 (46 checkpoint observations)");
    expect(foresight).toContain("INTERNATIONAL SOCCER / 0: MFP 0.6779 (150 checkpoint observations)");
    expect(foresight).toContain("INTERNATIONAL SOCCER / 90: MFP 1.4861 (33 checkpoint observations)");
    expect(foresight).toContain("do not establish an in-game trend");
    expect(foresight).not.toMatch(/rises|over the game/);
  });
  it("withholds the ORtg effect while retaining schedule counts, composite, and units", () => {
    const fatigue = data.datasets.find(d => d.id === "schedule-fatigue")!;
    expect(fatigue.fields[0].key).toBe("b2b_freq");
    expect(fatigue.rows).toHaveLength(90);
    const denver = fatigue.rows.find(r => r.label === "DEN" && r.group === "2025-26")!;
    expect(denver.values.sft_credible_pts_per100_ortg).toBeNull();
    expect(denver.values.sft_descriptive_composite_per36).toBe(-.0687);
    expect(denver.values.b2b_freq).toBe(.218);
    expect(denver.values.b2b_games).toBe(17);
    expect(fatigue.status).toBe("Under review");
    expect(displayMeasurement(.218, { key: "b2b", label: "B2B", unit: "percent" })).toBe("21.8%");
    expect(displayMeasurement(-.0618, { key: "delta", label: "Difference", unit: "pp" })).toBe("-6.18 pp");
  });
  it("preserves censoring and empty WTA cohorts instead of zero effects", () => {
    const lhl = data.datasets.find(d => d.id === "line-half-life")!;
    expect(lhl.rows.find(r => r.label === "TENNIS")?.values.half_life_hours).toBeNull();
    expect(lhl.rows.find(r => r.label === "TENNIS")?.note).toContain(">6");
    expect(lhl.rows.find(r => r.label === "TENNIS")?.definition?.observationWindow).toBe("2026-07-03 to 2026-07-17 (15 days)");
    expect(data.datasets.filter(d => d.id.startsWith("tennis-wta")).every(d => d.rows.length === 0)).toBe(true);
  });
  it("carries published comparison definitions into incompatible cohorts", () => {
    const lcf = data.datasets.find(d => d.id === "live-clock")!;
    expect(lcf.rows.map(row => row.definition?.unit)).toEqual(["runs", "goals"]);
    expect(lcf.rows.map(row => row.definition?.clockField)).toEqual(["inning", "minute"]);
    const fatigue = data.datasets.find(d => d.id === "schedule-fatigue")!;
    expect(new Set(fatigue.rows.map(row => row.definition?.season))).toEqual(new Set(["2023-24", "2024-25", "2025-26"]));
    const rim = data.datasets.find(d => d.id === "rim-deterrence")!;
    expect(new Set(rim.rows.map(row => row.definition?.season))).toEqual(new Set(["2024-25", "2025-26"]));
  });
  it("keeps market-foresight clocks separate from unavailable calendar windows", () => {
    const foresight = data.datasets.find(dataset => dataset.id === "market-foresight")!;
    const mlbRows = foresight.rows.filter(row => row.definition?.sport === "MLB");
    const soccerRows = foresight.rows.filter(row => row.definition?.sport === "INTERNATIONAL SOCCER");
    expect(mlbRows).toHaveLength(10);
    expect(soccerRows).toHaveLength(19);
    expect(new Set(mlbRows.map(row => row.definition?.clockField))).toEqual(new Set(["inning"]));
    expect(new Set(soccerRows.map(row => row.definition?.clockField))).toEqual(new Set(["minute (5-minute bucket)"]));
    expect(foresight.rows.every(row => row.definition?.observationWindow === undefined)).toBe(true);
    expect(foresight.scope).toContain("observation window unavailable");
  });
  it("keeps both pitch denominators and selected-subset disclosure", () => {
    const ff = data.datasets.find(d => d.id === "pitch-profiles")!.rows.find(r => r.label === "FF (four-seam fastball)")!;
    expect(ff.values.mix_n).toBe(220235);
    expect(ff.values.velocity_n).toBe(220233);
    expect(ff.values.p50).toBe(94.5);
    expect(data.datasets.find(d => d.id === "nba-consistency")?.caveat).toContain("not the complete player population");
  });
  it("has unique rows and no nonfinite numbers in any view", () => {
    expect(new Set(data.datasets.map(d => d.id)).size).toBe(data.datasets.length);
    for (const d of data.datasets) {
      expect(new Set(d.rows.map(r => r.id)).size).toBe(d.rows.length);
      expect(d.rows.every(r => Object.values(r.values).every(v => v === null || Number.isFinite(v)))).toBe(true);
    }
    expect(data.novel).toHaveLength(9);
  });
  it("ranks numeric rows without coercing null and preserves true zero", () => {
    const rows = [{ id: "a", label: "Missing", group: "x", values: { n: null } }, { id: "b", label: "Zero", group: "x", values: { n: 0 } }, { id: "c", label: "Negative", group: "x", values: { n: -1 } }];
    expect(rankedRows(rows, "n", true).map(r => r.id)).toEqual(["c", "b"]);
    expect(displayMeasurement(null, { key: "n", label: "Count", unit: "number" })).toBe("Unavailable");
  });
});
