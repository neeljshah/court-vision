// moduleCharts.ts -- one chart for each source that has no picture of its own. Every figure, count and
// title is read from the source's published rows; nothing is typed here. Pages: /m/<id>/ and the finding.
import type { ChartRow, RowChartProps } from "@/components/charts/RowChart";

type R = Record<string, any>;
type Chart = Omit<RowChartProps, "id">;

const count = (n: number) => n.toLocaleString("en-US");
const percent = (v: number) => `${v.toFixed(1)}%`;
const points = (v: number) => v.toFixed(2);
const signed = (v: number, digits = 1) => `${v > 0 ? "+" : ""}${v.toFixed(digits)}`;
const SPORTS: Record<string, string> = { mlb: "MLB", nba: "NBA", wnba: "WNBA", tennis: "Tennis", soccer: "Club soccer", soccer_intl: "International soccer" };
const sportName = (key: string) => SPORTS[key] ?? key.toUpperCase();
const lowestSeason = (a: R, key: string): string => [...(a.seasons as R[])].sort((x, y) => x[key] - y[key])[0].season;
const claimsOf = (a: R): R[] => ((a.groups ?? a.stories) as R[]).flatMap((group) => group.claims as R[]);

const FILE_CATEGORIES: Record<string, string> = { catch_shoot_vs_pullup: "Catch-and-shoot against pull-up shots", clutch_scoring: "Scoring late in close games", ft_profile: "Free throws", rest_b2b_splits: "Splits by rest and back-to-backs", vs_scheme_splits: "Splits by defensive scheme" };
const categoryName = (key: string) => FILE_CATEGORIES[key] ?? key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " ");
const TIME_LEFT: Record<string, string> = { "6h+": "6 hours or more before the start", "3-6h": "3 to 6 hours before the start", "1-3h": "1 to 3 hours before the start", "0-1h": "In the last hour before the start" };

