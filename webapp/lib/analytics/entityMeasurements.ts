import { ambiguousThreePointZero, isPlayerThreePoint, THREE_POINT_ZERO_NOTE } from "./nbaThreePoint";
import { atlasFieldDefinition, atlasPackFieldDefinitions, type AtlasFieldDefinition } from "./atlasFieldDefinitions";
import { getMlbPitchAtlasCohorts } from "./atlasResearchCohorts";
import { getEntityMeasurementSchema } from "./entityMeasurementSchemas";
import { pitchCountShares } from "./pitchCountShares";
import { PITCH_COUNT_CATEGORIES } from "./pitchCountComparison";
import { PITCH_RESULT_CATEGORIES } from "./pitchResultComparison";
import { MLB_PITCH_SHARE_NOTE, MLB_ZONE_NOTE } from "./entityObservationContext";

const BATTER_NOTES: Record<string, string> = {
  bats: "Based on pitches with a recorded side.",
  switch_hitter: "One pitch with a second code counts. MLB lists batting handedness separately.",
  pct_pitches_in_rulebook_zone: MLB_ZONE_NOTE,
  top_pitch_type_seen_pct: MLB_PITCH_SHARE_NOTE,
};

export type EntityEntry = { entity?: string; card_type?: string; key_numbers: Record<string, unknown>; floors?: string };
export type EntityPercentilePack = { n_in_pack: number; fields: Record<string, { n_ranked: number }>; entities: Record<string, Record<string, number>> };
type RankCounts = { lower: number; same: number; higher: number };
type Rank = { percentile?: number; nRanked?: number; counts?: RankCounts; percentileUnavailable?: boolean };
export type ScalarMeasurement = Rank & { key: string; label: string; value: string; unit?: string; publishedRank?: boolean; note?: string };
export type PitchCountSummary = { pitches: number; strikeTotals: Array<number | null> };
export type PitchMix = { categories: ReadonlyArray<readonly [string, string]>; pitches?: number; outcome: boolean; pitchType?: string };
export type Distribution = { key: string; label: string; rows: Array<{ key: string; share: number }>; pitchCount?: PitchCountSummary; pitchMix?: PitchMix };
export type UnavailableMeasurement = { key: string; label: string; floor?: string };
export type MeasurementTable =
  | { key: "velo_percentiles_by_type"; label: string; rows: Array<{ type: string; n: number; p10: number; p50: number; p90: number }> }
  | { key: "by_time_bucket"; label: string; rows: Array<{ bucket: string; n: number; meanY: number }> };
export type EntityMeasurements = { scalars: ScalarMeasurement[]; distributions: Distribution[]; tables: MeasurementTable[]; unavailable: UnavailableMeasurement[]; notApplicable: UnavailableMeasurement[]; cohort: string };

export function summarizeAvailableMeasurements(measurements: Pick<EntityMeasurements, "scalars" | "distributions" | "tables">): string {
  const counts = [
    [measurements.scalars.length, "individual value"],
    [measurements.distributions.length, "distribution"],
    [measurements.tables.length, "table"],
  ] as const;
  const parts = counts.filter(([count]) => count > 0).map(([count, name]) => `${count} ${name}${count === 1 ? "" : "s"}`);
  if (!parts.length) return "No measurements are available.";
  const list = parts.length === 1 ? parts[0] : parts.length === 2
    ? parts.join(" and ") : `${parts[0]}, ${parts[1]}, and ${parts[2]}`;
  return `${list} ${counts.reduce((sum, [count]) => sum + count, 0) === 1 ? "is" : "are"} available.`;
}

export function measurementLabel(key: string): string { return atlasFieldDefinition("", key).label; }

function formatted(field: AtlasFieldDefinition, value: string | number | boolean): { value: string; unit?: string } {
  if (typeof value === "boolean") return { value: value ? "yes" : "no" };
  if (typeof value === "string") return { value };
  if (field.unit === "percent-already") return { value: `${value.toFixed(field.decimals)}%`, unit: "%" };
  if (field.unit === "fraction-as-percent") {
    const suffix = field.isDifference ? " pp" : "%";
    return { value: `${(value * 100).toFixed(field.decimals)}${suffix}`, unit: suffix.trim() };
  }
  if (field.unit === "mph") return { value: `${value.toFixed(field.decimals)} mph`, unit: "mph" };
  return { value: Number.isInteger(value) ? String(value) : String(Number(value.toFixed(field.decimals))) };
}

