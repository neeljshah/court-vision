import type { LabRow } from "./labTypes";

// Preserve the existing names and labels on charts and in downloaded rows.
export const commonPitchNames: Record<string, string> = {
  FF: "Four-Seam Fastball", SI: "Sinker", FC: "Cutter", SL: "Slider", ST: "Sweeper", SV: "Slurve",
  CU: "Curveball", KC: "Knuckle Curve", CH: "Changeup", FS: "Splitter",
};

// https://statsapi.mlb.com/api/v1/pitchTypes defines UN. The two public
// Statcast producers separately use UNK for rows with a missing pitch_type.
export const pitchSearchNames: Record<string, string> = {
  ...commonPitchNames, CS: "Slow Curve", EP: "Eephus", FA: "Fastball", FO: "Forkball",
  KN: "Knuckleball", PO: "Pitchout", SC: "Screwball", UN: "Unknown", UNK: "Missing pitch type",
};

export function isPitchTypeView(id?: string) {
  return id === "mlb-pitch-type-atlas-measurements" || id === "mlb-pitch-mix-concentration" ||
    id === "mlb-velocity-shape" || id === "mlb-velocity-band-concentration" || id === "pitch-profiles";
}

// Research uses bare codes, the atlas uses "pitch type CH" and the lab uses "CH (changeup)".
export function rowPitchCode(row: LabRow) {
  return /^(?:pitch type )?([A-Z]{2}|UNK)(?: \([^)]+\))?$/.exec(row.label)?.[1];
}

const normalize = (text: string) => text.toLowerCase().trim().replace(/[-\s]+/g, " ");
const byName = new Map(Object.entries(pitchSearchNames).map(([code, name]) => [normalize(name), code]));

export function pitchSelection(query: string): string[] {
  const codes = new Set<string>();
  for (const part of query.split(",")) {
    const term = part.trim();
    // Both displayed names contain "fastball". Older links used it to inspect FF.
    if (normalize(term) === "fastball") {
      codes.add("FA");
      codes.add("FF");
      continue;
    }
    const code = /^(?:pitch type )?([a-z]{2}|unk)$/i.exec(term)?.[1].toUpperCase() ?? byName.get(normalize(term));
    if (!code) return [];
    codes.add(code);
  }
  return [...codes];
}

export function pitchMatcher(query: string, id?: string) {
  if (!isPitchTypeView(id)) return null;
  const codes = pitchSelection(query);
  return codes.length ? (row: LabRow) => codes.includes(rowPitchCode(row) ?? "") : null;
}
