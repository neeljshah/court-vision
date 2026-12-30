// holdoutBins.server.ts -- reads the scorer output printed in the public soccer data card
// (docs/evidence/pregame_vs_close/soccer_ou25_holdout_CARD.md). Build-time only; throws when the
// block is missing, so the page can never show an empty or stale chart.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const HOLDOUT_CARD = "docs/evidence/pregame_vs_close/soccer_ou25_holdout_CARD.md";
export type Bin = { mean_p: number; observed_rate: number; count: number };
export type Holdout = { n: number; model_brier: number; close_brier: number; reliability: { model: Bin[]; close: Bin[] } };

export function parseHoldout(md: string): Holdout {
  const block = /```json\s*([\s\S]*?)```/.exec(md)?.[1];
  if (!block) throw new Error(`${HOLDOUT_CARD}: no scorer output`);
  const d = JSON.parse(block) as Holdout;
  for (const b of [d.reliability?.model, d.reliability?.close]) if (!b?.length) throw new Error(`${HOLDOUT_CARD}: no reliability groups`);
  return d;
}

export const loadHoldout = (): Holdout => parseHoldout(readFileSync(join(process.cwd(), "..", HOLDOUT_CARD), "utf-8"));

/** Lowest and highest group forecast: how far a forecaster dares to move from the average. */
export const reach = (bins: Bin[]): [number, number] => {
  const p = bins.map((b) => b.mean_p);
  return [Math.min(...p), Math.max(...p)];
};
/** The largest distance between what was forecast and what happened, over the groups. */
export const worstMiss = (bins: Bin[]): number => Math.max(...bins.map((b) => Math.abs(b.mean_p - b.observed_rate)));
