import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import * as helpers from "./labHelpers";
import { researchComparisonPolicy } from "./researchComparisonPolicy";
import { resolveResearchOperands } from "./researchOperandBindings";
import { getBasketballDepthResearch } from "./researchBasketballDepth";

const source = (id: string) => JSON.parse(readFileSync(join(process.cwd(), "public/data/showcase", `${id}.json`), "utf8"));
const data = getBasketballDepthResearch();
const get = (id: string) => data.find(item => item.id === id)!;

describe("basketball depth research", () => {
  it("publishes five distinct analyses with source-backed row counts", () => {
    expect(data.map(item => item.id)).toEqual([
      "nba-venue-shooting-gap", "nba-venue-box-profile", "nba-player-venue-dispersion",
      "nba-pra-role-composition", "nba-context-ts-dominant-gap",
    ]);
    expect(data.map(item => item.rows.length)).toEqual([9, 60, 3, 30, 50]);
    expect(data.every(item => item.asOf === undefined)).toBe(true);
    expect(data.every(item => item.references.every(ref => ref.url.startsWith("https://www.nba.com/")))).toBe(true);
    expect(get("nba-venue-shooting-gap").rows.map(row => row.label).slice(0, 3)).toEqual(["Field goal", "Three-point", "Free throw"]);
    expect(get("nba-venue-shooting-gap").rows.every(row => !row.label.includes("_pct"))).toBe(true);
    expect(get("nba-venue-box-profile").rows.slice(0, 15).map(row => row.label)).toEqual([
      "Points", "Rebounds", "Offensive rebounds", "Defensive rebounds", "Assists", "Steals", "Blocks", "Turnovers",
      "Personal fouls", "Field-goal attempts", "Three-point attempts", "Free-throw attempts", "Field goals made",
      "Three-pointers made", "Free throws made",
    ]);
  });

  it("keeps pooled and seasonal values, paths and support separate, including independent rounding", () => {
    const raw = source("home_away_anatomy");
    const analysis = get("nba-venue-box-profile");
    const policy = researchComparisonPolicy(analysis.rows, analysis);
    expect(policy.populations.map(p => [p.key, p.rowCount])).toEqual(
      ["pooled", ...Object.keys(raw.by_season)].map(window => [`partition=${window}`, 15]));
    for (const p of policy.populations) {
      const window = p.key.split("=")[1];
      const season = raw.by_season[window];
      const rows = analysis.rows.filter(row => p.rowIds.includes(row.id));
      expect(researchComparisonPolicy(rows, analysis).compatible).toBe(true);
      for (const row of rows) {
        const key = row.id.slice(window.length + 1);
        expect(key).not.toBe("min");
        const stat = (season ?? raw.pooled).league_deltas[key];
        const values = [stat.rel_delta_pct, stat.delta, stat.home_mean, stat.away_mean,
          season ? season.coverage.n_home : raw.input_coverage.n_home_rows,
          season ? season.coverage.n_away : raw.input_coverage.n_away_rows];
        expect(row.sourcePaths?.map(path => path.split(".").reduce((o, k) => o[k], raw))).toEqual(values);
        expect(analysis.fields.map(f => row.values[f.key])).toEqual([values[0] / 100, ...values.slice(1)]);
      }
    }
    const mixed = { ...analysis.rows[0], sourcePaths: ["pooled.league_deltas.pts.delta", "by_season.2023-24.coverage.n_home"] };
    expect(researchComparisonPolicy([mixed], analysis).compatibility).toBe("unknown");
  });

  it("keeps missing gaps and suppressed seasons null while retaining appearance counts", () => {
    const raw = source("home_away_anatomy");
    raw.pooled.league_deltas.pts.rel_delta_pct = null;
    const a = raw.by_season["2023-24"], b = raw.by_season["2024-25"];
    a.coverage.n_home = 499;
    b.coverage.meets_league_floor = false;
    b.league_deltas = b.league_shooting_pct = null;
    b.player_distribution = { n_players: 0, p10_delta: null, p90_delta: null, mean_delta: null, std_delta: null,
      median_delta: null, share_positive: null };
    raw.by_season["2025-26"].league_shooting_pct.ft_pct = { home_pct: null, away_pct: 0, delta_pp: null };
    const original = helpers.snapshot;
    const mock = vi.spyOn(helpers, "snapshot").mockImplementation(id => id === "home_away_anatomy" ? raw : original(id));
    try {
      const [shooting, box, dispersion] = getBasketballDepthResearch();
      expect(shooting.rows.find(r => r.id === "2025-26-ft_pct")?.values).toMatchObject({ home_pct: null, away_pct: 0, gap: null });
      expect(dispersion.rows.find(r => r.label === "2024-25")?.values.middle_80_span).toBeNull();
      const rows = box.rows;
      expect(rows[0].values.relative_gap).toBeNull();
      expect(rows[0].values.raw_gap).toBe(raw.pooled.league_deltas.pts.delta);
      for (const [index, s] of [[15, a], [30, b]] as const) {
        expect(rows[index].values).toEqual({ relative_gap: null, raw_gap: null, home_mean: null, away_mean: null,
          home_rows: s.coverage.n_home, away_rows: s.coverage.n_away });
        expect(rows[index].sourcePaths).toHaveLength(2);
      }
    } finally { mock.mockRestore(); }
  });

  it("converts source percentage points to field fractions without changing operands", () => {
    const raw = source("home_away_anatomy").by_season["2023-24"].league_shooting_pct.fg_pct;
    const derived = get("nba-venue-shooting-gap").rows.find(row => row.id === "2023-24-fg_pct")!;
    expect(derived.values.home_pct).toBe(raw.home_pct / 100);
    expect(derived.values.away_pct).toBe(raw.away_pct / 100);
    expect(derived.values.gap).toBeCloseTo(derived.values.home_pct! - derived.values.away_pct!, 10);
    expect(derived.values.home_rows).toBe(source("home_away_anatomy").by_season["2023-24"].coverage.n_home);
  });

  it("recomputes dispersion and PRA shares independently", () => {
    const rawVenue = source("home_away_anatomy").by_season["2024-25"].player_distribution;
    const dispersion = get("nba-player-venue-dispersion").rows.find(row => row.label === "2024-25")!;
    expect(dispersion.values.middle_80_span).toBeCloseTo(rawVenue.p90_delta - rawVenue.p10_delta, 12);
    expect(dispersion.values.players).toBe(rawVenue.n_players);

    const rawPlayer = source("box_value_index").top_30[0];
    const analysis = get("nba-pra-role-composition");
    expect(analysis.scope).toContain("30 of 501 entries with at least 750 pooled minutes");
    expect(analysis.caveat).toContain("player ID and name");
    const role = analysis.rows[0];
    const pra = rawPlayer.pts_per36 + rawPlayer.reb_per36 + rawPlayer.ast_per36;
    expect(role.values.pra_per36).toBeCloseTo(pra, 12);
    expect(role.values.scoring_share! + role.values.rebound_share! + role.values.assist_share!).toBeCloseTo(1, 12);
  });

  it("keeps the original PRA entries, game records, names and exact input paths in source order", () => {
    const box = source("box_value_index");
    const analysis = get("nba-pra-role-composition");
    analysis.rows.forEach((row, i) => {
      const entry = box.top_30[i];
      expect(row).toMatchObject({ id: `role-${i}`, label: entry.player_name, bindingValues: { source_rank: entry.rank },
        values: { games: entry.games, minutes: entry.total_min } });
      const rates = [entry.pts_per36, entry.reb_per36, entry.ast_per36];
      const total = rates.reduce((a, b) => a + b, 0);
      expect(row.values.pra_per36).toBe(total);
      expect(["scoring_share", "rebound_share", "assist_share"].map(k => row.values[k])).toEqual(rates.map(v => v / total));
      const operands = resolveResearchOperands(analysis, row);
      expect(operands.map(v => v.value)).toEqual([...rates, entry.rank]);
      expect(operands.map(v => v.rowSourcePath)).toEqual(["pts_per36", "reb_per36", "ast_per36", "rank"].map(k => `top_30[${i}].${k}`));
      expect(row.sourcePaths).toContain(`top_30[${i}].games`);
      expect(row.sourcePaths).toContain(`top_30[${i}].total_min`);
    });
    expect(analysis.rows.filter(r => r.note?.includes("removing accents")).map(r => r.bindingValues?.source_rank))
      .toEqual([1, 2, 5, 10, 11, 20]);
    expect(analysis.rows[27].values.pra_per36).toBe(analysis.rows[28].values.pra_per36);
    expect(analysis.rows[27].values.scoring_share).not.toBe(analysis.rows[28].values.scoring_share);
  });

  it("distinguishes a missing component, zero total and a real zero share", () => {
    const box = source("box_value_index");
    box.top_30[0].pts_per36 = null;
    Object.assign(box.top_30[1], { pts_per36: 0, reb_per36: 0, ast_per36: 0 });
    box.top_30[2].ast_per36 = 0;
    const original = helpers.snapshot;
    const mock = vi.spyOn(helpers, "snapshot").mockImplementation(id => id === "box_value_index" ? box : original(id));
    try {
      const [missing, empty, zero] = getBasketballDepthResearch()[3].rows;
      expect(missing.values.pra_per36).toBeNull();
      expect(empty.values.pra_per36).toBe(0);
      for (const row of [missing, empty]) expect(row.values).toMatchObject({ scoring_share: null, rebound_share: null, assist_share: null });
      expect(zero.values.assist_share).toBe(0);
    } finally { mock.mockRestore(); }
  });

  it("retains context direction, cell support, and finite-or-missing contracts", () => {
    const raw = source("ctx_player_splits").players[0];
    const derived = get("nba-context-ts-dominant-gap").rows[0];
    const gaps = [raw.splits.opp_def_tier.delta_ts_pct, raw.splits.home_away.delta_ts_pct, raw.splits.rest.delta_ts_pct];
    expect(derived.values.defense_gap).toBe(gaps[0]);
    expect(derived.values.largest_abs_gap).toBe(Math.max(...gaps.map(Math.abs)));
    expect(derived.values.rest_min_n).toBe(Math.min(raw.splits.rest.b2b.n, raw.splits.rest.rest2plus.n));
    for (const item of data) {
      expect(item.rows.every(row => Object.values(row.values).every(value => value === null || Number.isFinite(value)))).toBe(true);
      expect(item.rows.every(row => row.note && row.note.length > 20)).toBe(true);
    }
    expect(data.some(item => item.source === "clutch_context")).toBe(false);
  });
});
