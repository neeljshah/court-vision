// Memoized readers for the showcase data-layer JSON: percentile ranks feeding
// the entity-card bars, and cross-module joins layered onto entity cards. Both
// parse once per build (module-scope cache, like the page's own _modTitles) and
// degrade silently to an empty map on a missing file -- the caller's optional
// chaining turns that into the same honest "nothing here" as a present-but-thin entry.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { EntityPercentilePack } from "./entityMeasurements";

const SHOWCASE = join(process.cwd(), "public", "data", "showcase");

export type PctPack = EntityPercentilePack & { generatedAt?: string };
export type JoinItem = {
  key: string; label: string; value: string; detail?: string;
  source_artifact: string; confound: string;
};
export type JoinPack = {
  coverage: Record<string, number>;
  entities: Record<string, { items: JoinItem[] }>;
};

// calibration (26 entities, under the artifact's min_n_ranked=30 floor) ships an
// empty entities map, so no percentile bar renders there.
type PercentileFile = { generated_at?: string; packs?: Record<string, EntityPercentilePack> };
let _percentiles: PercentileFile | null = null;
export function packPercentiles(pack: string): PctPack | null {
  if (!_percentiles) {
    try { _percentiles = JSON.parse(readFileSync(join(SHOWCASE, "entity_percentiles.json"), "utf-8")) as PercentileFile; }
    catch { _percentiles = {}; }
  }
  const entry = _percentiles?.packs?.[pack];
  return entry ? { ...entry, generatedAt: _percentiles.generated_at } : null;
}

// Only nba_teams (30 of 30 cards) and nba_players (345 of 482) carry any joins;
// the other five packs have no entry at all in entity_joins.json.
//
// NOTE the artifact's shape: `coverage` is TOP-LEVEL and keyed by pack, while
// `packs.<pack>` holds only `entities`. Reading coverage from inside packs
// silently yields undefined -- which is how the honesty line first shipped as
// "All 0 team cards carry these 0 joins." Stitch the two together here so the
// component always receives a populated coverage object or an explicit null.
type JoinsFile = { coverage?: Record<string, Record<string, number>>; packs?: Record<string, { entities: JoinPack["entities"] }> };
let _joins: JoinsFile | null = null;
export function packJoins(pack: string): JoinPack | null {
  if (!_joins) {
    try { _joins = JSON.parse(readFileSync(join(SHOWCASE, "entity_joins.json"), "utf-8")) as JoinsFile; }
    catch { _joins = {}; }
  }
  const entry = _joins.packs?.[pack];
  if (!entry) return null;
  return { coverage: _joins.coverage?.[pack] || {}, entities: entry.entities };
}

// Within-pack nearest neighbours by cosine similarity on shared z-scored fields.
// Only 4 of 7 packs are covered (nba_players, nba_teams, mlb_batters, soccer) --
// mlb_pitch/tennis/calibration had too few common fields and carry no entry.
// The linked slug is always within the SAME pack, so /analytics/players/{pack}/{slug}
// resolves without a cross-pack lookup.
export type ComparableItem = { slug: string; name: string; score: number };
export type ComparablesPack = {
  generatedAt?: string;
  n_in_pack: number;
  fields_used: string[];
  entities: Record<string, { similar: ComparableItem[]; antipode: ComparableItem }>;
};
type ComparablesFile = { generated_at?: string; packs?: Record<string, ComparablesPack> };
let _comparables: ComparablesFile | null = null;
export function packComparables(pack: string): ComparablesPack | null {
  if (!_comparables) {
    try { _comparables = JSON.parse(readFileSync(join(SHOWCASE, "entity_comparables.json"), "utf-8")) as ComparablesFile; }
    catch { _comparables = {}; }
  }
  const entry = _comparables?.packs?.[pack];
  return entry ? { ...entry, generatedAt: _comparables.generated_at } : null;
}
