// findingNumbers.ts -- the comparison behind each finding in one line for its card on the findings
// index. Every figure is read from the finding's own data file (spec.artifactId) at build time.
import { claims, fmt, type R } from "./findingSpecHelpers";

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const points = (v: number) => `${v > 0 ? "+" : ""}${(v * 100).toFixed(1)}`;
const year = (d: string) => d.slice(0, 4);
const list = (xs: string[]) => `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
const claim = (a: R, id: string) => claims(a).find((c) => c.hypothesis === id)!;
const SPORT: Record<string, string> = { mlb: "MLB", nba: "NBA", wnba: "WNBA", tennis: "tennis", soccer_intl: "international soccer" };

export const FINDING_NUMBERS: Record<string, (a: R) => string> = {
  "bookmaker-accuracy": (a) => ([["tennis", "tennis match winner"], ["soccer", "soccer over/under 2.5 goals"]] as const).map(([key, name]) => {
    const s = a.sports[key], scores = (s.books as R[]).map((b) => b.brier as number);
    return `${fmt(s.n_shared)} matches, ${name}: Brier score ${Math.min(...scores).toFixed(4)} to ${Math.max(...scores).toFixed(4)} across ${scores.length} sources.`;
  }).join(" ") + " Lower is better; the two sports are different questions.",
  "effective-sample-size": (a) => `In the old samples, a row and the next one in the same game correlate at ${list((a.corpora as R[]).map((c) => `${c.rho_model.toFixed(2)} in ${SPORT[c.sport]}`))} (model error).`,
  "favorite-longshot": (a) => `Observed minus implied win rate, from the closest prices to the strongest favorites, in percentage points: tennis ${(a.sports.tennis.buckets as R[]).map((b) => points(b.gap)).join(", ")}; MLB ${(a.sports.mlb.buckets as R[]).map((b) => points(b.gap)).join(", ")}.`,
  "forecast-life": (a) => `Hours before the start by which half the movement was complete: ${list((a.results as R[]).map((r) => `${SPORT[r.sport]} ${String(r.half_life_label).replace(">", "more than ")}`))}.`,
  "ingame-join-integrity": (a) => `${fmt(a.per_sport.mlb.mixed_files)} of ${fmt(a.per_sport.mlb.files)} MLB files held more than one game, and ${fmt(a.per_sport.mlb.mismatched_ticks)} of ${fmt(a.per_sport.mlb.ticks)} rows carried another game's result.`,
  "league-parity": (a) => `Concentration of wins (0 means every team won equally often): ${list((a.seasons as R[]).map((s) => `${s.win_share_gini.toFixed(3)} in ${s.season}`))}.`,
  "lineup-synergy": (a) => `The listed extremes: ${points(a.top[0].synergy_residual / 100)} points per 48 minutes against expectation in ${fmt(Math.round(a.top[0].min))} minutes, and ${points(a.bottom[0].synergy_residual / 100)} in ${fmt(Math.round(a.bottom[0].min))} minutes.`,
  "mlb-leaderboards": (a) => `Out-of-zone strike rate among ${fmt(a.catcher_ooz.n_qualified)} catchers runs from ${pct(a.catcher_ooz.bottom.at(-1).ooz_strike_rate)} (${a.catcher_ooz.bottom.at(-1).name}) to ${pct(a.catcher_ooz.top[0].ooz_strike_rate)} (${a.catcher_ooz.top[0].name}).`,
  "nba-momentum": (a) => {
    const team = claim(a, "b2b_rest_penalty"), shooting = claim(a, "player_b2b_scoring_dip");
    return `Zero days of rest against at least one: average scoring margin ${team.effect.toFixed(2)} points over ${fmt(team.n)} team-games (passed the test); shooting efficiency ${points(shooting.effect)} percentage points over ${fmt(shooting.n)} player-games (did not pass).`;
  },
  "q4-shift": (a) => {
    const up = a.pts_shift.top_risers[0], down = a.pts_shift.top_fallers[0];
    const line = (p: R) => `${p.player_name} ${p.q13_pts_per36.toFixed(1)} to ${p.q4_pts_per36.toFixed(1)} (${fmt(p.q4_games)} games)`;
    return `Points per 36 minutes, first three quarters to the fourth, largest rise and fall: ${line(up)}; ${line(down)}.`;
  },
  reliability: (a) => ([["mlb", "MLB"], ["soccer_intl", "International soccer"]] as const).map(([key, name]) => {
    const { model_prob: m, market_prob: k } = a.sports[key];
    return `${name}: Brier score ${m.brier.toFixed(4)} for the model, ${k.brier.toFixed(4)} for the market.`;
  }).join(" ") + " Lower is better.",
  "rim-deterrence": (a) => {
    const top = a.seasons[0].leaders[0];
    return `First on the ${a.seasons[0].season} list: with ${top.player_name} on the court opponents took ${pct(top.rim_share_allowed_on)} of their shots at the rim, against ${pct(top.rim_share_allowed_off)} with him off (${fmt(top.min_on)} minutes on).`;
  },
  shrinkage: (a) => {
    const g = (a.groups as R[]).find((x) => x.key === "catcher_ooz")!, c = g.biggest_regressors[0];
    return `Out-of-zone strike rate, the catcher who moves most: ${c.name}, ${pct(c.raw_rate)} raw on ${fmt(c.n)} pitches outside the zone, ${pct(c.shrunk_rate)} after shrinkage. The group average is ${pct(g.pooled_mean)}.`;
  },
  "soccer-home-advantage": (a) => `From ${year(a.observation_window.first_date)} to ${year(a.observation_window.last_date)}, the designated home team won ${(a.venue.true_home.home_win_rate * 100).toFixed(2)}% of ${fmt(a.venue.true_home.n)} matches at home and ${(a.venue.neutral.home_win_rate * 100).toFixed(2)}% of ${fmt(a.venue.neutral.n)} at neutral venues. Venues were not assigned at random.`,
  tennis: (a) => {
    const point = claim(a, "point_to_point_momentum"), hold = claim(a, "post_break_hold_rate");
    return `Raw gap in the server's win rate after winning a point rather than losing it: ${points(point.effect)} percentage points over ${fmt(point.n)} points played. In the hold rate after breaking serve: ${points(hold.effect)} over ${fmt(hold.n)} games, a null result.`;
  },
  "verdict-flips": (a) => `${fmt(a.flips.length)} of ${fmt(a.summary.n_families)} claim families have runs that disagree. ${fmt(a.summary.null)} families stand as null today.`,
};
