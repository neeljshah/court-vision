// What each group of cards measures, its sample floor and one worked example.
// Every number is read from the published manifest: counts and values from
// key_numbers, floors from the manifest's own `floors` sentence.
import { pitchName } from "@/components/analytics/pitchLabels";
import { asOfDate } from "@/lib/analytics/format";

export type GuideEntry = {
  entity: string; card_type?: string; sport?: string; as_of?: string; floors?: string;
  key_numbers: Record<string, unknown>;
};
/** `key` is the measure behind `values`; tennis shares are shown times 100 (`scale`). */
export type Spread = { key: string; scale?: number; title: string; axis: string; digits: number; values: number[]; marked: { name: string; value: number } };
export type Guide = { measures: string; floor: string; example: string; spread?: Spread };

const num = (entry: GuideEntry, key: string): number | null => {
  const value = entry.key_numbers[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};
const need = (entry: GuideEntry, key: string): number => {
  const value = num(entry, key);
  if (value === null) throw new Error(`${entry.entity} publishes no ${key}`);
  return value;
};
const whole = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 0 });
const pct = (share: number) => `${(share * 100).toFixed(1)}%`;
const signed = (value: number, digits: number) => `${value > 0 ? "+" : ""}${value.toFixed(digits)}`;
const column = (entries: GuideEntry[], key: string) => entries.map((entry) => num(entry, key)).filter((v): v is number => v !== null);
const top = (entries: GuideEntry[], key: string) => [...entries].filter((e) => num(e, key) !== null).sort((a, b) => need(b, key) - need(a, key))[0];
const nameOf = (entry: GuideEntry) => String(entry.key_numbers.team_full_name || entry.entity.replace(/^[a-z_]+:/, "").replace(/_/g, " "));
const below = (values: number[], value: number) => values.filter((v) => v < value).length;

/** Numbers inside the manifest's floors sentence. A changed sentence stops the build instead of printing a guess. */
function floorNumbers(entry: GuideEntry, pattern: RegExp): string[] {
  const match = entry.floors?.match(pattern);
  if (!match) throw new Error(`floors sentence of ${entry.entity} does not match ${pattern}`);
  return match.slice(1);
}

export function quantile(values: number[], share: number): number {
  const sorted = [...values].sort((a, b) => a - b), at = (sorted.length - 1) * share, low = Math.floor(at);
  return sorted[low] + (sorted[Math.min(low + 1, sorted.length - 1)] - sorted[low]) * (at - low);
}
const middleHalf = (values: number[], show: (value: number) => string) => [show(quantile(values, 0.25)), show(quantile(values, 0.75))] as const;

