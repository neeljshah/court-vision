import { ambiguousThreePointZero, THREE_POINT_FIELD, THREE_POINT_ZERO_NOTE } from "./nbaThreePoint";
import { field as f, snapshot } from "./labHelpers";
import { atlasFieldDefinition } from "./atlasFieldDefinitions";
import { MLB_BATTER_PITCH_NOTE, SOCCER_WINDOW_NOTE } from "./entityObservationContext";
import { getMlbPitchAtlasCohorts } from "./atlasResearchCohorts";
import { entrySlugs, entityName, type RawEntry } from "./comparisonData";
import type { LabField } from "./labTypes";
import type { ResearchAnalysis, ResearchReference, ResearchRow } from "./researchTypes";

export type AtlasManifest = { entries?: RawEntry[]; generated_at?: unknown; sourceIndexes?: number[]; routeSlugs?: string[] };
export type AtlasPack = { key: string; source: string; id: string; title: string; sport: ResearchAnalysis["sport"]; noun: string; defaultMeasurement?: string };

const PACKS: AtlasPack[] = [
  { key: "nba_players", source: "atlas_nba_manifest", id: "nba-player-atlas-measurements", title: "NBA player atlas measurements", sport: "nba", noun: "NBA players" },
  { key: "nba_teams", source: "atlas_nba_teams_manifest", id: "nba-team-atlas-measurements", title: "NBA team atlas measurements", sport: "nba", noun: "NBA teams" },
  { key: "mlb_batters", source: "atlas_mlb_batters_manifest", id: "mlb-batter-atlas-measurements", title: "MLB batter atlas measurements", sport: "mlb", noun: "MLB batters" },
  { key: "soccer", source: "atlas_soccer_manifest", id: "soccer-team-atlas-measurements", title: "Soccer team atlas measurements", sport: "soccer", noun: "soccer teams" },
  { key: "tennis", source: "atlas_tennis_manifest", id: "tennis-player-atlas-measurements", title: "Tennis player atlas measurements", sport: "tennis", noun: "tennis players" },
];

const REFERENCES: ResearchReference[] = [{
  title: "Published entity atlas manifests",
  url: "https://github.com/neeljshah/court-vision/tree/master/webapp/public/data/showcase",
}];

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
function fieldFor(pack: string, key: string): LabField {
  const definition = atlasFieldDefinition(pack, key);
  if (definition.isDifference) return f(key, definition.label, "pp", definition.decimals);
  if (definition.unit === "percent-already" || definition.unit === "fraction-as-percent") return f(key, definition.label, "percent", definition.decimals);
  if (definition.unit === "mph") return f(key, definition.label, "mph", definition.decimals);
  return f(key, definition.label, "number", definition.decimals);
}

function displayedValue(pack: string, value: unknown, key: string): number | null {
  if (!finite(value) || ambiguousThreePointZero(pack, key, value)) return null;
  if (atlasFieldDefinition(pack, key).unit === "percent-already") return value / 100;
  return value;
}

function scalarKeys(pack: string, entries: RawEntry[], defaultMeasurement?: string): string[] {
  const keys = [...new Set(entries.flatMap((entry) => Object.entries(entry.key_numbers || {})
    .flatMap(([key, value]) => finite(value) && !atlasFieldDefinition(pack, key).isIdentifier ? [key] : [])))].sort();
  return defaultMeasurement && keys.includes(defaultMeasurement)
    ? [defaultMeasurement, ...keys.filter((key) => key !== defaultMeasurement)]
    : keys;
}

function dates(entries: RawEntry[]): string | undefined {
  const values = entries.map((entry) => typeof entry.as_of === "string" ? entry.as_of.slice(0, 10) : "");
  return values.length && values.every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value)) && new Set(values).size === 1 ? values[0] : undefined;
}

function floors(entries: RawEntry[]): string {
  return [...new Set(entries.map((entry) => entry.floors).filter((value): value is string => typeof value === "string" && value.trim().length > 0))].join(" ");
}

