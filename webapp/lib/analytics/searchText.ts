import type { ComparisonEntity } from "./comparisonData";
import type { LabRow } from "./labTypes";
import type { ResearchRow } from "./researchTypes";

// Match Latin accents without changing punctuation, stored labels or identifiers.
export function searchText(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/([a-z])[\u0300-\u036f]+/g, "$1");
}

export function researchRowMatcher(query: string, analysisId?: string) {
  if (analysisId === "soccer-minute-calibration-support") {
    const match = /^(?:minute\s+)?(\d+)(?:\s*(?:minutes?|min))?$/i.exec(query.trim());
    if (match) {
      const minute = Number(match[1]);
      return (row: ResearchRow) => {
        const { minute_lo: lo, minute_hi: hi } = row.bindingValues ?? {};
        return typeof lo === "number" && typeof hi === "number" && lo <= minute && minute < hi;
      };
    }
  }
  // Pitch codes such as ST and CH also occur inside "Largest" and "pitches".
  if (analysisId === "mlb-velocity-shape") {
    const codes = query.toUpperCase().split(",").map(term => term.trim());
    if (codes.every(code => /^[A-Z]{2}$/.test(code))) return (row: LabRow) => codes.includes(row.label);
  }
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
