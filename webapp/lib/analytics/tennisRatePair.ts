export type TennisSurface = "hard" | "clay" | "grass";

export const tennisRate = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1 ? value : null;

const INDEPENDENT_WINDOWS = "per metric, career+recent_form independently; below floor shows n/a";

// Research and Compare use the same published rates and independent match floors.
export function tennisRatePair(
  surface: TennisSurface,
  entity: string | undefined,
  floors: string | undefined,
  values: Record<string, unknown>,
) {
  if (typeof entity !== "string" || !entity.endsWith(" (ATP)") || !entity.slice(0, -6).trim()) return null;
  const exactFloor = new RegExp(`(?:^| \\| )${surface}_wr: ${surface}_n>=30(?: \\| | \\()`);
  if (typeof floors !== "string" || !exactFloor.test(floors) || !floors.includes(INDEPENDENT_WINDOWS)) return null;
  const career = tennisRate(values[`${surface}_wr_career`]);
  const recent = tennisRate(values[`${surface}_wr_recent`]);
  if (career === null || recent === null) return null;
  return { career, recent, difference: recent - career };
}