export function buildAtlasResearch(pack: AtlasPack, manifest: AtlasManifest): ResearchAnalysis {
  const entries = manifest.entries || [];
  const keys = scalarKeys(pack.key, entries, pack.defaultMeasurement);
  const rows: ResearchRow[] = entrySlugs(entries).map(({ slug, entry }, index) => ({
    id: `${pack.id}-${slug || index + 1}`,
    label: entityName(entry),
    group: pack.noun,
    values: Object.fromEntries(keys.map((key) => [key, displayedValue(pack.key, entry.key_numbers?.[key], key)])),
    note: ambiguousThreePointZero(pack.key, THREE_POINT_FIELD, entry.key_numbers?.[THREE_POINT_FIELD])
      ? [entry.floors, "Three-point percentage excluded.", THREE_POINT_ZERO_NOTE].filter(Boolean).join(" ")
      : typeof entry.floors === "string" ? entry.floors : undefined,
    href: `/analytics/players/${pack.key}/${manifest.routeSlugs?.[index] ?? slug}`,
    sourcePaths: keys.map((key) => `entries[${manifest.sourceIndexes?.[index] ?? index}].key_numbers.${key}`),
  }));
  const publishedFloors = floors(entries);
  const excluded = entries.filter(entry => ambiguousThreePointZero(pack.key, THREE_POINT_FIELD, entry.key_numbers?.[THREE_POINT_FIELD])).length;
  const shootingNote = excluded ? `Three-point percentage is unavailable for ${excluded} ${excluded === 1 ? "profile" : "profiles"} with a published zero. ${THREE_POINT_ZERO_NOTE}` : undefined;
  const populationDefinition: ResearchAnalysis["populationDefinition"] = pack.source === "atlas_soccer_manifest" ? {
    status: "unpublished",
    reason: "The source pools six divisions but does not publish each team's league or match dates; a comparable population cannot be verified.",
  } : undefined;
  return {
    id: pack.id,
    title: pack.title,
    sport: pack.sport,
    populationDefinition,
    category: "Entity atlas",
    source: pack.source,
    question: `Which published measurements are recorded for ${pack.noun}?`,
    method: shootingNote ? "Three-point summaries exclude ambiguous zeros. The CSV retains each original zero in the row note. Other numeric values follow the atlas."
      : "Restates every finite scalar key_numbers field from each published entity card. Nested objects remain on the entity card and are not flattened here.",
    description: pack.source === "atlas_soccer_manifest" ? SOCCER_WINDOW_NOTE
      : pack.source === "atlas_mlb_batters_manifest" ? MLB_BATTER_PITCH_NOTE
      : `Published scalar measurements for ${pack.noun}, with one row for each committed entity card.`,
    scope: `${rows.length} published ${pack.noun} rows and ${keys.length} scalar measurement fields.`,
    caveat: [populationDefinition?.reason, shootingNote, publishedFloors || "The published manifest does not state a shared floor for this pack."].filter(Boolean).join(" "),
    status: "Descriptive",
    fields: keys.map(key => fieldFor(pack.key, key)),
    rows,
    formula: shootingNote ? "Three-point percentage is makes divided by attempts. We exclude atlas zeros because attempts are unknown. The CSV keeps these zeros in row notes and stores measured percentages as fractions."
      : "Displayed values restate published scalar key_numbers fields. The field definitions preserve each published unit: already-percent values are normalized for percent display, and published fractions are shown as percentages.",
    interpretation: populationDefinition ? "Inspect each team's published measurements in the data table. Fields retain their own source floors and windows; these rows do not establish a common league or observation period. Unavailable values remain unavailable."
      : "Sort a column to inspect the published measurements. Unavailable values remain unavailable, and a higher value is not a quality judgement.",
    references: pack.source === "atlas_mlb_batters_manifest" ? [...REFERENCES,
      { title: "Statcast pitch and batting side fields", url: "https://baseballsavant.mlb.com/csv-docs" },
      { title: "Batter atlas pitch samples and calculations", url: "https://github.com/neeljshah/court-vision/blob/b597a1a820cf1eb38cafd0f1692ff1de22702b9c/scripts/platformkit/analytics_showcase/mlb_batter_atlas.py#L95-L152" },
    ] : pack.source === "atlas_soccer_manifest" ? [...REFERENCES, {
      title: "Soccer match selection and rate calculations",
      url: "https://github.com/neeljshah/court-vision/blob/81a77ba99bed609685835e3e35b2a2ec51d01939/scripts/platformkit/intel_validation/soccer_team_form_asof_claims.py#L111-L155",
    }] : shootingNote ? [...REFERENCES, { title: "NBA glossary of shooting statistics", url: "https://www.nba.com/stats/help/glossary" },
      { title: "Atlas shooting percentage calculations", url: "https://github.com/neeljshah/court-vision/blob/1648c6e45d7e7a69a3c4a4d5a31a322962da7a1b/scripts/platformkit/analytics_showcase/nba_player_atlas.py#L65-L67" }] : REFERENCES,
    novelty: "Derived analysis",
    asOf: dates(entries),
  };
}

export function getAtlasPackResearch(): ResearchAnalysis[] {
  const standard = PACKS.map((pack) => buildAtlasResearch(pack, snapshot<AtlasManifest>(pack.source)));
  const mlbPitch = snapshot<AtlasManifest>("atlas_mlb_pitch_manifest");
  const mlbSlugs = entrySlugs(mlbPitch.entries || []).map(({ slug }) => slug);
  const cohorts = getMlbPitchAtlasCohorts(mlbPitch.entries || []).map((cohort) => buildAtlasResearch({
    key: "mlb_pitch", source: "atlas_mlb_pitch_manifest", id: cohort.id, title: cohort.title,
    sport: "mlb", noun: cohort.noun, defaultMeasurement: cohort.defaultMeasurement,
  }, { ...mlbPitch, entries: cohort.entries, sourceIndexes: cohort.sourceIndexes, routeSlugs: cohort.sourceIndexes.map((index) => mlbSlugs[index]) }));
  return [...standard, ...cohorts];
}
