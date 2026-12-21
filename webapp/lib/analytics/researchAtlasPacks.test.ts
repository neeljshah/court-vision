import { describe, expect, it } from "vitest";
import { buildAtlasResearch, getAtlasPackResearch, type AtlasManifest, type AtlasPack } from "./researchAtlasPacks";
import { entrySlugs } from "./comparisonData";
import playerManifest from "../../public/data/showcase/atlas_nba_manifest.json";
import soccerAtlas from "../../public/data/showcase/atlas_soccer_manifest.json";
import mlbPitchAtlas from "../../public/data/showcase/atlas_mlb_pitch_manifest.json";
import { researchComparisonPolicy } from "./researchComparisonPolicy";

const pack: AtlasPack = {
  key: "nba_players", source: "atlas_nba_manifest", id: "nba-player-atlas-measurements",
  title: "NBA player atlas measurements", sport: "nba", noun: "NBA players",
};

describe("atlas pack research", () => {
  it("keeps zone share distinct from the all-pitch sample and preserves its source", () => {
    const analysis = getAtlasPackResearch().find(item => item.id === "mlb-batter-atlas-measurements")!;
    const row = analysis.rows.find(item => item.href?.endsWith("/mart_n_maldonado"))!;
    expect(row.values.pitches_faced).toBe(543);
    expect(row.values.pct_pitches_in_rulebook_zone).toBeCloseTo(0.542);
    expect(row.values.top_pitch_type_seen_pct).toBeCloseTo(0.337);
    expect(row.sourcePaths).toContain("entries[0].key_numbers.pct_pitches_in_rulebook_zone");
    expect(analysis.description).toContain("codes 1-9 and 11-14");
    expect(analysis.description).toContain("all pitches faced");
    expect(analysis.references.some(ref => ref.url.includes("mlb_batter_atlas.py"))).toBe(true);
  });

  it("keeps the original NBA 3P zeros in row notes and excludes them from measured summaries", () => {
    const analysis = getAtlasPackResearch().find(item => item.id === pack.id)!;
    const field = "career_fg3_pct";
    expect(analysis.rows.filter(row => row.values[field] !== null)).toHaveLength(462);
    expect(analysis.caveat).toContain("no attempts");
    expect(analysis.asOf).toBe("2026-04-12");
    analysis.rows.forEach((row, index) => {
      const source = playerManifest.entries[index];
      const value = source.key_numbers[field];
      expect(row.values[field]).toBe(value === 0 ? null : value / 100);
      expect(row.note).toContain(source.floors);
      expect(row.note?.includes("0.0%")).toBe(value === 0);
      expect(row.sourcePaths).toContain(`entries[${index}].key_numbers.${field}`);
    });
  });

  it("distinguishes an absent 3P value from an atlas zero and preserves unrelated zeros", () => {
    const entry = { entity: "Alpha", card_path: "alpha.png", key_numbers: { career_fg3_pct: null, career_reb_per36: 0 } };
    const [row] = buildAtlasResearch(pack, { entries: [entry, { ...entry, entity: "Beta", key_numbers: { career_fg3_pct: 20 } }] }).rows;
    expect(row.values).toMatchObject({ career_fg3_pct: null, career_reb_per36: 0 });
    expect(row.note).toBeUndefined();
    const other = buildAtlasResearch({ ...pack, key: "other" }, { entries: [{ ...entry, key_numbers: { career_fg3_pct: 0 } }] });
    expect(other.rows[0].values.career_fg3_pct).toBe(0);
  });

  it("builds one descriptive row per published fixture entry", () => {
    const analysis = buildAtlasResearch(pack, { entries: [{ entity: "First Player", card_path: "cards/first.png", key_numbers: { career_games: 40, career_fg_pct: 42.5 }, floors: "minutes>=800", as_of: "2026-01-02" }] });
    expect(analysis.rows).toHaveLength(1);
    expect(analysis.rows[0]).toMatchObject({ label: "First Player", href: "/analytics/players/nba_players/first", values: { career_games: 40, career_fg_pct: 0.425 } });
    expect(analysis.rows[0].sourcePaths).toEqual(["entries[0].key_numbers.career_fg_pct", "entries[0].key_numbers.career_games"]);
    expect(analysis.asOf).toBe("2026-01-02");
  });

  it("uses the entity-page collision fallback for published card slugs", () => {
    const analysis = buildAtlasResearch(pack, { entries: [
      { entity: "First Player", card_path: "cards/shared.png", key_numbers: { career_games: 1 } },
      { entity: "Second Player!", card_path: "cards/shared.png", key_numbers: { career_games: 2 } },
    ] });
    expect(analysis.rows.map((row) => row.href)).toEqual([
      "/analytics/players/nba_players/shared", "/analytics/players/nba_players/second_player",
    ]);
  });

  it("preserves a published null for a scalar field", () => {
    const analysis = buildAtlasResearch(pack, { entries: [
      { entity: "Reported", card_path: "reported.png", key_numbers: { career_games: 10 } },
      { entity: "Unavailable", card_path: "unavailable.png", key_numbers: { career_games: null } },
    ] });
    expect(analysis.rows.map((row) => row.values.career_games)).toEqual([10, null]);
  });

  it("keeps soccer source order, nulls, and row references without inventing comparability", () => {
    const analysis = buildAtlasResearch({ ...pack, key: "soccer", sport: "soccer", source: "atlas_soccer_manifest" }, { entries: [
      { entity: "Zulu", card_path: "zulu.png", key_numbers: { gf_l10: 0.1, clean_sheet_rate_away: 0.7 }, floors: "n_prior>=10" },
      { entity: "Alpha", card_path: "alpha.png", key_numbers: { gf_l10: 2.9, clean_sheet_rate_away: null }, floors: "n_prior_home>=10" },
    ] });
    expect(analysis.rows.map(row => row.label)).toEqual(["Zulu", "Alpha"]);
    expect(analysis.rows.map(row => row.values)).toEqual([
      { clean_sheet_rate_away: 0.7, gf_l10: 0.1 }, { clean_sheet_rate_away: null, gf_l10: 2.9 },
    ]);
    expect(analysis.rows[1].sourcePaths).toEqual(["entries[1].key_numbers.clean_sheet_rate_away", "entries[1].key_numbers.gf_l10"]);
    expect(analysis.populationDefinition?.status).toBe("unpublished");
    expect(researchComparisonPolicy(analysis.rows, analysis).compatibility).toBe("unknown");
    expect(analysis.caveat).toContain("comparable population cannot be verified");
    expect(analysis.caveat).toContain("n_prior>=10");
    expect(analysis.caveat).toContain("n_prior_home>=10");
  });

  it("restricts only the unpartitioned soccer source while preserving its complete public atlas", () => {
    const analyses = getAtlasPackResearch();
    const soccer = analyses.find(analysis => analysis.id === "soccer-team-atlas-measurements")!;
    expect(analyses.filter(analysis => analysis.populationDefinition).map(analysis => analysis.id)).toEqual([soccer.id]);
    expect(soccer.rows.map(row => row.label)).toEqual(soccerAtlas.entries.map(entry => entry.entity));
    expect(soccer.fields).toHaveLength(11);
    for (const field of soccer.fields) {
      if (field.key.endsWith("_season")) continue;
      if (["ga_l10", "gd_l10", "gf_l10"].includes(field.key)) {
        expect(field.label).toMatch(/per game, prior 10$/);
        continue;
      }
      const venue = field.key.includes("_home") ? "at home" : field.key.includes("_away") ? "away" : "overall";
      expect(field.label).toContain(`prior 10 ${venue}`);
    }
    for (const [index, row] of soccer.rows.entries()) {
      expect(row.values).toEqual(soccerAtlas.entries[index].key_numbers);
      expect(row.sourcePaths).toEqual(soccer.fields.map(field => `entries[${index}].key_numbers.${field.key}`));
      expect(row.note).toBe(soccerAtlas.entries[index].floors);
    }
    expect(soccer.asOf).toBe("2026-07-18");
  });

  it("keeps nested measurements on the entity card rather than flattening them", () => {
    const analysis = buildAtlasResearch(pack, { entries: [{
      entity: "Pitch Type", card_path: "pitch.png", key_numbers: { n_pitches: 100, count_state_pct: { "0-0": 20 } },
    }] });
    expect(analysis.fields.map((item) => item.key)).toEqual(["n_pitches"]);
    expect(analysis.rows[0].values).toEqual({ n_pitches: 100 });
  });

  it("excludes identifiers and preserves explicit percentage definitions", () => {
    const analysis = buildAtlasResearch({ ...pack, key: "tennis" }, { entries: [{
      entity: "Player", card_path: "player.png", key_numbers: { player_id: 7, hard_wr_career: 0.612, clay_minus_hard_career: 0.06 },
    }] });
    expect(analysis.fields).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "hard_wr_career", label: "Hard-court win rate, career", unit: "percent" }),
      expect.objectContaining({ key: "clay_minus_hard_career", unit: "pp" }),
    ]));
    expect(analysis.fields.map((item) => item.key)).not.toContain("player_id");
    expect(analysis.rows[0].values).toMatchObject({ hard_wr_career: 0.612, clay_minus_hard_career: 0.06 });
  });

  it("keeps unknown values as numbers rather than inferring a percentage", () => {
    const analysis = buildAtlasResearch(pack, { entries: [{ entity: "Player", card_path: "player.png", key_numbers: { new_rate: 0.612 } }] });
    expect(analysis.fields[0]).toMatchObject({ key: "new_rate", label: "New Rate", unit: "number" });
    expect(analysis.rows[0].values.new_rate).toBe(0.612);
  });

  it("registers three non-overlapping MLB pitch atlas cohorts", () => {
    const analyses = getAtlasPackResearch().filter((analysis) => analysis.source === "atlas_mlb_pitch_manifest");
    expect(analyses.map((analysis) => [analysis.id, analysis.rows.length, analysis.fields[0].key])).toEqual([
      ["mlb-pitch-type-atlas-measurements", 19, "velo_p50"],
      ["mlb-team-pitch-atlas-measurements", 30, "n_pitches"],
      ["mlb-count-state-atlas-measurements", 12, "balls"],
    ]);
    expect(analyses[0].rows.every((row) => row.label.startsWith("pitch type "))).toBe(true);
    expect(analyses[1].rows.every((row) => row.label.startsWith("team "))).toBe(true);
    expect(analyses[2].rows.every((row) => row.label.startsWith("count:"))).toBe(true);
    expect(new Set(analyses.flatMap((analysis) => analysis.rows.map((row) => row.id))).size).toBe(61);
  });

  it("keeps full-manifest entity routes and source measurements in all MLB pitch cohorts", () => {
    const analyses = getAtlasPackResearch().filter((analysis) => analysis.source === "atlas_mlb_pitch_manifest");
    const fullRoutes = entrySlugs(mlbPitchAtlas.entries);
    expect(analyses.flatMap((analysis) => analysis.rows)).toHaveLength(mlbPitchAtlas.entries.length);

    for (const analysis of analyses) {
      expect(analysis.asOf).toBe("2025-09-28");
      for (const row of analysis.rows) {
        const sourceIndex = Number(row.sourcePaths?.[0]?.match(/^entries\[(\d+)\]/)?.[1]);
        const source = mlbPitchAtlas.entries[sourceIndex];
        expect(row.href).toBe(`/analytics/players/mlb_pitch/${fullRoutes[sourceIndex].slug}`);
        expect(row.values.n_pitches).toBe(source.key_numbers.n_pitches);
        expect(row.sourcePaths).toEqual(analysis.fields.map((field) => `entries[${sourceIndex}].key_numbers.${field.key}`));
      }
    }

    const pitch = analyses[0].rows.find((row) => row.label === "pitch type KC");
    const team = analyses[1].rows.find((row) => row.label === "team KC");
    expect(pitch?.href).toBe("/analytics/players/mlb_pitch/kc");
    expect(team).toMatchObject({ id: "mlb-team-pitch-atlas-measurements-kc", href: "/analytics/players/mlb_pitch/team_kc", values: { n_pitches: 22717 } });
    expect(team?.sourcePaths).toContain("entries[31].key_numbers.n_pitches");
  });
});
