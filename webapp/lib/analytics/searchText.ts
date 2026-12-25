import type { ComparisonEntity } from "./comparisonData";
import type { LabRow } from "./labTypes";

// Match Latin accents without changing punctuation, stored labels or identifiers.
export function searchText(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/([a-z])[\u0300-\u036f]+/g, "$1");
}

export function researchRowMatcher(query: string, analysisId?: string) {
  // Pitch codes such as ST and CH also occur inside "Largest" and "pitches".
  if (analysisId === "mlb-velocity-band-concentration" && /^[a-z]{2}$/i.test(query.trim())) {
    const code = query.trim().toUpperCase();
    return (row: LabRow) => row.label === code;
  }
  const terms = searchText(query).trim().split(/\s+/).filter(Boolean);
  return (row: LabRow) => {
    if (!terms.length) return true;
    const text = searchText([row.label, row.group, row.note].join(" "));
    return terms.every(term => text.includes(term));
  };
}

export function matchProfileInput(entities: ComparisonEntity[], query: string) {
  const spelling = query.trim().toLowerCase().normalize("NFC");
  const key = searchText(spelling);
  const candidates: ComparisonEntity[] = [];
  const full: ComparisonEntity[] = [];
  for (const entity of entities) {
    const name = searchText(entity.name);
    if (key && name.includes(key)) candidates.push(entity);
    if (key && name === key) full.push(entity);
  }
  // An accent-free query can match several distinct published identities.
  const matches = full.length > 1
    ? full.filter(entity => entity.name.toLowerCase().normalize("NFC") === spelling)
    : full;
  return { hit: matches.length === 1 ? matches[0] : undefined, candidates };
}
