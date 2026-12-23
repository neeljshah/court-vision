// drawGap.ts -- soccer moneyline rows whose source carried no draw price. Home and away were
// rescaled to 100% without the draw, so their devigged share overstates both sides and cannot
// be compared with the model's home / draw / away probabilities. ASCII only.

export const DRAW_GAP_NOTE = "draw price not captured";

/** True when a soccer market list has rows but no draw row. An empty list has nothing to rescale. */
export function drawPriceMissing(
  sport: string,
  markets: ReadonlyArray<{ side: string }> | null | undefined,
): boolean {
  return sport.startsWith("soccer") && !!markets?.length && !markets.some((m) => m.side === "draw");
}