const CHARTS: Record<string, (a: R) => Chart | null> = {
  bookmaker_accuracy: (a) => {
    const rows = Object.entries(a.sports as R).flatMap(([sport, s]) => {
      const best = Math.min(...(s.books as R[]).map((b) => b.brier));
      return (s.books as R[]).map((b): ChartRow => ({ key: `${sport}-${b.book}`, group: `${sportName(sport)}, ${s.market}, ${count(s.n_shared)} matches; lowest score ${best.toFixed(4)}`, label: b.book === "MarketAvg" ? "Average of the market" : b.book, points: [{ name: "Score above the lowest", value: b.brier - best }] }));
    });
    return { title: `Within each sport, the sources' scores differ by at most ${Math.max(...rows.map((r) => r.points[0].value)).toFixed(4)}`, axisLabel: "Brier score above the lowest in the same sport (0 is the lowest; lower is better)", rows, format: (v) => v.toFixed(4), caption: "Each row is one bookmaker or combined price, scored on the same matches as the others in its group. The two groups are different questions, so compare within a group only. The file has no interval." };
  },
  lineup_synergy: (a) => {
    const row = (group: string) => (l: R): ChartRow => ({ key: l.members.join(), group, label: l.members.join(", "), sub: `${Math.round(l.min)} minutes`, points: [{ name: "Above or below expectation", value: l.synergy_residual }] });
    const rows = [...a.top.slice(0, 5).map(row("Furthest above expectation")), ...a.bottom.slice(0, 5).map(row("Furthest below expectation"))];
    return { title: `The extremes run from ${signed(a.bottom[0].synergy_residual)} to ${signed(a.top[0].synergy_residual)} points per 48 minutes`, axisLabel: "Points per 48 minutes, lineup result minus the sum of its players' own on/off numbers", rows, format: points, signed: true, caption: `The five highest and five lowest of ${count(a.n_qualified)} five-man lineups, ${a.season}. They are the extremes of a small-sample list, so expect them to shrink with more minutes. The file has no interval.` };
  },
  market_favorite_longshot: (a) => {
    const rows = Object.entries(a.sports as R).flatMap(([sport, s]) => (s.buckets as R[]).map((b): ChartRow => ({ key: `${sport}-${b.lo}`, group: `${sportName(sport)}, ${count(s.n_total)} favorites`, label: `Price ${Math.round(b.lo * 100)}% to ${Math.round(b.hi * 100)}%`, sub: `${count(b.n)} ${sport === "mlb" ? "games" : "matches"}`, points: [{ name: "Happened minus price", value: 100 * b.gap }], ci: [100 * (b.wilson_lo - b.impl), 100 * (b.wilson_hi - b.impl)] })));
    const clear = rows.filter((r) => r.ci![0] > 0 || r.ci![1] < 0).length;
    return { title: `In ${clear} of ${rows.length} price groups, the 95% interval for the gap leaves out zero`, axisLabel: "How often the favorite won minus the chance in the price (percentage points)", rows, format: points, signed: true, ends: ["won less often than priced", "won more often"], caption: `One row per group of closing prices for the favorite. ${rows.length} intervals are shown together, so one can leave out zero by chance.` };
  },
  mlb_descriptive_leaderboards: (a) => {
    const c = a.catcher_ooz; // top and bottom both run from high to low
    const row = (group: string) => (p: R): ChartRow => ({ key: `${group}-${p.name}`, group, label: p.name, sub: `${count(p.n_ooz_called)} pitches`, points: [{ name: "Strike rate", value: 100 * p.ooz_strike_rate }] });
    return { title: `Out-of-zone strike rate runs from ${percent(100 * c.bottom.at(-1).ooz_strike_rate)} to ${percent(100 * c.top[0].ooz_strike_rate)} among ${count(c.n_qualified)} catchers`, axisLabel: "Pitches outside the zone that became strikes (%)", rows: [...c.top.slice(0, 5).map(row("Highest five")), ...c.bottom.slice(-5).map(row("Lowest five"))], format: percent, caption: "Called and swinging strikes on pitches outside the strike zone. This is not a catcher-framing measure: the pitcher, the batter and the umpire are not separated out. The file has no interval." };
  },
  mlb_shrinkage: (a) => {
    const g = (a.groups as R[]).find((x) => x.key === "catcher_ooz")!;
    const rows = (g.biggest_regressors as R[]).slice(0, 8).map((p): ChartRow => ({ key: `${p.name}-${p.n}`, label: p.name, sub: `${count(p.n)} pitches`, points: [{ name: "Raw", value: 100 * p.raw_rate, tone: "third" }, { name: "After shrinkage", value: 100 * p.shrunk_rate }] }));
    return { title: `Shrinkage pulls these catchers toward the group average of ${percent(100 * g.pooled_mean)}`, axisLabel: "Out-of-zone strike rate (%)", rows, format: percent, caption: `The ${rows.length} catchers whose rate moves most, of ${count(g.n_entities)}. Fewer pitches mean a longer pull. Shrinkage steadies a small-sample rate; it does not show who is better.` };
  },
  murphy_decomposition: (a) => {
    const rows = Object.entries(a.sports as R).map(([sport, s]): ChartRow => ({ key: sport, label: sportName(sport), sub: `${count(s.n_rows)} readings`, points: [{ name: "Model", value: s.model_prob.brier }, { name: "Market", value: s.market_prob.brier, tone: "market" }] }));
    const ahead = rows.filter((r) => r.points[1].value < r.points[0].value).length;
    return { title: `The market's in-game score is lower, so better, in ${ahead} of ${rows.length} sports`, axisLabel: "Brier score, in-game forecasts (lower is better)", rows, caption: "Readings from one game are close to copies of each other, so the reading count overstates the evidence. The sports have different games and outcomes: compare model with market inside a row, not one row with another." };
  },
  league_parity_index: (a) => ({
    title: `By the Gini coefficient, wins were spread most evenly in ${lowestSeason(a, "win_share_gini")}`,
    axisLabel: "Concentration of wins, Gini coefficient (0 means every team won equally often)",
    rows: (a.seasons as R[]).map((s) => ({ key: s.season, label: s.season, sub: `${count(s.n_games)} games${s.looks_partial_vs_full_season ? ", part of a season" : ""}`, points: [{ name: "Concentration of wins", value: s.win_share_gini }] })),
    format: (v) => v.toFixed(3), caption: `Other measures can order the seasons differently: the standard deviation of win rates is lowest in ${lowestSeason(a, "win_pct_stdev")}, and the Herfindahl index of win shares is lowest in ${lowestSeason(a, "win_share_hhi")}. ${a.seasons.length} seasons are too few to call a trend, and a part season is not directly comparable with a full one. The file has no interval.`,
  }),
  nba_momentum_tested: (a) => {
    const names: Record<string, string> = { b2b_rest_penalty: "No rest day, against at least one", three_in_four_fatigue: "Third game in four nights, against other games" };
    const rows = claimsOf(a).filter((c) => names[c.hypothesis]).map((c): ChartRow => ({ key: c.hypothesis, label: names[c.hypothesis], sub: `${count(c.n)} team-games`, points: [{ name: "Difference in margin", value: c.effect }] }));
    return { title: `On short rest, teams' average margin was ${rows.map((r) => Math.abs(r.points[0].value).toFixed(2)).join(" and ")} points lower`, axisLabel: "Difference in average scoring margin (points)", rows, format: points, signed: true, caption: "The only two results of this set measured in the same unit; the others are in the tables. The two groups of games overlap, so the two effects cannot be added. The file has no interval." };
  },
  nba_q4_shift: (a) => {
    const row = (group: string) => (p: R): ChartRow => ({ key: p.player_name, group, label: p.player_name, sub: `${count(p.q4_games)} games`, points: [{ name: "Quarters 1 to 3", value: p.q13_pts_per36, tone: "third" }, { name: "Quarter 4", value: p.q4_pts_per36 }] });
    const s = a.pts_shift;
    return { title: `The largest rise is ${signed(s.top_risers[0].shift)} points per 36 minutes, the largest fall ${signed(s.top_fallers[0].shift)}`, axisLabel: "Points per 36 minutes", rows: [...s.top_risers.slice(0, 5).map(row("Largest rises")), ...s.top_fallers.slice(0, 5).map(row("Largest falls"))], format: (v) => v.toFixed(1), caption: "The most extreme players of a long list, on few fourth-quarter minutes each, so part of every gap is chance. The file has no interval." };
  },
  novel_line_half_life: (a) => {
    const rows = [...(a.results as R[])].sort((x, y) => y.final_hour_movement_share - x.final_hour_movement_share).map((r): ChartRow => ({ key: r.sport, label: sportName(r.sport), sub: `${count(r.n_move_pairs)} price pairs, ${r.observation_window.days} days`, points: [{ name: "Share in the last hour", value: 100 * r.final_hour_movement_share }] }));
    return { title: `${rows[0].label} has the largest share of its pregame movement in the last hour: ${percent(rows[0].points[0].value)}`, axisLabel: "Pregame price movement that falls in the last hour before the start (%)", rows, format: percent, caption: `Prices collected between ${a.observation_window.start} and ${a.observation_window.end}; the days covered differ by sport and are printed under each name. Every small move counts, back and forth included, so this measures activity, not how far a price ended up from where it began. The file has no interval.` };
  },
  rim_deterrence: (a) => {
    const s = a.seasons[0];
    return { title: `Opponents took a smaller share of their shots at the rim with these ${s.season} players on the court`, axisLabel: "Opponent shots taken at the rim (%)", rows: (s.leaders as R[]).slice(0, 8).map((p): ChartRow => ({ key: p.player_name, label: p.player_name, sub: `${count(Math.round(p.min_on))} minutes on`, points: [{ name: "Player on", value: 100 * p.rim_share_allowed_on }, { name: "Player off", value: 100 * p.rim_share_allowed_off, tone: "third" }] })), format: percent, caption: `The first eight of ${count(s.n_qualified)} players with at least ${count(s.min_on_floor)} minutes, chosen because their gap is largest. Teammates and opponents are not controlled for. The file has no interval.` };
  },
  soccer_home_advantage: (a) => {
    const rows = (a.by_era as R[]).map((e): ChartRow => ({ key: e.era, label: e.era, sub: `${count(e.n_true_home)} home, ${count(e.n_neutral)} neutral`, points: [{ name: "At home", value: e.true_home_goal_diff }, { name: "Neutral venue", value: e.neutral_goal_diff, tone: "third" }] }));
    const larger = rows.filter((r) => r.points[0].value > r.points[1].value).length;
    return { title: `The first-named team's goal difference is larger at home than at a neutral venue in ${larger} of ${rows.length} periods`, axisLabel: "Average goals for the first-named team minus goals against it", rows, format: points, signed: true, caption: "Matches were not given to venues at random: neutral matches are often tournament matches between other kinds of teams, so the gap between the two marks is not the effect of the venue alone. The file has no interval." };
  },
  tennis_grain_and_myths: (a) => {
    const names: Record<string, string> = { altitude_effect_on_serve_ace_rate: "All years", altitude_effect_on_serve_ace_rate__replication_years_2015_2020: "2015 to 2020", altitude_effect_on_serve_ace_rate__replication_years_2021_2025: "2021 to 2025" };
    const rows = claimsOf(a).filter((c) => names[c.hypothesis]).map((c): ChartRow => ({ key: c.hypothesis, label: names[c.hypothesis], sub: `n = ${count(c.n)}`, points: [{ name: "Difference in ace rate", value: 100 * c.effect }] }));
    return { title: `Aces were rarer at venues 500 m or higher in ${rows.filter((r) => r.points[0].value < 0).length} of ${rows.length} rows`, axisLabel: "Ace rate at 500 m or higher minus below 500 m (percentage points)", rows, format: points, signed: true, caption: "The three results of this set that share one unit; the others are in the tables. The two later rows are parts of the first, not new data. The gap is not adjusted for court surface or for which players took part. The file has no interval." };
  },
  xsport_structure: (a) => {
    const nba = a.sports?.nba, groups = nba?.favorite_longshot;
    if (!groups) return null;
    const names: Record<string, string> = { "favorite_ge_0.60": "Favorites, priced at 60% or more", "longshot_le_0.40": "Long shots, priced at 40% or less" };
    const rows = Object.entries(names).map(([key, label]): ChartRow => ({ key, label, sub: `${count(groups[key].n_ticks)} price readings`, points: [{ name: "Average price", value: 100 * groups[key].mean_market_prob, tone: "market" }, { name: "Share that won", value: 100 * groups[key].mean_outcome, tone: "third" }] }));
    const gaps = rows.map((r) => Math.abs(r.points[1].value - r.points[0].value).toFixed(1));
    const buzzer = String(a.verdict ?? "").split(". ").find((sentence) => sentence.includes("final buzzer"))?.replace(/\.?$/, ".") ?? "";
    return { title: `NBA prices and results differ by ${gaps[0]} percentage points for favorites and ${gaps[1]} for long shots`, axisLabel: "Average price beside the share of readings whose team won (%)", rows, format: (v) => `${v.toFixed(2)}%`, caption: `${count(nba.n_games_total)} NBA games, averaged over price readings, not games, so one game counts many times. ${buzzer} The game counts inside the two groups are left out because they add up price bins and exceed the number of games. The file has no interval.` };
  },
  dossier_completeness: (a) => {
    if (!a.category_fill_rate) return null;
    const rows = Object.entries(a.category_fill_rate as Record<string, number>).sort((x, y) => y[1] - x[1]).map(([key, share]): ChartRow => ({ key, group: share >= 0.5 ? "Filled for at least half of the players" : "Filled for fewer than half", label: categoryName(key), points: [{ name: "Share of player files", value: 100 * share }] }));
    const first = rows[0], last = rows[rows.length - 1];
    return { title: `${first.label} is filled in ${percent(first.points[0].value)} of player files, ${last.label.toLowerCase()} in ${percent(last.points[0].value)}`, axisLabel: "Player files with the category filled in (%)", rows, format: percent, caption: `${rows.length} categories in ${count(a.dossiers_count)} NBA player files. Filled does not mean correct.` };
  },
  schedule_density: (a) => {
    if (!a.per36_deltas) return null;
    const names: Record<string, string> = { b2b: "Second day of a back-to-back", "3in4": "3 or more games in 4 days", "4in6": "4 or more games in 6 days" };
    const rows = Object.entries(names).map(([key, label]): ChartRow => ({ key, label, sub: `${count(a.per36_deltas[key].n_player_games)} player-games`, points: [{ name: "Difference from rested games", value: a.per36_deltas[key].pts_per36_delta_vs_rested }] }));
    const values = rows.map((r) => r.points[0].value);
    return { title: `Points per 36 minutes differ from rested games by ${signed(Math.min(...values), 3)} to ${signed(Math.max(...values), 3)}`, axisLabel: "Difference in points per 36 minutes", rows, format: (v) => v.toFixed(3), signed: true, ends: ["fewer than rested", "more than rested"], caption: `Rested means games in none of the three groups: ${count(a.input_coverage.rested_player_games)} player-games, ${a.rested_baseline_per36.pts_per36.toFixed(2)} points per 36 minutes. Seasons ${a.input_coverage.seasons.join(", ")}. The three classes overlap, so do not add them; no adjustment for roster, opponent or venue; no interval.` };
  },
  micro_absorption: (a) => {
    const nba = a.sports?.nba;
    if (!nba?.move_by_bucket || !a.buckets_minutes) return null;
    const rows = (a.buckets_minutes as R[]).map(({ label }): ChartRow => ({ key: label, label: TIME_LEFT[label] ?? label, sub: `${count(nba.move_by_bucket[label].n)} pairs of readings`, points: [{ name: "Average move", value: 100 * nba.move_by_bucket[label].mean_abs_move }] }));
    const most = [...rows].sort((x, y) => y.points[0].value - x.points[0].value)[0];
    const inWords = most.label.charAt(0).toLowerCase() + most.label.slice(1);
    return { title: `NBA prices moved most ${inWords}: ${most.points[0].value.toFixed(3)} percentage points between two readings on average`, axisLabel: "Average move between two readings in a row (percentage points)", rows, format: (v) => v.toFixed(3), caption: `${count(nba.n_series_used)} NBA price series, ${nba.observation_window.start} to ${nba.observation_window.end}. Up and down moves both count, so this is activity, not direction. Time between readings differs, so do not compare sports; the file does not give that time for each window here, which can explain part of the difference. It has no interval.` };
  },
  verdict_flip_anatomy: (a) => {
    const names: Record<string, string> = { verified: "Held in a test", null: "No effect found", not_testable: "Could not be tested", retracted: "Withdrawn", provisional: "Not settled" };
    const rows = Object.entries(names).map(([key, label]): ChartRow => ({ key, label, points: [{ name: "Families of ideas", value: a.summary[key] }] })).sort((x, y) => y.points[0].value - x.points[0].value);
    return { title: `${count(a.summary.null)} of ${count(a.summary.n_families)} families of ideas stand as "no effect found"`, axisLabel: "Families of ideas, by the verdict that stands today", rows, format: count, caption: "Halves, seasons and repeats of one idea can be separate families, so these are not counts of independent findings." };
  },
};

/** The chart for a source, or null when it has none (withdrawn sources are left out on purpose). */
export function moduleChart(artifactId: string, artifact: R | null | undefined): Chart | null {
  return artifact && CHARTS[artifactId] ? CHARTS[artifactId](artifact) : null;
}

export const CHARTED_MODULES = Object.keys(CHARTS);
