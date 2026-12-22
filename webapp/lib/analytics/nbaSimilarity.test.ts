import { describe, expect, it } from "vitest";
import atlas from "../../public/data/showcase/atlas_nba_manifest.json";
import comparisons from "../../public/data/showcase/entity_comparables.json";
import { entrySlugs } from "./comparisonData";
import { nbaSimilarityWithoutThrees } from "./nbaSimilarity";
import { THREE_POINT_FIELD } from "./nbaThreePoint";
import type { ComparablesPack } from "./showcaseData";

const rows = entrySlugs(atlas.entries);
const pack: ComparablesPack = comparisons.packs.nba_players;
const slug = "rudy_gobert";

describe("NBA player similarity without three-point percentage", () => {
  it("reproduces the published list before omitting the field for the entire cohort", () => {
    const result = nbaSimilarityWithoutThrees(rows, pack, slug)!;
    expect(result).toMatchObject({ asOf: "2026-04-12", population: 482, retained: 4, fieldCount: 8 });
    expect(result.matches.map(m => [m.slug, m.score, m.previous])).toEqual([
      ["ivica_zubac", 0.960, 1], ["jarrett_allen", 0.936, 2], ["nic_claxton", 0.935, null],
      ["deandre_ayton", 0.930, 3], ["jalen_duren", 0.900, 4],
    ]);
    expect(pack.entities[slug].similar[4]).toMatchObject({ slug: "daniel_gafford", score: 0.935 });
    expect(pack.fields_used).toContain(THREE_POINT_FIELD);
  });

  it("uses the same eligible players even when no three-point zero is selected", () => {
    const curry = nbaSimilarityWithoutThrees(rows, pack, "stephen_curry")!;
    expect(curry.retained).toBe(3);
    expect(curry.matches[0]).toMatchObject({ slug: "franz_wagner", score: 0.973, previous: null });
    expect(curry.matches[2]).toMatchObject({ slug: "tyler_herro", previous: 1 });
  });

  it("counts overlap independently of order and excludes the selected player", () => {
    const retained = [0, 0, 0, 0, 0, 0];
    for (const { slug } of rows) {
      const result = nbaSimilarityWithoutThrees(rows, pack, slug)!;
      const peers = new Set(result.matches.map(m => m.slug));
      expect(peers.size).toBe(5);
      expect(peers.has(slug)).toBe(false);
      expect(result.retained).toBe(pack.entities[slug].similar.filter(p => peers.has(p.slug)).length);
      retained[result.retained]++;
    }
    expect(retained).toEqual([5, 8, 28, 92, 208, 141]);
  });

  it("withholds an alternative when either the population or published scores do not match", () => {
    expect(nbaSimilarityWithoutThrees(rows.slice(1), pack, slug)).toBeNull();
    expect(nbaSimilarityWithoutThrees(rows, pack, "absent")).toBeNull();
    expect(nbaSimilarityWithoutThrees(rows, { ...pack, fields_used: pack.fields_used.filter(f => f !== THREE_POINT_FIELD) }, slug)).toBeNull();
    const changed = structuredClone(pack);
    changed.entities[slug].similar[0].score = 0.999;
    expect(nbaSimilarityWithoutThrees(rows, changed, slug)).toBeNull();
    const mixed = structuredClone(rows);
    mixed[0].entry.as_of = "2026-04-01";
    expect(nbaSimilarityWithoutThrees(mixed, pack, slug)).toBeNull();
    mixed[0] = rows[1];
    expect(nbaSimilarityWithoutThrees(mixed, pack, slug)).toBeNull();
  });

  it("never treats an unavailable field as zero or drops a row with missing values", () => {
    const partial = structuredClone(rows);
    for (const v of [null, undefined, "0", NaN, Infinity]) {
      partial[0].entry.key_numbers[THREE_POINT_FIELD] = v;
      expect(nbaSimilarityWithoutThrees(partial, pack, slug)).toBeNull();
    }
    const constant = structuredClone(rows);
    for (const row of constant) row.entry.key_numbers.career_games = 10;
    expect(nbaSimilarityWithoutThrees(constant, pack, slug)).toBeNull();
  });
});
