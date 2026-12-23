// noPick.ts -- when a game's pregame probabilities cannot support a named pick. Two cases in the
// published snapshot: the top probability is tied (Hull City 0.3625, Manchester United 0.3625), or
// games between different teams carry identical probabilities (8 of 16 tennis rows). ASCII only.

import { fmtPct } from "@/lib/utils";

type Probs = Record<string, number> | null | undefined;
type ProbRow = { game_id: string; home: string; away: string; pregame_probs: Probs };

export const NO_TEAM_PICK = "no team pick";

/** The reason these probabilities name no side, with the probabilities; null when they do name one. */
export function noPickNote(probs: Probs, shared = false): string | null {
  const entries = Object.entries(probs ?? {}).filter(([, v]) => Number.isFinite(v));
  const top = Math.max(...entries.map(([, v]) => v));
  const tied = entries.filter(([, v]) => v === top).length > 1;
  if (!entries.length || (!shared && !tied)) return null;
  const values = entries.map(([k, v]) => `${k.replace(/_ml$/, "")} ${fmtPct(v, false)}`).join(", ");
  return shared
    ? `The model gave this game the same probabilities as another game on this board (${values}), so read it as no information about this matchup.`
    : `The model's highest probability is shared by more than one outcome (${values}), so it names no side.`;
}

/** Ids of games whose probabilities also belong to a game between other teams. */
export function sharedProbIds(rows: ReadonlyArray<ProbRow>): Set<string> {
  const key = (r: ProbRow) => JSON.stringify(r.pregame_probs ?? {});
  const pair = (r: ProbRow) => [r.home, r.away].sort().join("|");
  return new Set(
    rows
      .filter((r) => Object.keys(r.pregame_probs ?? {}).length > 0)
      .filter((r) => rows.some((o) => key(o) === key(r) && pair(o) !== pair(r)))
      .map((r) => r.game_id),
  );
}
