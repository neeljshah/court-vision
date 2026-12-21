import { describe, expect, it } from "vitest";
import { entityMeasurements, summarizeAvailableMeasurements } from "./entityMeasurements";
import pitchManifest from "../../public/data/showcase/atlas_mlb_pitch_manifest.json";

const pct = { n_in_pack: 69, fields: { n_pitches: { n_ranked: 61 } }, entities: { ch: { n_pitches: 82 } } };

describe("entityMeasurements", () => {
  it("keeps an unrecorded batting side distinct from a single recorded side", () => {
    const { scalars, unavailable } = entityMeasurements("mlb_batters", {
      key_numbers: { bats: "UNK", switch_hitter: false, pct_pitches_in_rulebook_zone: null, top_pitch_type_seen_pct: 0 },
    }, "unknown");
    expect(unavailable.map(item => item.key)).toEqual(expect.arrayContaining(["bats", "switch_hitter", "pct_pitches_in_rulebook_zone"]));
    expect(scalars).toMatchObject([{ key: "top_pitch_type_seen_pct", value: "0.0%" }]);
  });

  it("keeps pitch distributions in their published order", () => {
    const result = entityMeasurements("mlb_pitch", { key_numbers: { n_pitches: 4, pct_of_all_pitches: 0, count_leverage_pct: { pitcher_ahead: 37.1, even: 40, pitcher_behind: 22.9 }, count_state_pct: { "0-0": 16.2, "0-1": 17.0 }, outcome_mix_pct: { ball: 40.7, strike: 40.1, "in-play": 19.2 } } }, "ch", pct);
    expect(result.distributions.map((item) => item.key)).toEqual(["count_leverage_pct", "count_state_pct", "outcome_mix_pct"]);
    expect(result.distributions[0].rows.map((row) => row.key)).toEqual(["pitcher_ahead", "even", "pitcher_behind"]);
  });

  it("retains atlas shares and totals only fully reported strike columns on the 19 pitch types", () => {
    let cells = 0;
    const coverage = [0, 0, 0];
    const types = pitchManifest.entries.filter(entry => entry.entity.startsWith("pitch_type:"));
    expect(types).toHaveLength(19);
    for (const entry of types) {
      const count = entityMeasurements("mlb_pitch", entry, entry.entity).distributions.find(item => item.key === "count_state_pct")!;
      const source = entry.key_numbers.count_state_pct as Record<string, number>;
      expect(Object.fromEntries(count.rows.map(row => [row.key, row.share]))).toEqual(source);
      cells += count.rows.length;
      expect(count.pitchCount?.pitches).toBe(entry.key_numbers.n_pitches);
      for (const s of [0, 1, 2]) {
        const column = Object.entries(source).filter(([key]) => key.endsWith(`-${s}`));
        const total = count.pitchCount?.strikeTotals[s];
        if (column.length === 4) {
          coverage[s]++;
          expect(total).toBeCloseTo(column.reduce((sum, [, share]) => sum + share, 0), 8);
        } else expect(total).toBeNull();
      }
    }
    expect(cells).toBe(207);
    expect(coverage).toEqual([14, 16, 16]);
  });

  it("rejects malformed count distributions and withholds derived totals without valid support", () => {
    const entry = (n_pitches: unknown, count_state_pct: unknown) => entityMeasurements("mlb_pitch",
      { entity: "pitch_type:FF", key_numbers: { n_pitches, count_state_pct } }, "ff");
    for (const invalid of [{ "4-1": 10 }, { "1-0": NaN }, { "0-0": 75, "1-0": 40 }, { "0-1": 80, "1-1": "20" }]) {
      const result = entry(10, invalid);
      expect(result.distributions).toEqual([]);
      expect(result.unavailable.some(item => item.key === "count_state_pct")).toBe(true);
    }
    for (const n of [undefined, 0, -1, Infinity, 1.5]) {
      const raw = entry(n, { "0-0": 100 }).distributions[0];
      expect(raw.rows).toEqual([{ key: "0-0", share: 100 }]);
      expect(raw.pitchCount).toBeUndefined();
    }
  });

  it("treats zero as measured rather than unavailable", () => {
    const result = entityMeasurements("mlb_pitch", { key_numbers: { n_pitches: 0, pct_of_all_pitches: 0, velo_p10: null, velo_p50: 80, velo_p90: 90 } }, "ch", pct);
    expect(result.scalars.find((item) => item.key === "n_pitches")?.value).toBe("0");
    expect(result.unavailable.map((item) => item.key)).toContain("count_leverage_pct");
    expect(result.unavailable.map((item) => item.key)).toContain("velo_p10");
  });

  it("formats fractional win rates as percentages", () => {
    const result = entityMeasurements("tennis", { key_numbers: { hard_wr_career: 0.6906, clay_wr_career: 0.5, grass_wr_career: 0.6, hard_wr_recent: 0.7, clay_wr_recent: 0.7, grass_wr_recent: 0.7, clay_minus_hard_career: 0, clay_minus_hard_recent: 0, grass_adapt_career: 0, grass_adapt_recent: 0 } }, "zverev");
    expect(result.scalars.find((item) => item.key === "hard_wr_career")).toMatchObject({ value: "69.1%", unit: "%" });
  });

  it("keeps published percent values as percentages without scaling them again", () => {
    const result = entityMeasurements("mlb_pitch", { key_numbers: { pct_of_all_pitches: 0.06 } }, "cs");
    expect(result.scalars.find((item) => item.key === "pct_of_all_pitches")?.value).toBe("0.06%");
  });

  it("keeps calibration band references on their published probability scale", () => {
    const lower = entityMeasurements("calibration", { card_type: "prob_band", key_numbers: { n: 3935, mean_y_overall: 0.1804, band_reference: 0.3, n_time_buckets_with_data: 8, by_time_bucket: [] } }, "mlb_band_2_4");
    const middle = entityMeasurements("calibration", { card_type: "prob_band", key_numbers: { n: 9042, mean_y_overall: 0.493, band_reference: 0.5, n_time_buckets_with_data: 10, by_time_bucket: [] } }, "mlb_band_4_6");
    const zero = entityMeasurements("calibration", { card_type: "prob_band", key_numbers: { band_reference: 0 } }, "zero");
    const missing = entityMeasurements("calibration", { card_type: "prob_band", key_numbers: { band_reference: null } }, "missing");
    const sourceText = entityMeasurements("calibration", { card_type: "prob_band", key_numbers: { band_reference: "source band" } }, "text");
    expect(lower.scalars.find((item) => item.key === "band_reference")?.value).toBe("0.3");
    expect(middle.scalars.find((item) => item.key === "band_reference")?.value).toBe("0.5");
    expect(zero.scalars.find((item) => item.key === "band_reference")?.value).toBe("0");
    expect(missing.unavailable.map((item) => item.key)).toContain("band_reference");
    expect(sourceText.scalars.find((item) => item.key === "band_reference")?.value).toBe("source band");
  });

  it("excludes identifiers and keeps unknown numeric keys as plain numbers", () => {
    const known = entityMeasurements("nba_players", { key_numbers: { player_id: 7, team_id: 8, career_games: 50 } }, "player");
    const unknown = entityMeasurements("unlisted_pack", { key_numbers: { new_rate: 0.612 } }, "player");
    expect(known.scalars.map((item) => item.key)).not.toContain("player_id");
    expect(known.scalars.map((item) => item.key)).not.toContain("team_id");
    expect(unknown.scalars[0]).toMatchObject({ label: "New Rate", value: "0.612" });
  });

  it("attaches matching floor guidance to unavailable tennis fields", () => {
    const result = entityMeasurements("tennis", { key_numbers: { hard_wr_career: null }, floors: "hard_wr: hard_n>=30 | clay_wr: clay_n>=30" }, "player");
    expect(result.unavailable.find((item) => item.key === "hard_wr_career")?.floor).toBe("hard_wr: hard_n>=30");
  });

  it("keeps new published numeric fields conservative until they receive a definition", () => {
    const result = entityMeasurements("nba_players", { key_numbers: { career_games: 50, invented_signal: 99 } }, "player");
    expect(result.scalars).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "career_games", value: "50" }),
      expect.objectContaining({ key: "invented_signal", label: "Invented Signal", value: "99" }),
    ]));
  });

  it("does not count other MLB cohorts as unpublished and ranks within the matching cohort", () => {
    const rows = [
      { entity: "pitch_type:CH", key_numbers: { n_pitches: 100 } },
      { entity: "pitch_type:CS", key_numbers: { n_pitches: 50 } },
      { entity: "team:ATH", key_numbers: { n_pitches: 1000 } },
      { entity: "count:0-0", key_numbers: { n_pitches: 500 } },
    ];
    const result = entityMeasurements("mlb_pitch", rows[0], "ch", pct, rows);
    expect(result.scalars.find((item) => item.key === "n_pitches")).toMatchObject({ percentile: 100, nRanked: 2 });
    expect(result.unavailable.map((item) => item.key)).not.toContain("n_pitch_types_used");
    expect(result.notApplicable.map((item) => item.key)).toContain("n_pitch_types_used");
  });

  it("counts a measured zero but excludes unavailable fields from the fallback summary", () => {
    const measurements = {
      scalars: [{ key: "zero", label: "Zero", value: "0" }], distributions: [], tables: [],
      unavailable: [{ key: "missing", label: "Missing" }],
    };
    expect(summarizeAvailableMeasurements(measurements)).toBe("1 individual value is available.");
  });

  it("uses singular section names and describes an empty card honestly", () => {
    const distribution = { key: "mix", label: "Mix", rows: [{ key: "a", share: 1 }] };
    const table = { key: "by_time_bucket" as const, label: "By time bucket", rows: [{ bucket: "early", n: 1, meanY: 0 }] };
    expect(summarizeAvailableMeasurements({ scalars: [], distributions: [distribution], tables: [table] }))
      .toBe("1 distribution and 1 table are available.");
    expect(summarizeAvailableMeasurements({ scalars: [], distributions: [], tables: [] }))
      .toBe("No measurements are available.");
  });
});
