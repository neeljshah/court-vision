// fillTitle.ts -- "Paper fill: <sport> <game> <side> <date> <time> UTC, <units> units" from one
// paper trail row. Time and units are the fields fillId keys on, so every fill page title is unique.
// Shared by the server generateMetadata and the client header so the two never drift.
import type { PaperTrailRow } from "@/lib/p5api";
import { humanizeMatchup } from "@/lib/betdesc";
import { sportLabel } from "@/lib/seo/families";

export function fillTitle(row: Pick<PaperTrailRow, "sport" | "game_id" | "matchup" | "side" | "ts"> & { stake_units?: number | null }): string {
  const game = humanizeMatchup(row.game_id) || humanizeMatchup(row.matchup) || "matchup not published";
  const side = row.side ? row.side.toUpperCase() : "side not published";
  const date = row.ts ? row.ts.slice(0, 10) : "date not published";
  const time = row.ts && row.ts.length >= 19 ? ` ${row.ts.slice(11, 19)} UTC` : "";
  const units = row.stake_units != null ? `, ${row.stake_units} units` : "";
  return `Paper fill: ${sportLabel(row.sport)} ${game} ${side} ${date}${time}${units}`;
}
