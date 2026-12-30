import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { summarizeLibrarySource } from "./librarySourceSummaries";

describe("summarizeLibrarySource", () => {
  it("distinguishes player-team records from distinct players in the active/missed sample", () => {
    const players = [{ player_id: 1, team_id: 3, team: "ATL" }, { player_id: 1, team_id: 4, team: "GSW" }];
    const summary = summarizeLibrarySource("ctx_lineup_proxy", { n_qualified: 2, players });
    expect(summary.measurements).toEqual([{ label: "Player-team records", value: "2" }, { label: "Players", value: "1" }]);
    expect(summary.previewRows[0]).toContainEqual({ label: "Team", value: "ATL" });
    for (const incomplete of [[{}], [players[0], { team_id: 4 }]]) {
      const fallback = summarizeLibrarySource("ctx_lineup_proxy", { n_qualified: 2, players: incomplete });
      expect(fallback.scope).not.toContain("player-team records");
      expect(fallback.measurements.map(item => item.label)).not.toContain("Player-team records");
    }
  });
  it("adapts the Statcast artifact with named pitch units", () => {
    const summary = summarizeLibrarySource("statcast_showcase", { n_pitches: 693037, pitch_type_distribution: [{ pitch_type: "FF", pitches: 12 }], velo_percentiles_by_pitch_type: [] });
    expect(summary.scope).toBe("693,037 pitches, 1 pitch types");
    expect(summary.measurements).toContainEqual({ label: "Pitches", value: "693,037" });
  });
  it("adapts player splits from its coverage object", () => {
    const summary = summarizeLibrarySource("ctx_player_splits", { coverage: { players_analysed: 50, seasons: 3 }, players: [{ player_name: "A Player", total_games: 20 }] });
    expect(summary.scope).toBe("50 players, 3 seasons");
    expect(summary.previewRows[0][0]).toEqual({ label: "Player Name", value: "A Player" });
  });
  it("adapts a lineup artifact with its qualification count", () => {
    const summary = summarizeLibrarySource("lineup_synergy", { n_qualified: 102, season: "2024-25", top: [{ team: "MEM", synergy_residual: 3.2 }] });
    expect(summary.scope).toBe("102 qualified five-man lineups, 2024-25");
  });
  it("names generic numeric and array facts from their JSON keys", () => {
    const summary = summarizeLibrarySource("other", { n_games: 42, observations: [{ team: "A", count: 4 }] });
    expect(summary.measurements).toContainEqual({ label: "Games", value: "42" });
    expect(summary.measurements).toContainEqual({ label: "Observations", value: "1 entries" });
  });
  it("states each published source's own population and never its withheld effect", () => {
    const published = (id: string) => summarizeLibrarySource(id, JSON.parse(readFileSync(join(process.cwd(), "public", "data", "showcase", `${id}.json`), "utf8")));
    const fatigue = published("novel_schedule_fatigue_tax");
    expect(fatigue.scope).toBe("90 team-seasons. Offensive rating effect withheld because the source measured scoring margin.");
    expect(JSON.stringify(fatigue)).not.toMatch(/per100|ortg/i);
    for (const id of ["calibration_stability", "murphy_decomposition"]) {
      expect(published(id).scope).toBe("MLB 27,351 observations. International soccer 4,265 observations. 10 bins per series.");
    }
    const onOff = published("on_off_showcase");
    expect(onOff.scope).toBe("2024-25 had 353 ranked of 653 considered. 2025-26 had 350 ranked of 686 considered. Each season lists the top 15 and bottom 15.");
    expect(onOff.previewRows[0][0]).toEqual({ label: "Season", value: "2024-25" });
    const comeback = published("comeback_atlas");
    expect(comeback.scope).toBe("84 published states, 77 with at least 30 games");
    expect(comeback.previewRows[0].map(item => item.label)).toEqual(["Bucket", "Games", "Ticks"]);
    expect(published("residual_autocorrelation").measurements).toContainEqual({ label: "Minimum residual variance", value: "1e-9" });
  });
  it("finds named nested row populations", () => {
    const summary = summarizeLibrarySource("other", { sports: { mlb: Array.from({ length: 8 }, (_, index) => ({ bucket: String(index) })), soccer: Array.from({ length: 8 }, (_, index) => ({ bucket: String(index) })) } });
    expect(summary).toMatchObject({ availability: "published", scope: "MLB 8 buckets, Soccer 8 buckets" });
  });
  it("publishes scalar-only summaries and marks a populated artifact partial when a section is empty", () => {
    expect(summarizeLibrarySource("other", { summary: { n_games: 42, model_ece: 0.03 } }).availability).toBe("published");
    expect(summarizeLibrarySource("other", { sports: { mlb: [{ bucket: "all" }], soccer: [] } }).availability).toBe("partial");
    expect(summarizeLibrarySource("other", { sports: { mlb: { status: "ok", n: 8 }, soccer: { status: "not_buildable" } } }).availability).toBe("partial");
    expect(summarizeLibrarySource("other", { summary: { n_games: 8 }, omitted_section: { not_buildable: true } }).availability).toBe("partial");
  });
  it("marks non-buildable, explicit unavailable, or empty artifacts unavailable", () => {
    expect(summarizeLibrarySource("other", { not_buildable: true, rows: [] }).availability).toBe("unavailable");
    expect(summarizeLibrarySource("other", { status: "unavailable", rows: [{ value: 1 }] }).availability).toBe("unavailable");
    expect(summarizeLibrarySource("other", { rows: [], summary: {} }).availability).toBe("unavailable");
  });
});