function floorFor(key: string, floors?: string): string | undefined {
  if (!floors) return undefined;
  const root = key.replace(/_(career|recent)$/, "");
  return floors.split("|").map((part) => part.trim()).find((part) => part.startsWith(`${root}:`));
}

function pitchMixDistribution(entry: EntityEntry, { key, label }: AtlasFieldDefinition): Distribution | null {
  const source = entry.key_numbers[key];
  if (!source || typeof source !== "object" || Array.isArray(source)) return null;
  const outcome = key === "outcome_mix_pct";
  const categories = outcome ? PITCH_RESULT_CATEGORIES : PITCH_COUNT_CATEGORIES;
  const rows = categories.flatMap(([category]) => {
    const share = (source as Record<string, unknown>)[category];
    return typeof share === "number" && Number.isFinite(share) && share >= 0 && share <= 100
      ? [{ key: category, share }] : [];
  });
  if (!rows.length) return null;
  const n = entry.key_numbers.n_pitches;
  const pitches = typeof n === "number" && Number.isSafeInteger(n) && n > 0 ? n : undefined;
  const pitchType = !outcome ? entry.entity?.match(/^pitch_type:([A-Z]+)$/)?.[1] : undefined;
  return { key, label, rows, pitchMix: { categories, pitches, outcome, pitchType } };
}

function pitchDistribution(entry: EntityEntry, field: AtlasFieldDefinition): Distribution | null {
  const shares = pitchCountShares(entry.key_numbers[field.key]);
  if (!shares) return null;
  const rows = Object.entries(shares).map(([key, share]) => ({ key, share: share! }));
  const { key, label } = field;
  const pitches = entry.key_numbers.n_pitches;
  if (!/^pitch_type:\S+$/.test(entry.entity || "") || typeof pitches !== "number" || !Number.isSafeInteger(pitches) || pitches <= 0) {
    return { key, label, rows };
  }
  const strikeTotals = [0, 1, 2].map(strikes => {
    let total = 0;
    for (let balls = 0; balls <= 3; balls++) {
      const share = shares[`${balls}-${strikes}`];
      if (share === undefined) return null;
      total += share;
    }
    return Number(total.toFixed(field.decimals));
  });
  return { key, label, rows, pitchCount: { pitches, strikeTotals } };
}

function velocityRows(value: unknown): Array<{ type: string; n: number; p10: number; p50: number; p90: number }> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const rows = Object.entries(value).flatMap(([type, row]) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) return [];
    const item = row as Record<string, unknown>;
    return ["n", "p10", "p50", "p90"].every((key) => typeof item[key] === "number")
      ? [{ type, n: item.n as number, p10: item.p10 as number, p50: item.p50 as number, p90: item.p90 as number }]
      : [];
  });
  return rows.length ? rows : null;
}

function timeBucketRows(value: unknown): Array<{ bucket: string; n: number; meanY: number }> | null {
  if (!Array.isArray(value)) return null;
  const rows = value.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const item = row as Record<string, unknown>;
    return typeof item.bucket === "string" && typeof item.n === "number" && typeof item.mean_y === "number"
      ? [{ bucket: item.bucket, n: item.n, meanY: item.mean_y }]
      : [];
  });
  return rows.length ? rows : null;
}

function countValues(rows: EntityEntry[], key: string, value: number): RankCounts {
  const counts = { lower: 0, same: 0, higher: 0 };
  for (const row of rows) {
    const other = row.key_numbers[key];
    if (typeof other !== "number" || !Number.isFinite(other)) continue;
    if (other < value) counts.lower++;
    else if (other === value) counts.same++;
    else counts.higher++;
  }
  return counts;
}

function withinCohortPercentile(key: string, value: number, entry: EntityEntry, cohortEntries?: EntityEntry[]): Rank {
  if (!cohortEntries || !entry.entity) return { percentileUnavailable: true };
  const cohort = getMlbPitchAtlasCohorts(cohortEntries as Parameters<typeof getMlbPitchAtlasCohorts>[0])
    .find((item) => item.entries.some((candidate) => candidate.entity === entry.entity));
  const counts = countValues(cohort?.entries ?? [], key, value);
  const nRanked = counts.lower + counts.same + counts.higher;
  if (nRanked < 2 || !counts.same) return { percentileUnavailable: true };
  const percentile = Number((100 * (counts.lower + counts.same) / nRanked).toFixed(6));
  return { percentile, nRanked, counts };
}

