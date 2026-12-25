import { field as f, snapshot, type SourceRow } from "./labHelpers";
import { trueShootingResearch, type ShootingContextSource } from "./researchNbaTrueShooting";
import { searchText } from "./searchText";
import type { LabRow } from "./labTypes";
import type { ResearchAnalysis, ResearchReference, ResearchRow } from "./researchTypes";

const REFERENCES: ResearchReference[] = [
  { title: "NBA Stats glossary", url: "https://www.nba.com/stats/help/glossary" },
  { title: "NBA team home split", url: "https://www.nba.com/stats/teams/traditional?Location=Home&TeamID=0" },
];
const n = (v: unknown): number | null => typeof v === "number" && Number.isFinite(v) ? v : null;
const calc = (xs: Array<number | null>, fn: (...v: number[]) => number): number | null => {
  if (!xs.every(v => v !== null)) return null;
  const result = fn(...xs as number[]);
  return Number.isFinite(result) ? result : null;
};
const row = (id: string, label: string, group: string, values: Record<string, number | null>, note?: string): LabRow => ({ id, label, group, values, note });
const analysis = (base: Omit<ResearchAnalysis, "sport" | "references" | "novelty">, references = REFERENCES): ResearchAnalysis => ({
  ...base, sport: "nba", references, novelty: "Derived analysis",
});
type VenueStat = { home_mean: number | null; away_mean: number | null; delta: number | null; rel_delta_pct: number | null };
const fraction = (v: number | null | undefined) => calc([n(v)], x => x / 100);
type Shooting = { home_pct: number | null; away_pct: number | null; delta_pp: number | null };
type Distribution = {
  n_players: number; mean_delta: number | null; std_delta: number | null; share_positive: number | null;
  p10_delta: number | null; median_delta: number | null; p90_delta: number | null;
};
type VenueSnapshot = {
  input_coverage: { rows_valid: number; unique_players: number; n_home_rows: number; n_away_rows: number; seasons_with_venue_flag: string[] };
  methodology: { floors: { league_min_side_rows: number } };
  by_season: Record<string, {
    coverage: { n_rows: number; n_home: number; n_away: number; meets_league_floor: boolean };
    league_deltas: Record<string, VenueStat> | null;
    league_shooting_pct: Record<string, Shooting> | null;
    player_distribution: Distribution;
  }>;
  pooled: { league_deltas: Record<string, VenueStat> };
};
const SHOOTING_LABELS: Record<string, string> = { fg_pct: "Field goal", fg3_pct: "Three-point", ft_pct: "Free throw" };
const BOX_LABELS: Record<string, string> = {
  pts: "Points", reb: "Rebounds", oreb: "Offensive rebounds", dreb: "Defensive rebounds", ast: "Assists",
  stl: "Steals", blk: "Blocks", tov: "Turnovers", pf: "Personal fouls", fga: "Field-goal attempts",
  fg3a: "Three-point attempts", fta: "Free-throw attempts", fgm: "Field goals made",
  fg3m: "Three-pointers made", ftm: "Free throws made",
};

function venueBoxRows(venue: VenueSnapshot): ResearchRow[] {
  const pooled = venue.input_coverage;
  const floor = venue.methodology.floors.league_min_side_rows;
  const windows = [
    { season: null, stats: venue.pooled.league_deltas, home: pooled.n_home_rows, away: pooled.n_away_rows },
    ...Object.entries(venue.by_season).map(([season, { coverage, league_deltas }]) => ({
      season, home: coverage.n_home, away: coverage.n_away,
      stats: coverage.meets_league_floor && coverage.n_home >= floor && coverage.n_away >= floor ? league_deltas : null,
    })),
  ];
  return windows.flatMap(({ season, stats, home, away }) => Object.entries(BOX_LABELS).map(([key, label]) => {
    const stat = stats?.[key];
    const prefix = season ? `by_season.${season}` : "pooled";
    const path = `${prefix}.league_deltas.${key}`;
    return {
      id: `${season ?? "pooled"}-${key}`, label, group: season ?? "Pooled seasons",
      values: {
        relative_gap: fraction(stat?.rel_delta_pct), raw_gap: n(stat?.delta),
        home_mean: n(stat?.home_mean), away_mean: n(stat?.away_mean), home_rows: n(home), away_rows: n(away),
      },
      note: stat ? "Unweighted player-game means. The source rounds means and gaps independently."
        : "The source has no eligible means or gaps for this category and window.",
      sourcePaths: [
        ...(stat ? ["rel_delta_pct", "delta", "home_mean", "away_mean"].map(field => `${path}.${field}`) : []),
        ...(season ? [`${prefix}.coverage.n_home`, `${prefix}.coverage.n_away`]
          : ["input_coverage.n_home_rows", "input_coverage.n_away_rows"]),
      ],
    };
  }));
}

