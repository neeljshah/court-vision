import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { basketballResearch } from "./researchBasketball";
import { buildNbaScheduleRows } from "./nbaSchedule";
import * as labHelpers from "./labHelpers";

const source = (id: string) => JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", `${id}.json`), "utf8"));

describe("basketballResearch", () => {
  const datasets = basketballResearch();

  it("returns seven complete, source-backed analyses", () => {
    expect(datasets).toHaveLength(7);
    expect(new Set(datasets.map(d => d.id)).size).toBe(7);
    for (const dataset of datasets) {
      expect(dataset.sport).toBe("nba");
      expect(dataset.rows.length).toBeGreaterThan(0);
      expect(dataset.formula).toBeTruthy();
      expect(dataset.interpretation).toBeTruthy();
      if (dataset.id === "nba-variability-imbalance") {
        expect(dataset.references.map(r => r.url)).toEqual([
          "https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/coefvari.htm",
          "https://github.com/neeljshah/court-vision/blob/master/scripts/platformkit/analytics_showcase/nba_consistency_profiles.py",
        ]);
      } else expect(dataset.references.every(r => r.url.startsWith("https://www.nba.com/"))).toBe(true);
      expect(() => source(dataset.source)).not.toThrow();
      for (const item of dataset.rows) for (const value of Object.values(item.values)) expect(value === null || Number.isFinite(value)).toBe(true);
    }
  });

  it("computes variability range directly from the three published CV operands", () => {
    const raw = source("nba_consistency_profiles").most_consistent_top15[0];
    const item = datasets.find(d => d.id === "nba-variability-imbalance")!.rows[0];
    const cvs = [raw.pts_cv_shrunk, raw.reb_cv_shrunk, raw.ast_cv_shrunk];
    expect(item.values.cv_range).toBeCloseTo(Math.max(...cvs) - Math.min(...cvs), 12);
    expect(item.values.games).toBe(raw.games);
  });

  it("finds lineup sign reversals and retains separately rounded source residuals", () => {
    const dataset = datasets.find(d => d.id === "nba-lineup-expectation-reversals")!;
    const reversal = dataset.rows.find(r => r.values.reversal === 1)!;
    expect(reversal).toBeDefined();
    expect(Math.sign(reversal.values.observed!)).not.toBe(Math.sign(reversal.values.expected!));
    const raw = source("lineup_synergy");
    const selected = [...raw.top, ...raw.bottom];
    expect(dataset.rows.map(item => item.values.residual)).toEqual(selected.map(item => item.synergy_residual));
    expect(dataset.rows[1].values).toMatchObject({ observed: 27.3, expected: 6.62, residual: 20.67 });
    expect(dataset.formula).toContain("rounded separately");
  });

  it("keeps all five source names including suffixes and preserves saved row IDs", () => {
    const dataset = datasets.find(d => d.id === "nba-lineup-expectation-reversals")!;
    const raw = source("lineup_synergy");
    for (const [index, item] of [...raw.top, ...raw.bottom].entries()) {
      expect(dataset.rows[index].id).toBe(`lineup-${index}`);
      expect(dataset.rows[index].label).toBe(item.members.join(" / "));
    }
    expect(dataset.rows[1].label).toContain("Michael Porter Jr.");
    expect(dataset.rows[3].label).toContain("Dereck Lively II");
  });

  it("does not synthesize an unpublished lineup residual from rounded operands", () => {
    const raw = source("lineup_synergy");
    const originalSnapshot = labHelpers.snapshot;
    const published = [null, undefined, NaN, Infinity, "3", 0, -1];
    const fixture = { ...raw, top: published.map(synergy_residual => ({ ...raw.top[0], synergy_residual })), bottom: [] };
    const spy = vi.spyOn(labHelpers, "snapshot").mockImplementation(<T>(id: string): T =>
      id === "lineup_synergy" ? fixture as T : originalSnapshot<T>(id));
    try {
      const dataset = basketballResearch().find(d => d.id === "nba-lineup-expectation-reversals")!;
      expect(dataset.rows.map(item => item.values.residual)).toEqual([null, null, null, null, null, 0, -1]);
      expect(dataset.rows.every(item => item.values.observed === 29.87 && item.values.expected === 5.55)).toBe(true);
    } finally { spy.mockRestore(); }
  });

  it("keeps both rim components visible and averages their reductions", () => {
    const dataset = datasets.find(d => d.id === "nba-rim-two-axis-pressure")!;
    const item = dataset.rows[0];
    expect(item.values.frequency_reduction).toBeCloseTo(item.values.share_off! - item.values.share_on!, 12);
    expect(item.values.two_axis_pressure).toBeCloseTo((item.values.frequency_reduction! + item.values.efg_reduction!) / 2, 12);
    const mixed = dataset.rows.find(r => r.values.frequency_reduction! > 0 && r.values.efg_reduction! < 0)!;
    expect(mixed).toBeDefined();
    expect(dataset.fields.find(field => field.key === "two_axis_pressure")?.label).toContain("Equal-weight");
    expect(dataset.interpretation).toContain("either component can offset the other");
    expect(dataset.caveat).toContain("presentation choice");
  });

  it("scales Q4 shifts and endpoint form movement from published endpoints", () => {
    const q4 = datasets.find(d => d.id === "nba-q4-role-redistribution")!.rows[0];
    expect(q4.values.shift).toBeCloseTo(q4.values.q4_rate! - q4.values.early_rate!, 12);
    expect(q4.values.relative_shift).toBeCloseTo(q4.values.shift! / Math.abs(q4.values.early_rate!), 12);
    const form = datasets.find(d => d.id === "nba-form-endpoint-elasticity")!.rows[0];
    expect(form.values.delta).toBeCloseTo(form.values.last! - form.values.first!, 12);
    expect(form.values.last_percentile).toBeGreaterThanOrEqual(0);
    expect(form.values.last_percentile).toBeLessThanOrEqual(1);
  });

  it("keeps schedule count fields and source precision on every team-season", () => {
    const dataset = datasets.find(d => d.id === "nba-schedule-compression-profile")!;
    const raw = source("schedule_density").per_team_season_frequencies;
    expect(dataset.rows).toHaveLength(90);
    expect(dataset.fields.slice(-3).map(field => field.key)).toEqual(["b2b_games", "games_3in4", "games_4in6"]);
    dataset.rows.forEach((item, index) => {
      const original = raw[index];
      expect([item.id, item.label, item.group]).toEqual([`schedule-${index}`, original.team, original.season]);
      expect(item.values).toMatchObject({
        games: original.games, b2b_games: original.b2b_games, b2b: original.b2b_freq,
        games_3in4: original.games_3in4, three_in_four: original.freq_3in4,
        games_4in6: original.games_4in6, four_in_six: original.freq_4in6,
      });
      expect(item.sourcePaths).toContain(`per_team_season_frequencies[${index}].b2b_games`);
    });
  });

  it("keeps zero, missing fields and independently rounded frequencies distinct", () => {
    const base = { team: "SAS", season: "2024-25", games: 80, b2b_games: 0, b2b_freq: 0,
      games_3in4: 25, freq_3in4: 0.312, games_4in6: 30, freq_4in6: 0.375 };
    const values = (patch: object) => buildNbaScheduleRows([{ ...base, ...patch }])[0].values;
    expect(values({})).toMatchObject({ b2b: 0, b2b_games: 0, three_in_four: 0.312 });
    expect(values({ b2b_freq: null })).toMatchObject({ b2b: null, b2b_games: 0, compression: null });
    expect(values({ games_3in4: undefined })).toMatchObject({ games_3in4: null, three_in_four: 0.312 });
    expect(values({ games_4in6: 81, freq_4in6: Infinity })).toMatchObject({ games_4in6: null, four_in_six: null });
    expect(values({ b2b_freq: 0.02 })).toMatchObject({ b2b: null, b2b_games: null, compression: null });
    expect(buildNbaScheduleRows([base, { ...base, games: 82 }])).toEqual([]);
    for (const games of [null, NaN, 19, 80.5]) expect(buildNbaScheduleRows([{ ...base, games }])).toEqual([]);
  });

  it("does not add overlapping schedule frequencies", () => {
    const dataset = datasets.find(d => d.id === "nba-schedule-compression-profile")!;
    const item = dataset.rows[0];
    const expected = (item.values.b2b! + item.values.three_in_four! + item.values.four_in_six!) / 3;
    expect(item.values.compression).toBeCloseTo(expected, 12);
    expect(item.values.compression).toBeGreaterThanOrEqual(0);
    expect(item.values.compression).toBeLessThanOrEqual(1);
    expect(dataset.fields.find(field => field.key === "compression")?.label).toContain("Equal-weight");
    expect(dataset.caveat).toContain("not a share of distinct games");
    expect(dataset.caveat).toContain("presentation choice");
  });

  it("attaches full-source form support without adding cohort stages to the rankable rows", () => {
    const form = datasets.find(d => d.id === "nba-form-endpoint-elasticity")!;
    expect(form.formCoverage).toMatchObject({ sourcePlayers: 807, retainedPlayers: 619, eligibleMovers: 562, publishedMoverRows: 30 });
    expect(form.rows).toHaveLength(30);
    expect(datasets.filter(d => d.formCoverage)).toHaveLength(1);
  });

  it("makes endpoint time and source precision available without changing the selected population", () => {
    const form = datasets.find(d => d.id === "nba-form-endpoint-elasticity")!;
    expect(form.fields).toHaveLength(9);
    expect(form.fields[0].key).toBe("relative_change");
    const victor = form.rows.find(r => r.label === "Victor Wembanyama")!;
    expect(victor.values.endpoint_days).toBe(880);
    expect(victor.bindingValues?.first_window_end).toBe("2023-11-12");
    expect(victor.sourcePaths).toContain("top_movers_risers[0].first_date");
    expect(form.formula).toContain("rounded separately");
    expect(form.caveat).toContain("Endpoint windows can overlap");
  });

  it("deduplicates matchup directions and centers contrasts by meeting weight", () => {
    const raw = source("nba_matchup_grid");
    const dataset = datasets.find(d => d.id === "nba-matchup-profile-contrast")!;
    expect(dataset.rows).toHaveLength(raw.pairings.length / 2);
    const weighted = dataset.rows.reduce((sum, r) => sum + r.values.total_vs_pool! * r.values.meetings!, 0);
    expect(weighted).toBeCloseTo(0, 8);
    expect(dataset.rows.every(r => r.values.absolute_margin! >= 0 && r.values.meetings! >= raw.mask.min_meetings)).toBe(true);
    const celticsLakers = dataset.rows.find(r => r.label === "BOS vs LAL")!;
    expect(celticsLakers.note).toContain("Boston Celtics");
    expect(celticsLakers.note).toContain("Los Angeles Lakers");
    expect(dataset.scope).toContain("atlas_nba_teams_manifest");
  });
});
