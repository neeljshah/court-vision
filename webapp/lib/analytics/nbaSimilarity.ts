import { THREE_POINT_FIELD } from "./nbaThreePoint";
import type { ComparableItem, ComparablesPack } from "./showcaseData";

type Profile = {
  slug: string;
  entry: { entity: string; as_of?: string; key_numbers: Record<string, unknown> };
};

export type WithoutThrees = {
  asOf: string;
  population: number;
  fieldCount: number;
  retained: number;
  matches: (ComparableItem & { previous: number | null })[];
};

// Mirror entity_comparables.py's population z-scores. Never change the
// population, fill a missing observation, or substitute another field.
function standardize(rows: Profile[], fields: string[]): number[][] | null {
  const vectors = rows.map((): number[] => []);
  for (const key of fields) {
    const values = rows.map(row => row.entry.key_numbers[key]);
    if (!values.every((v): v is number => typeof v === "number" && Number.isFinite(v))) return null;
    const mean = values.reduce((sum, v) => sum + v, 0) / rows.length;
    const sd = Math.sqrt(values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / rows.length);
    if (!Number.isFinite(sd) || sd === 0) return null;
    values.forEach((v, i) => vectors[i].push((v - mean) / sd));
  }
  return vectors;
}

function nearest(rows: Profile[], vectors: number[][], index: number): ComparableItem[] | null {
  const norms = vectors.map(v => Math.sqrt(v.reduce((sum, x) => sum + x * x, 0)));
  if (norms.some(n => !Number.isFinite(n) || n === 0)) return null;
  const target = vectors[index];
  const scores = rows.flatMap(({ slug, entry }, i) => {
    if (i === index) return [];
    const dot = vectors[i].reduce((sum, x, j) => sum + x * target[j], 0);
    return [{ slug, name: entry.entity, score: dot / (norms[i] * norms[index]) }];
  });
  // Stable manifest order for exact ties. The rounded scores can hide differences.
  return scores.sort((a, b) => b.score - a.score).slice(0, 5)
    .map(item => ({ ...item, score: Number(item.score.toFixed(3)) }));
}

export function nbaSimilarityWithoutThrees(rows: Profile[], pack: ComparablesPack, slug: string): WithoutThrees | null {
  const fields = pack.fields_used;
  const omit = fields.indexOf(THREE_POINT_FIELD);
  const published = pack.entities[slug]?.similar;
  const asOf = rows[0]?.entry.as_of;
  if (omit < 0 || fields.length < 4 || new Set(fields).size !== fields.length || published?.length !== 5) return null;
  if (!asOf || rows.length < 6 || rows.length !== pack.n_in_pack || Object.keys(pack.entities).length !== rows.length
      || new Set(rows.map(row => row.slug)).size !== rows.length
      || rows.some(row => !pack.entities[row.slug] || row.entry.as_of !== asOf)) return null;
  const index = rows.findIndex(row => row.slug === slug);
  if (index < 0) return null;
  const vectors = standardize(rows, fields);
  if (!vectors) return null;

  // Show the alternative only if the same inputs reproduce the published five.
  const baseline = nearest(rows, vectors, index);
  if (!baseline || baseline.some((item, i) => item.slug !== published[i].slug || item.score !== published[i].score)) return null;
  const reduced = nearest(rows, vectors.map(v => v.filter((_, j) => j !== omit)), index);
  if (!reduced) return null;
  const matches = reduced.map(item => {
    const before = published.findIndex(peer => peer.slug === item.slug);
    return { ...item, previous: before < 0 ? null : before + 1 };
  });
  return { asOf, population: rows.length, fieldCount: fields.length - 1,
    retained: matches.filter(item => item.previous !== null).length, matches };
}
