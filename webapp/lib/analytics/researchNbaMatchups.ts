import { field, type SourceRow } from "./labHelpers";
import { matchupScoring, nbaTeamMeetings } from "./nbaTeamMeetings";
import type { ResearchAnalysis, ResearchRow } from "./researchTypes";

type Grid = { pairings: SourceRow[]; input_coverage?: unknown; mask?: unknown };

/** Verify both directions while keeping the existing IDs in first-team code order. */
function verifiedPairs(grid: Grid) {
  const byPair = new Map<string, number[]>();
  const key = (a: string, b: string) => a < b ? `${a}:${b}` : `${b}:${a}`;
  grid.pairings.forEach(({ row, col }, i) => {
    if (typeof row !== "string" || typeof col !== "string") return;
    const id = key(row, col);
    byPair.set(id, [...(byPair.get(id) || []), i]);
  });
  return grid.pairings.filter(r => typeof r.row === "string" && typeof r.col === "string" && r.row < r.col)
    .flatMap(({ row, col }, index) => {
      const a = String(row), b = String(col);
      const indices = byPair.get(key(a, b))!;
      const pair = nbaTeamMeetings({ ...grid, pairings: indices.map(i => grid.pairings[i]) }, a, b);
      return pair ? [{ pair, indices, id: `matchup-${index}` }] : [];
    });
}

export function buildMatchupResearch(grid: Grid, teamNames: Map<string, string>): ResearchAnalysis {
  const verified = verifiedPairs(grid);
  const games = verified.reduce((sum, { pair }) => sum + pair.games, 0);
  const complete = verified.filter(({ pair }) => pair.total !== null);
  const poolGames = complete.reduce((sum, { pair }) => sum + pair.games, 0);
  const pool = poolGames ? complete.reduce((sum, { pair }) => sum + pair.total! * pair.games, 0) / poolGames : null;
  const rows: ResearchRow[] = verified.map(({ pair, indices, id }) => {
    const { a, b, total, margin } = pair;
    const scores = matchupScoring(pair);
    const names = `${teamNames.get(a) || a} vs ${teamNames.get(b) || b}`;
    const points = scores ? `${a} scored an implied ${scores.first} points and ${b} scored ${scores.second} across ${pair.games} meetings.`
      : "Separate team scoring averages are unavailable.";
    return {
      id, label: `${a} vs ${b}`, group: "Historical matchup profile",
      values: {
        total_vs_pool: total === null || pool === null ? null : total - pool,
        mean_total: total, mean_margin: margin, absolute_margin: margin === null ? null : Math.abs(margin),
        meetings: pair.games, pool_mean: pool, first_ppg: scores?.firstAverage ?? null, second_ppg: scores?.secondAverage ?? null,
      },
      note: `${names}. ${points}${margin === 0 ? " Equal scoring averages do not imply tied games or an even win count." : ""}`,
      sourcePaths: indices.flatMap(i => ["row", "col", "mean_total", "mean_margin", "n_meetings"].map(k => `pairings[${i}].${k}`)),
    };
  });
  const coverage = verified[0]?.pair;
  return {
    id: "nba-matchup-profile-contrast", title: "How do scoring averages differ across NBA matchups?",
    sport: "nba", category: "Matchup explorer", status: "Descriptive", source: "nba_matchup_grid", novelty: "Derived analysis",
    description: "Compare combined points, each team's scoring average and the gap between those averages. Opposite margins can cancel across games.",
    fields: [
      field("total_vs_pool", "Total vs pooled mean"), field("mean_total", "Mean combined points"),
      field("mean_margin", "First minus second"), field("absolute_margin", "Gap between averages"),
      field("meetings", "Meetings", "number", 0), field("pool_mean", "Pooled matchup mean"),
      field("first_ppg", "First team points/game"), field("second_ppg", "Second team points/game"),
    ],
    rows, asOf: coverage?.cutoff ?? undefined,
    scope: `${rows.length} verified pairs covering ${games} games. The grid pools ${coverage?.seasons ?? "unreported seasons"}. ` +
      `Minimum meetings: ${coverage?.minimum ?? "unavailable"}. The grid cutoff applies across all teams. Pair dates are unavailable. Team names come from atlas_nba_teams_manifest.`,
    formula: `Total contrast = mean combined points minus the meeting-weighted mean of published totals (${poolGames} games). ` +
      "The scoring gap is the absolute value of the mean margin. For fewer than 100 meetings, we check for unique whole-point sums consistent with the rounded total and margin. Half their sum gives the first team's points and half their difference gives the second team's. Divide each by meetings.",
    interpretation: "The first team comes first by team code, regardless of venue. A positive margin means that team scored more on average. The gap cannot tell us how close individual games were or which team won more often.",
    caveat: "The two directions describe the same games. Each pair counts once. Published means and derived averages round separately. Seasons and venues are pooled without adjustments for roster, opponent strength or recency. These are not forecasts.",
    references: [
      { title: "NBA team box scores", url: "https://www.nba.com/stats/teams/boxscores" },
      { title: "NBA Stats glossary", url: "https://www.nba.com/stats/help/glossary" },
    ],
  };
}
