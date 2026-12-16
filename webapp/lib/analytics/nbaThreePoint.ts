// nba_player_atlas.py emits 0.0 for both zero attempts and all misses.
// The published player totals do not include the three-point attempt count.
export const THREE_POINT_FIELD = "career_fg3_pct";
export const THREE_POINT_ZERO_NOTE = "The atlas reports 0.0% for both no attempts and all misses. Attempt counts are unavailable.";
export const THREE_POINT_RANK_NOTE = "Published three-point ranks and similarity scores include 0.0% entries with unknown attempts.";

export function isPlayerThreePoint(pack: string, field: string) {
  return pack === "nba_players" && field === THREE_POINT_FIELD;
}

export function ambiguousThreePointZero(pack: string, field: string, value: unknown) {
  return isPlayerThreePoint(pack, field) && value === 0;
}
