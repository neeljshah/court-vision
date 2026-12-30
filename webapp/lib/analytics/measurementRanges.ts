// Range summaries for the lab catalogue and the analysis pages: smallest, quartiles, median, largest
// and the rows at both ends. Rows that may not be compared are never pooled into one summary.
import { noticesForModules } from "./dataIntegrity";
import { summarizeDistribution, type Distribution } from "./distribution";
import { labComparisonPolicy } from "./labComparisonPolicy";
import { rankedRows, type LabData, type LabField, type LabRow } from "./labTypes";
import { researchComparisonPolicy } from "./researchComparisonPolicy";
import type { ResearchAnalysis } from "./researchTypes";

export type RangeRow = { id: string; label: string; field: LabField; summary: Distribution; lowest: string; highest: string };
export type CatalogRow = {
  id: string; title: string; sport: string; source: string; date: string | null; rows: number;
  field: LabField; range: RangeRow | null; reason: string; underReview: boolean;
  /** Set when only the top and bottom rows of this many qualifying rows are published: the ends are real, a median is not. */
  extremesOf: number | null;
};

export function rangeOf(rows: LabRow[], field: LabField, id: string, label: string): RangeRow | null {
  const summary = summarizeDistribution(rows, field.key);
  if (!summary.measured) return null;
  const ranked = rankedRows(rows, field.key, true);
  // One label can stand for several rows (a team in three seasons): then the end also names its group.
  const name = (row: LabRow) => rows.filter(item => item.label === row.label).length > 1 ? `${row.label} (${row.group})` : row.label;
  return { id, label, field, summary, lowest: name(ranked[0]), highest: name(ranked[ranked.length - 1]) };
}

export function labCatalog(data: LabData): CatalogRow[] {
  return data.datasets.map(dataset => {
    const policy = labComparisonPolicy(dataset.rows), field = dataset.fields[0];
    const range = dataset.rows.length && policy.compatible ? rangeOf(dataset.rows, field, dataset.id, dataset.title) : null;
    const qualifying = dataset.nQualifying ?? dataset.eligiblePopulation ?? 0;
    return {
      extremesOf: range && qualifying > dataset.rows.length ? qualifying : null,
      id: dataset.id, title: dataset.title, sport: dataset.sport, source: dataset.source, date: dataset.publishedAsOf?.date ?? null,
      rows: dataset.rows.length, field, range, underReview: noticesForModules([dataset.source]).length > 0,
      reason: range ? "" : !dataset.rows.length ? "No row met the sample floor." : policy.compatible ? "No numeric value was published." : `Not summarised together. ${policy.reason}`,
    };
  });
}

/** A median and quartiles of fewer rows than this say nothing, so no range is drawn. */
export const MIN_ROWS = 5;

/** Inputs of a grid or a count state, and yes/no flags: they are not measurements, so they get no line. */
const NOT_MEASURED: Record<string, string[]> = {
  "pace-variance-favorite-probability": ["pace", "reference_favorite_probability"],
  "mlb-count-state-atlas-measurements": ["balls", "strikes"],
  "soccer-form-strength-alignment": ["same_direction"],
};
/** Rows of one population that still hold different things: one group per shot type or per grid setting. */
const SPLIT_BY: Record<string, "label" | "group"> = {
  "nba-venue-shooting-gap": "label",
  "pace-variance-favorite-probability": "group",
};
/** Analyses of top-and-bottom or largest-shift lists: a median would describe the selection, not the players. */
const SELECTED_ROWS = new Set(["nba-form-endpoint-elasticity", "nba-on-off-net-rating-by-player", "nba-player-context-consistency-q4-venue-onoff", "mlb-shrinkage-displacement"]);

/** Every measured field over one population; if the rows mix populations, the first one per population. */
export function analysisRanges(analysis: ResearchAnalysis): { byPopulation: boolean; rows: RangeRow[] } {
  if (SELECTED_ROWS.has(analysis.id)) return { byPopulation: false, rows: [] };
  const fields = analysis.fields.filter(field => !NOT_MEASURED[analysis.id]?.includes(field.key));
  const drawn = (rows: LabRow[], field: LabField, id: string, label: string) => {
    const range = rangeOf(rows, field, id, label);
    return range && range.summary.measured >= MIN_ROWS && range.summary.min !== range.summary.max ? range : [];
  };
  const split = SPLIT_BY[analysis.id];
  if (split) return { byPopulation: true, rows: [...new Set(analysis.rows.map(row => row[split]))].flatMap(key =>
    drawn(analysis.rows.filter(row => row[split] === key), fields[0], key, key)) };
  const policy = researchComparisonPolicy(analysis.rows, analysis);
  if (policy.compatible) return { byPopulation: false, rows: fields.flatMap(field => drawn(analysis.rows, field, field.key, field.label)) };
  const field = fields[0];
  return { byPopulation: true, rows: policy.populations.filter(item => item.compatibility === "compatible").flatMap(item => {
    const ids = new Set(item.rowIds);
    return drawn(analysis.rows.filter(row => ids.has(row.id)), field, item.key, item.label);
  }) };
}