export function getBasketballDepthResearch(): ResearchAnalysis[] {
  const venue = snapshot<VenueSnapshot>("home_away_anatomy");
  const seasons = Object.entries(venue.by_season);
  const shootingRows = seasons.flatMap(([season, value]) => Object.entries(value.league_shooting_pct ?? {}).map(([metric, s]) =>
    row(`${season}-${metric}`, SHOOTING_LABELS[metric] ?? metric, season, {
      home_pct: fraction(s.home_pct), away_pct: fraction(s.away_pct), gap: fraction(s.delta_pp),
      home_rows: value.coverage.n_home, away_rows: value.coverage.n_away,
    }, "Percentages pool makes and attempts within venue; row support is player-game coverage, not shot attempts.")));

  const dispersionRows = seasons.map(([season, value]) => { const d = value.player_distribution; return row(`dispersion-${season}`, season, "Qualified player home-minus-away PPG", {
    middle_80_span: calc([n(d.p90_delta), n(d.p10_delta)], (hi, lo) => hi - lo),
    p10: d.p10_delta, median: d.median_delta, p90: d.p90_delta,
    mean: d.mean_delta, std: d.std_delta, positive_share: d.share_positive, players: d.n_players,
  }, "Each player has at least 15 games at home and 15 away in that season."); });

  const box = snapshot<{ methodology: { minutes_floor_total: number; seasons_pooled: string[] }; input_coverage: { players_meeting_minutes_floor: number }; top_30: SourceRow[] }>("box_value_index");
  const roleRows = box.top_30.map((r, i): ResearchRow => {
    const pts = n(r.pts_per36), reb = n(r.reb_per36), ast = n(r.ast_per36);
    const total = calc([pts, reb, ast], (a, b, c) => Math.min(a, b, c) < 0 ? NaN : a + b + c);
    const share = (rate: number | null) => calc([rate, total], (value, sum) => sum > 0 ? value / sum : NaN);
    const label = String(r.player_name);
    const variants = box.top_30.filter(other => other !== r && searchText(String(other.player_name)) === searchText(label));
    const rank = n(r.rank);
    const note = rank === null ? "Box index rank unavailable." : `Box index rank ${rank}.`;
    return {
      id: `role-${i}`, label, group: "Published box-index top 30",
      values: {
        scoring_share: share(pts), rebound_share: share(reb), assist_share: share(ast),
        pra_per36: total, pts_per36: pts, reb_per36: reb, ast_per36: ast, minutes: n(r.total_min), games: n(r.games),
      },
      note: variants.length ? `${note} Separate entries with matching names after removing accents include ${variants.map(v => v.player_name).join(", ")}. Samples are kept separate.`
        : `${note} Shares describe only this entry's points, rebounds and assists.`,
      bindingValues: { source_rank: rank },
      sourcePaths: ["player_name", "rank", "pts_per36", "reb_per36", "ast_per36", "total_min", "games"]
        .filter(key => key in r).map(key => `top_30[${i}].${key}`),
    };
  });
  const venueScope = `${venue.input_coverage.rows_valid.toLocaleString("en-US")} valid player-games across ${venue.input_coverage.seasons_with_venue_flag.join(", ")}.`;
  return [
    analysis({ id: "nba-venue-shooting-gap", title: "How does shooting percentage differ by venue?", category: "Venue context", source: "home_away_anatomy", description: "Keeps home and away shooting percentages beside their signed difference for each season.", scope: `${venueScope} ${shootingRows.length} season-by-shot-type rows.`, caveat: "Raw completed-game splits do not adjust players, minutes, opponent, rest, pace or shot quality. Player-game support is not the percentage denominator.", status: "Descriptive", fields: [f("gap", "Home minus away", "pp", 3), f("home_pct", "Home", "percent", 3), f("away_pct", "Away", "percent", 3), f("home_rows", "Home player-games", "number", 0), f("away_rows", "Away player-games", "number", 0)], rows: shootingRows, formula: "venue shooting gap = pooled home makes/home attempts - pooled away makes/away attempts", interpretation: "Positive values mean the observed home shooting percentage was higher in that season and shot category." }),
    analysis({
      id: "nba-venue-box-profile", title: "Which box-score rates differ most by venue?", category: "Venue context",
      source: "home_away_anatomy", status: "Descriptive",
      description: "Compare home and away averages per player-game. Choose a season or the pooled sample to see which gaps persist.",
      scope: `${venueScope} Each window covers 15 counting categories. The source requires at least ${venue.methodology.floors.league_min_side_rows} player-games at each venue for seasonal means.`,
      caveat: "Player mix, minutes, pace and opponents can vary by venue. Small differences can change sign through sampling variation. These averages cannot establish a home-court effect.",
      fields: [f("relative_gap", "Relative home-away gap", "percent", 3), f("raw_gap", "Raw home-away gap", "number", 4),
        f("home_mean", "Home mean", "number", 4), f("away_mean", "Away mean", "number", 4),
        f("home_rows", "Home player-games", "number", 0), f("away_rows", "Away player-games", "number", 0)],
      rows: venueBoxRows(venue),
      formula: "raw gap = home player-game mean - away mean. Relative gap = raw gap / away mean.",
      interpretation: "Positive gaps mean a higher average at home. Use the relative gap to compare categories with different scales. Pooled means count each appearance once, so seasons with more appearances carry more weight.",
    }),
    analysis({ id: "nba-player-venue-dispersion", title: "How dispersed are player home-road scoring splits?", category: "Venue context", source: "home_away_anatomy", description: "Shows the center and middle 80% of qualified players' home-minus-away points-per-game differences by season.", scope: `${venueScope} Player floor is 15 games on each side within season.`, caveat: "The qualified population changes by season. Extreme player splits can reflect role, roster, opponent mix and sampling variation; this is not home-court skill.", status: "Descriptive", fields: [f("middle_80_span", "P90-P10 span"), f("p10", "10th percentile"), f("median", "Median"), f("p90", "90th percentile"), f("mean", "Mean"), f("std", "Standard deviation"), f("positive_share", "Positive share", "percent"), f("players", "Qualified players", "number", 0)], rows: dispersionRows, formula: "player gap = home PPG - away PPG; middle-80 span = P90 gap - P10 gap", interpretation: "The span describes between-player dispersion while the median and positive share retain direction." }),
    analysis({
      id: "nba-pra-role-composition", title: "How is each published player's PRA composed?", category: "Player roles",
      source: "box_value_index", status: "Descriptive subset",
      description: "Compare how points, rebounds and assists (PRA) add up per 36 minutes. Each bar shows one entry from the published Box Value Index.",
      scope: `Published top ${roleRows.length} of ${box.input_coverage.players_meeting_minutes_floor} entries with at least ${box.methodology.minutes_floor_total} pooled minutes, ${box.methodology.seasons_pooled.join(", ")}.`,
      caveat: "The source groups records by player ID and name. Accent variants can split one player across entries. The public list omits IDs and represents a selected subset.",
      fields: [f("scoring_share", "Scoring share of PRA", "percent"), f("rebound_share", "Rebound share of PRA", "percent"),
        f("assist_share", "Assist share of PRA", "percent"), f("pra_per36", "PRA / 36"), f("pts_per36", "PTS / 36"),
        f("reb_per36", "REB / 36"), f("ast_per36", "AST / 36"), f("minutes", "Minutes"), f("games", "Game records", "number", 0)],
      rows: roleRows,
      formula: "PRA/36 = PTS/36 + REB/36 + AST/36. Each share divides that component by the sum of the three published rates.",
      interpretation: "The box index uses its own weights to select entries. PRA gives each point, rebound and assist equal weight. Shares describe the mix of those counts. The published rates are rounded to two decimals.",
      bindings: [
        { operand: "PTS/36", valueKey: "pts_per36", label: "Points per 36", sourcePath: "top_30[].pts_per36" },
        { operand: "REB/36", valueKey: "reb_per36", label: "Rebounds per 36", sourcePath: "top_30[].reb_per36" },
        { operand: "AST/36", valueKey: "ast_per36", label: "Assists per 36", sourcePath: "top_30[].ast_per36" },
        { operand: "Box index rank", valueKey: "source_rank", label: "Box index rank", sourcePath: "top_30[].rank" },
      ],
    }, [REFERENCES[0], { title: "NBA player stats per 36 minutes", url: "https://www.nba.com/stats/players/traditional?PerMode=Per36" }]),
    trueShootingResearch(snapshot<ShootingContextSource>("ctx_player_splits")),
  ];
}