function nbaPlayers(entries: GuideEntry[]): Guide {
  const [floor, kept, all] = floorNumbers(entries[0], /minutes>=(\d+) \(yields (\d+)\/(\d+)/);
  const points = column(entries, "career_pts_per36"), who = top(entries, "career_minutes"), rate = need(who, "career_pts_per36");
  const [low, high] = middleHalf(points, (v) => v.toFixed(1));
  return {
    measures: `Points, rebounds and assists per 36 minutes on court, and shooting percentages, over up to ${Math.max(...column(entries, "seasons_played"))} seasons in the snapshot.`,
    floor: `At least ${floor} minutes. ${kept} of ${all} players clear it; the others have no card.`,
    example: `${nameOf(who)} has the most minutes here: ${whole(need(who, "career_minutes"))} in ${need(who, "career_games")} games. The rate of ${rate.toFixed(1)} points per 36 minutes is above ${below(points, rate)} of ${points.length} players. It is not adjusted for role, teammates or opponents.`,
    spread: { key: "career_pts_per36", title: `Half of the ${points.length} players score between ${low} and ${high} points per 36 minutes`, axis: "points per 36 minutes", digits: 1, values: points, marked: { name: nameOf(who), value: rate } },
  };
}

function nbaTeams(entries: GuideEntry[]): Guide {
  const [floor, seasons] = floorNumbers(entries[0], />=(\d+) team-games across (\d+) seasons/);
  const points = column(entries, "ppg_latest_season"), who = top(entries, "ppg_latest_season"), rate = need(who, "ppg_latest_season");
  const [low, high] = middleHalf(points, (v) => v.toFixed(1));
  return {
    measures: "Points per game and a pace estimate for the latest season, and the points, rebounds and assists of the player with the most minutes for that team, added into one number per 36 minutes.",
    floor: `No team is left out. Each has at least ${floor} games over ${seasons} seasons.`,
    example: `The ${nameOf(who)} scored the most in the latest season: ${rate.toFixed(1)} points per game. The card covers ${need(who, "games_total")} games. A fast pace raises this number, so it does not rank offenses.`,
    spread: { key: "ppg_latest_season", title: `Half of the ${points.length} teams scored between ${low} and ${high} points per game`, axis: "points per game, latest season", digits: 1, values: points, marked: { name: nameOf(who), value: rate } },
  };
}

function mlbBatters(entries: GuideEntry[]): Guide {
  const [season, floor, kept, all] = floorNumbers(entries[0], /pitches_faced_(\d{4})>=(\d+) \(yields (\d+)\/(\d+)/);
  const speeds = column(entries, "avg_exit_velo"), who = top(entries, "pitches_faced"), speed = need(who, "avg_exit_velo");
  const [low, high] = middleHalf(speeds, (v) => v.toFixed(1));
  return {
    measures: `The pitches each batter saw in ${season} and how hard the ball came off the bat.`,
    floor: `At least ${floor} pitches faced in ${season}. ${kept} of ${all} batters clear it. Contact numbers rest on fewer rows: only pitches with a recorded exit speed.`,
    example: `${nameOf(who)} faced the most pitches: ${whole(need(who, "pitches_faced"))}. The average exit speed of ${speed.toFixed(1)} mph comes from ${whole(need(who, "n_batted_balls"))} of them and is above ${below(speeds, speed)} of ${speeds.length} batters.`,
    spread: { key: "avg_exit_velo", title: `Half of the ${speeds.length} batters average between ${low} and ${high} mph off the bat`, axis: "average exit speed, mph", digits: 1, values: speeds, marked: { name: nameOf(who), value: speed } },
  };
}

function mlbPitch(entries: GuideEntry[]): Guide {
  const kind = entries[0].entity.split(":")[0], most = top(entries, "n_pitches"), least = [...entries].sort((a, b) => need(a, "n_pitches") - need(b, "n_pitches"))[0];
  const n = whole(need(most, "n_pitches")), few = whole(need(least, "n_pitches"));
  const typed = (code: string) => pitchName(code) === code ? code : `${pitchName(code)} (${code})`;
  const lead = (entry: GuideEntry) => typed(String(entry.key_numbers.top_pitch_type));
  if (kind === "pitch_type") return {
    measures: "How often each pitch type was thrown, how fast, and whether it ended as a ball, a strike or a ball in play.",
    floor: `None. All ${entries.length} codes are listed. The rarest, ${typed(nameOf(least))}, has ${few} pitches, too few to compare.`,
    example: `${typed(nameOf(most))} is the most common: ${n} pitches, ${need(most, "pct_of_all_pitches").toFixed(1)}% of all. Half were faster than ${need(most, "velo_p50").toFixed(1)} mph.`,
  };
  if (kind === "team") return {
    measures: "What each team's own pitchers threw: the number of pitches, the pitch types used and the most common one.",
    floor: `None. All ${entries.length} teams are listed. The smallest sample is ${few} pitches (${nameOf(least)}).`,
    example: `${nameOf(most)} threw the most: ${n} pitches of ${need(most, "n_pitch_types_used")} recorded types. ${lead(most)} led with ${need(most, "top_pitch_type_pct").toFixed(1)}%.`,
  };
  return {
    measures: "What was thrown at each ball-and-strike count, across the league. Balls come first: 3-0 is three balls, no strikes.",
    floor: `None. All ${entries.length} counts are listed. The smallest, ${nameOf(least)}, has ${few} pitches.`,
    example: `Every plate appearance starts at ${nameOf(most)}, so it is the largest: ${n} pitches, ${need(most, "pct_of_all_pitches").toFixed(1)}% of all. ${lead(most)} led there with ${need(most, "top_pitch_type_pct").toFixed(1)}%.`,
  };
}

function soccer(entries: GuideEntry[]): Guide {
  const [prior, season, home] = floorNumbers(entries[0], /gd_l10: n_prior>=(\d+).*n_prior_season>=(\d+).*n_prior_home>=(\d+)/);
  const gaps = column(entries, "gd_l10"), who = top(entries, "gd_l10"), gap = need(who, "gd_l10");
  const [low, high] = middleHalf(gaps, (v) => signed(v, 1));
  return {
    measures: `Points, goals and clean sheets (matches with no goal conceded) over each club's prior ${prior} matches, overall, at home and away. The latest recorded match is left out.`,
    floor: `At least ${prior} prior matches, ${home} at home and ${home} away. The same-season clean-sheet rate needs ${season}.`,
    example: `${nameOf(who)} has the widest goal difference: ${need(who, "gf_l10").toFixed(1)} scored and ${need(who, "ga_l10").toFixed(1)} conceded per match, ${signed(gap, 1)}. ${prior} matches is a small sample, and opponents are not adjusted for.`,
    spread: { key: "gd_l10", title: `Half of the ${gaps.length} clubs sit between ${low} and ${high} goals per match`, axis: `goal difference per match, prior ${prior}`, digits: 1, values: gaps, marked: { name: nameOf(who), value: gap } },
  };
}

function tennis(entries: GuideEntry[]): Guide {
  const [rate, gapFloor, grass] = floorNumbers(entries[0], /hard_n>=(\d+).*clay_n>=(\d+) & hard_n.*grass_n>=(\d+)/);
  const both = entries.filter((e) => num(e, "hard_wr_career") !== null && num(e, "clay_wr_career") !== null);
  const who = top(both, "clay_minus_hard_career"), hard = column(entries, "hard_wr_career"), value = need(who, "hard_wr_career");
  const [low, high] = middleHalf(hard, pct);
  return {
    measures: "The share of matches each player won on hard, clay and grass courts, and the gap between surfaces.",
    floor: `At least ${rate} matches on a surface for a win rate, ${gapFloor} on each for the clay-hard gap, ${grass} for the grass gap. Below that the table shows --. Exact match counts are not published.`,
    example: `${nameOf(who)} has the widest gap in favor of clay among players with both rates: ${pct(need(who, "clay_wr_career"))} on clay and ${pct(value)} on hard. Opponents on the two surfaces differ, and that is not adjusted for.`,
    spread: { key: "hard_wr_career", scale: 100, title: `Half of the ${hard.length} players with a hard-court rate won between ${low} and ${high}`, axis: "hard-court matches won, %", digits: 0, values: hard.map((v) => v * 100), marked: { name: nameOf(who), value: value * 100 } },
  };
}

export function calibrationGuide(cardType: "time_checkpoint" | "prob_band", entries: GuideEntry[]): Guide {
  const [rows] = floorNumbers(entries[0], /n>=(\d+) rows/), floor = `At least ${rows} rows.`;
  const label = (entry: GuideEntry) => entry.entity.replace("soccer_intl", "international soccer,").replace(/^mlb/, "MLB,");
  if (cardType === "time_checkpoint") {
    const lower = entries.filter((e) => need(e, "market_ece") < need(e, "model_ece")).length, who = top(entries, "n");
    return {
      measures: "The average gap between the forecast chance and what then happened (calibration error), at one point of a game, for the model and for the market price. Lower is better.",
      floor,
      example: `The market has the lower error at ${lower} of ${entries.length} checkpoints. The largest is ${label(who)}: ${whole(need(who, "n"))} rows. The model's error is ${need(who, "model_ece").toFixed(3)} and the market's is ${need(who, "market_ece").toFixed(3)}.`,
    };
  }
  const miss = (e: GuideEntry) => Math.abs(need(e, "mean_y_overall") - need(e, "band_reference"));
  const who = [...entries].sort((a, b) => miss(b) - miss(a))[0];
  return {
    measures: "All rows where the model's chance fell in one band, and how often the outcome then happened. A good band lands near its middle.",
    floor,
    example: `The widest miss is ${label(who)}: the middle of the band is ${pct(need(who, "band_reference"))}, and the outcome happened in ${pct(need(who, "mean_y_overall"))} of ${whole(need(who, "n"))} rows. Rows from one game share a result, so this can rest on very few games.`,
  };
}

const GUIDES: Record<string, (entries: GuideEntry[]) => Guide> = {
  nba_players: nbaPlayers, nba_teams: nbaTeams, mlb_batters: mlbBatters, mlb_pitch: mlbPitch, soccer, tennis,
};
export function packGuide(pack: string, entries: GuideEntry[]): Guide | null {
  return entries.length && GUIDES[pack] ? GUIDES[pack](entries) : null;
}

/** The guide of the group one card belongs to. Pitch and calibration files hold more than one kind of card. */
export function profileGuide(pack: string, entries: GuideEntry[], entry: GuideEntry): Guide | null {
  if (pack === "calibration") {
    const kind = entry.card_type === "prob_band" ? "prob_band" : "time_checkpoint";
    return calibrationGuide(kind, entries.filter((e) => e.card_type === kind));
  }
  const kind = entry.entity.split(":")[0];
  return packGuide(pack, pack === "mlb_pitch" ? entries.filter((e) => e.entity.split(":")[0] === kind) : entries);
}

export type Neighbor = { slug: string; entry: GuideEntry; value: number; rank: number };
type Profiles = Array<{ slug: string; entry: GuideEntry }>;
/** Everyone with a value, high to low. Equal values share a rank. */
function ordered(profiles: Profiles, key: string): Neighbor[] {
  const rows = profiles.flatMap(({ slug, entry }) => { const value = num(entry, key); return value === null ? [] : [{ slug, entry, value }]; })
    .sort((a, b) => b.value - a.value || a.slug.localeCompare(b.slug));
  let rank = 1;
  return rows.map((row, i) => { if (i && row.value < rows[i - 1].value) rank = i + 1; return { ...row, rank }; });
}
/** Five profiles in order of one measure, high to low, around one of them. */
export function neighbors(profiles: Profiles, key: string, slug: string, size = 5): Neighbor[] {
  const rows = ordered(profiles, key);
  const at = rows.findIndex((row) => row.slug === slug);
  if (at < 0) return [];
  const start = Math.max(0, Math.min(at - Math.floor(size / 2), rows.length - size));
  return rows.slice(start, start + size);
}
/** The highest profiles on one measure, how many have a value, and how many more tie with the last one shown. */
export function leaders(profiles: Profiles, key: string, size = 5): { rows: Neighbor[]; ranked: number; tied: number } {
  const all = ordered(profiles, key), rows = all.slice(0, size);
  return { rows, ranked: all.length, tied: all.slice(size).filter((row) => row.value === rows[size - 1].value).length };
}

/** The sample behind one card, or the floor where the file publishes no count. */
export function sampleLine(pack: string, entry: GuideEntry): string {
  if (pack === "nba_players") return `${need(entry, "career_games")} games, ${whole(need(entry, "career_minutes"))} minutes`;
  if (pack === "nba_teams") return `${need(entry, "games_total")} games, ${need(entry, "seasons_covered")} seasons`;
  if (pack === "mlb_batters") return `${whole(need(entry, "pitches_faced"))} pitches faced`;
  if (pack === "mlb_pitch") return `${whole(need(entry, "n_pitches"))} pitches`;
  if (pack === "calibration") return `${whole(need(entry, "n"))} rows`;
  if (pack === "soccer") return `prior ${floorNumbers(entry, /window=trailing(\d+)/)[0]} matches, latest one left out`;
  return `match count not published (${floorNumbers(entry, /hard_n>=(\d+)/)[0]} or more per surface rate)`;
}
/** NBA and MLB cards carry the latest game date in their source; the other groups only the date they were calculated. */
export function sampleDate(pack: string, entry: GuideEntry): string {
  const date = asOfDate(entry.as_of);
  return date ? `${/^(nba|mlb)_/.test(pack) ? "Games up to" : "Calculated"} ${date}` : "Date not published";
}
