import type { ComparisonEntity } from "./comparisonData";
import { tennisRate, tennisRatePair, type TennisSurface } from "./tennisRatePair";

export type { TennisSurface } from "./tennisRatePair";
export type TennisWindow = "career" | "recent";
export type TennisSurfaceValue = { value: number | null; percentile: number | null };
export type TennisSurfaceRow = {
  key: string;
  label: string;
  kind: "surface_rate" | "within_player_delta";
  window: TennisWindow;
  unit: "percent" | "pp";
  nRanked?: number;
  a: TennisSurfaceValue;
  b: TennisSurfaceValue;
};
export type TennisSurfaceEntityEvidence = {
  name: string;
  floors?: string;
  status?: string;
  asOf?: string;
};
export type TennisSurfaceComparison = {
  surface: TennisSurface;
  surfaceLabel: string;
  rows: TennisSurfaceRow[];
  recentMinusPooled: { a: number | null; b: number | null };
  entities: { a: TennisSurfaceEntityEvidence; b: TennisSurfaceEntityEvidence };
  comparability: {
    windows: Record<TennisWindow, string>;
    sameAsOf: boolean | null;
    note: string;
  };
};

const LABELS: Record<TennisSurface, string> = { hard: "Hard", clay: "Clay", grass: "Grass" };
const DELTAS: Partial<Record<TennisSurface, { stem: string; label: string }>> = {
  clay: { stem: "clay_minus_hard", label: "Clay minus hard win rate" },
  grass: { stem: "grass_adapt", label: "Grass minus overall win rate" },
};
const finite = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? value : null;
const percentile = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;

function measurement(entity: ComparisonEntity, key: string): TennisSurfaceValue {
  const value = key.includes("_wr_") ? tennisRate(entity.values[key]) : finite(entity.values[key]);
  return { value, percentile: value === null ? null : percentile(entity.percentiles[key]) };
}

function entityEvidence(entity: ComparisonEntity): TennisSurfaceEntityEvidence {
  return { name: entity.name, floors: entity.floors, status: entity.status, asOf: entity.asOf };
}

export function tennisSurfaceComparison(
  a: ComparisonEntity,
  b: ComparisonEntity,
  surface: TennisSurface,
  nRankedByMetric?: Record<string, number>,
): TennisSurfaceComparison {
  const rows: TennisSurfaceRow[] = [];
  for (const window of ["career", "recent"] as const) {
    const rateKey = `${surface}_wr_${window}`;
    rows.push({ key: rateKey, label: `${LABELS[surface]} win rate`, kind: "surface_rate", window, unit: "percent", nRanked: nRankedByMetric?.[rateKey], a: measurement(a, rateKey), b: measurement(b, rateKey) });
    const delta = DELTAS[surface];
    if (delta) {
      const deltaKey = `${delta.stem}_${window}`;
      rows.push({ key: deltaKey, label: delta.label, kind: "within_player_delta", window, unit: "pp", nRanked: nRankedByMetric?.[deltaKey], a: measurement(a, deltaKey), b: measurement(b, deltaKey) });
    }
  }
  const sameAsOf = a.asOf && b.asOf ? a.asOf === b.asOf : null;
  return {
    surface,
    surfaceLabel: LABELS[surface],
    rows,
    recentMinusPooled: {
      a: tennisRatePair(surface, a.sourceEntity, a.floors, a.values)?.difference ?? null,
      b: tennisRatePair(surface, b.sourceEntity, b.floors, b.values)?.difference ?? null,
    },
    entities: { a: entityEvidence(a), b: entityEvidence(b) },
    comparability: {
      windows: { career: "2015-2025 pooled", recent: "matches on or after 2023-01-01" },
      sameAsOf,
      note: "These ATP records are not head-to-head results or forecasts. The atlas counts retirements as decided matches and does not adjust for opponents. Exact match counts and each player's first and last match dates are unavailable.",
    },
  };
}
