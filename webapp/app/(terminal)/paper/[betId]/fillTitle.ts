// fillTitle.ts -- "Paper fill: <sport> <game> [contract][, <ticker side>] <side> <date> <time> UTC, <units> units" from one
// paper trail row. Time and units are the fields fillId keys on, so every fill page title is unique.
// Shared by the server generateMetadata and the client header so the two never drift.
import type { PaperTrailRow } from "@/lib/p5api";
import { humanizeMatchup } from "@/lib/betdesc";
import { contractSide } from "@/components/paper_pm/paperIds";
import { sportLabel } from "@/lib/seo/families";

/** The contract kind when it is not the plain game winner; an unmapped series shows its own code. */
export function contractKind(row: Pick<PaperTrailRow, "game_id" | "matchup">): string {
  const series = (row.matchup || row.game_id || "").match(/^KX[A-Z0-9]+(?=-)/)?.[0] ?? "";
  if (!series || /(GAME|MATCH)$/.test(series)) return "";
  if (series.endsWith("F5TOTAL")) return "first five innings total";
  return series.endsWith("SPREAD") ? "spread" : series;
}

export function fillTitle(row: Pick<PaperTrailRow, "sport" | "game_id" | "matchup" | "side" | "ts"> & { stake_units?: number | null }): string {
  const game = humanizeMatchup(row.matchup) || humanizeMatchup(row.game_id) || "matchup not published";
  const kind = contractKind(row);
  const named = contractSide(row);
  const side = row.side ? row.side.toUpperCase() : "side not published";
  const date = row.ts ? row.ts.slice(0, 10) : "date not published";
  const time = row.ts && row.ts.length >= 19 ? ` ${row.ts.slice(11, 19)} UTC` : "";
  const units = row.stake_units != null ? `, ${row.stake_units} units` : "";
  return `Paper fill: ${sportLabel(row.sport)} ${game}${kind && ` ${kind}`}${named && `, ${named}`} ${side} ${date}${time}${units}`;
}