function percentileFor(pack: string, key: string, value: number, entry: EntityEntry, slug: string, percentilePack?: EntityPercentilePack | null, cohortEntries?: EntityEntry[]): Rank {
  if (pack === "mlb_pitch") return withinCohortPercentile(key, value, entry, cohortEntries);
  const percentile = percentilePack?.entities[slug]?.[key];
  if (typeof percentile !== "number") return {};
  const nRanked = percentilePack?.fields[key]?.n_ranked;
  const published = { percentile, nRanked };
  if (!cohortEntries || cohortEntries.length !== percentilePack?.n_in_pack || !nRanked) return published;
  const counts = countValues(cohortEntries, key, value);
  if (!counts.same || counts.lower + counts.same + counts.higher !== nRanked) return published;
  // Reproduce entity_percentiles.py, including Python's round-half-to-even rule.
  const midpoint = 100 * (counts.lower + 0.5 * counts.same) / nRanked;
  const floor = Math.floor(midpoint);
  const rounded = midpoint - floor === 0.5 && floor % 2 === 0 ? floor : Math.round(midpoint);
  return rounded === percentile ? { ...published, counts } : published;
}

export function entityMeasurements(pack: string, entry: EntityEntry, slug: string, percentilePack?: EntityPercentilePack | null, cohortEntries?: EntityEntry[]): EntityMeasurements {
  const schema = getEntityMeasurementSchema(pack, entry);
  const known = atlasPackFieldDefinitions(pack);
  const byKey = new Map(known.map((field) => [field.key, field]));
  const expected = schema.fields.map((key) => byKey.get(key) || atlasFieldDefinition(pack, key));
  const extras = Object.keys(entry.key_numbers).filter((key) => !byKey.has(key)).sort().map((key) => atlasFieldDefinition(pack, key));
  const notApplicable = known.filter((field) => !field.isIdentifier && !schema.fields.includes(field.key)).map(({ key, label }) => ({ key, label }));
  const scalars: ScalarMeasurement[] = [];
  const distributions: Distribution[] = [];
  const tables: MeasurementTable[] = [];
  const unavailable: UnavailableMeasurement[] = [];
  for (const field of [...expected, ...extras]) {
    if (field.isIdentifier) continue;
    const { key, label } = field;
    // Without any recorded stance, the producer exports UNK and a false flag.
    const missingSide = pack === "mlb_batters" && (key === "bats" || key === "switch_hitter")
      && entry.key_numbers.bats === "UNK";
    const value = missingSide ? null : entry.key_numbers[key];
    if (value === null || value === undefined) { unavailable.push({ key, label, floor: floorFor(key, entry.floors) }); continue; }
    if (pack === "mlb_pitch" && ["count_state_pct", "outcome_mix_pct", "count_leverage_pct"].includes(key)) {
      const distribution = key === "count_state_pct" ? pitchDistribution(entry, field) : pitchMixDistribution(entry, field);
      if (distribution) distributions.push(distribution);
      else unavailable.push({ key, label, floor: floorFor(key, entry.floors) });
      continue;
    }
    if (key === "velo_percentiles_by_type") { const rows = velocityRows(value); if (rows) tables.push({ key, label, rows }); else unavailable.push({ key, label, floor: floorFor(key, entry.floors) }); continue; }
    if (key === "by_time_bucket") { const rows = timeBucketRows(value); if (rows) tables.push({ key, label, rows }); else unavailable.push({ key, label, floor: floorFor(key, entry.floors) }); continue; }
    if (value && typeof value === "object" && /_pct$/.test(key)) {
      const rows = Object.entries(value).filter((row): row is [string, number] => typeof row[1] === "number").map(([rowKey, share]) => ({ key: rowKey, share }));
      if (rows.length) distributions.push({ key, label, rows }); else unavailable.push({ key, label, floor: floorFor(key, entry.floors) });
    } else if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      if (ambiguousThreePointZero(pack, key, value)) {
        scalars.push({ key, label, ...formatted(field, value), note: THREE_POINT_ZERO_NOTE });
        continue;
      }
      scalars.push({
        key, label, ...formatted(field, value),
        ...(pack === "mlb_batters" && BATTER_NOTES[key] ? { note: BATTER_NOTES[key] } : {}),
        ...(pack === "mlb_pitch" && entry.entity?.startsWith("count:") && key === "top_pitch_type_pct"
          ? { note: "Of all pitches at this count, including those without a recorded type." } : {}),
        ...(isPlayerThreePoint(pack, key) ? { publishedRank: true } : {}),
        ...(typeof value === "number" ? percentileFor(pack, key, value, entry, slug, percentilePack, cohortEntries) : {}),
      });
    }
  }
  return { scalars, distributions, tables, unavailable, notApplicable, cohort: schema.cohort };
}
