export const PRE_PITCH_COUNTS = [0, 1, 2, 3].flatMap(balls => [0, 1, 2].map(strikes => `${balls}-${strikes}`));

// Each of 12 shares is rounded to two decimals. Allow for floating point addition.
const ROUNDING_TOLERANCE = 0.061;

/** Validate the atlas distribution in percentage units, retaining omitted counts as gaps. */
export function pitchCountShares(value: unknown): Partial<Record<string, number>> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (!entries.length) return null;
  const shares: Record<string, number> = {};
  let total = 0;
  for (const [count, share] of entries) {
    if (!PRE_PITCH_COUNTS.includes(count) || typeof share !== "number" || !Number.isFinite(share) || share < 0 || share > 100) return null;
    shares[count] = share;
    total += share;
  }
  if (total > 100 + ROUNDING_TOLERANCE) return null;
  if (entries.length === PRE_PITCH_COUNTS.length && total < 100 - ROUNDING_TOLERANCE) return null;
  return shares;
}
