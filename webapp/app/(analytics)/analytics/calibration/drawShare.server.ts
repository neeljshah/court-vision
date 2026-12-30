// The share of scored soccer ticks from drawn games, before and after the join repair, as stated in
// public/data/audits/mlb-ingame-regeneration.json ("reading"). A constant 50% forecast matches a
// draw graded 0.5 exactly, so its Brier score there is 0.25 x (1 - draw share).
import { readFileSync } from "node:fs";
import { join } from "node:path";

export function drawBaselines(): { before: number; after: number } {
  const raw = JSON.parse(readFileSync(join(process.cwd(), "public", "data", "audits", "mlb-ingame-regeneration.json"), "utf8")) as { reading: string[] };
  const match = raw.reading.join(" ").match(/draw share of scored ticks fell from (0\.\d+) to (0\.\d+)/);
  if (!match) throw new Error("drawBaselines: the draw shares are not in mlb-ingame-regeneration.json");
  return { before: 0.25 * (1 - Number(match[1])), after: 0.25 * (1 - Number(match[2])) };
}
