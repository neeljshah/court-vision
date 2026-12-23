type EntityEntry = { key_numbers?: Record<string, unknown>; as_of?: string };

export const SOCCER_WINDOW_NOTE = "The atlas excludes each club's latest recorded match. The season rate uses earlier matches in that season. The three groups of prior matches (10 overall, 10 at home and 10 away) can overlap and span seasons. The as-of date shows when the rates were calculated. Match dates are unavailable, so a club's window may end in an earlier season.";

export const MLB_BATTER_SUPPORT_NOTE = "Sample definition: the count covers rows with recorded exit velocity, excluding missing values. Official batted-ball events and foul inclusion are not established. Estimated wOBA on contact uses separately filtered rows; its sample count is not published.";

export const MLB_ZONE_NOTE = "Zones 1-9 are inside the strike zone. The rate uses only codes 1-9 and 11-14. The atlas omits that pitch count.";
export const MLB_PITCH_SHARE_NOTE = "The most-seen pitch share uses all pitches faced, including unknown pitch types.";
export const MLB_BATTER_PITCH_NOTE = `${MLB_PITCH_SHARE_NOTE} ${MLB_ZONE_NOTE}`;

// Counts: mlb-ingame-regeneration.json, segmentation.per_sport.*.files_kept and ticks_kept (checked in the test).
export const CALIBRATION_ROWS_NOTE = "Counts are in-game rows, not games: many rows come from the same game and share its result. The full source holds 178 MLB games (27,351 rows) and 27 international soccer games (4,265 rows), so a small cell can rest on very few games.";

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function count(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

export function entityObservationContext(pack: string, entry: EntityEntry): string | null {
  if (pack === "soccer") return SOCCER_WINDOW_NOTE;
  if (pack === "mlb_batters") return MLB_BATTER_SUPPORT_NOTE;
  if (pack === "calibration") return CALIBRATION_ROWS_NOTE;
  if (pack === "tennis") {
    return "ATP surface windows: source corpus documented as 2015-2025; career uses all dated corpus matches, while recent starts 2023-01-01 and overlaps the corpus. Published floors apply independently for each metric and window. Exact player match counts and latest match dates are not published. The as-of date records claim computation, not a match cutoff.";
  }
  if (pack !== "nba_players") return null;
  const numbers = entry.key_numbers || {};
  const seasons = numbers.seasons_played;
  const games = numbers.career_games;
  const minutes = numbers.career_minutes;
  if (!finite(seasons) || !finite(games) || !finite(minutes) || !entry.as_of) return null;
  const seasonLabel = seasons === 1 ? "season" : "seasons";
  return `Corpus measurements: ${count(seasons)} ${seasonLabel} in the snapshot, ${count(games)} games, ${count(minutes)} minutes; snapshot ${entry.as_of.slice(0, 10)}`;
}
