import type { CountContextData } from "./countContext";

const groups = [
  ["ahead", "pitcher_ahead", "Ahead"],
  ["even", "even", "Even"],
  ["behind", "pitcher_behind", "Behind"],
] as const;

export type PitchTypeProfile = {
  type: string;
  pitches: number;
  shares: ReadonlyMap<string, number>;
  asOf?: string;
};

function positive(n: number | null): n is number {
  return n !== null && Number.isSafeInteger(n) && n > 0;
}

/** No shared pull ID. Recheck the 12 count totals before pairing a new cutoff or build. */
export function verifiedPitchSnapshots(cutoff: unknown, generated: string | null): cutoff is string {
  return cutoff === "2025-09-28" && generated === "2026-07-25T11:13:19.794315+00:00";
}

/** Pair the atlas and count snapshots only where all three joint counts are published. */
export function pitchTypeShares({ type, pitches, shares, asOf }: PitchTypeProfile, data: CountContextData) {
  if (!verifiedPitchSnapshots(asOf, data.asOf) || !positive(pitches)) return null;
  const rows = [];
  for (const [id, key, label] of groups) {
    const matches = data.classes.filter(group => group.id === id);
    if (matches.length !== 1 || matches[0].overlapping) return null;
    const { n, pitchTypeN, pitchMix } = matches[0];
    const items = pitchMix.filter(item => item.pitchType === type);
    if (items.length !== 1 || !positive(n) || !positive(pitchTypeN) || pitchTypeN > n) return null;
    const { n: count, pct } = items[0];
    const share = shares.get(key);
    if (!positive(count) || count > pitchTypeN || share === undefined || !Number.isFinite(share) ||
        !Number.isFinite(pct) || pct < 0 || pct > 100 || Math.abs(share - 100 * count / pitches) > 0.05 ||
        Math.abs(pct - 100 * count / pitchTypeN) > 0.005) return null;
    rows.push({ label, count, share, pct, pitchTypeN, missing: n - pitchTypeN });
  }
  if (rows.reduce((sum, row) => sum + row.count, 0) !== pitches) return null;
  return { rows, missing: rows.reduce((sum, row) => sum + row.missing, 0) };
}
