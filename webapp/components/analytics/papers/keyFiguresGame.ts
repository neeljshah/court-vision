// keyFiguresGame.ts -- key figures of the papers on games, players and teams, by slug. DATA module.
// Every value, sample size and count is read from the named files at build time
// (public/data/showcase/<file>.json); the words here carry no result (PaperKeyFigure.test.tsx).
import { countClassLabel, pitchName } from "@/components/analytics/pitchLabels";
import { gamesN, n0, rowsN, total, type KeyFigureSpec, type R } from "./keyFigureTypes";

const range = (b: R) => { const r = [...b.top, ...b.bottom].map((x: R) => x.ooz_strike_rate); return [Math.max(...r), Math.min(...r)]; };
const BOX: Record<string, string> = {
  pts: "Points", reb: "Rebounds", ast: "Assists", stl: "Steals", blk: "Blocks", tov: "Turnovers", pf: "Personal fouls",
};
const REST: Record<string, string> = {
  "away +2 or more": "Visitor rested 2 or more days longer", "away +1": "Visitor rested 1 day longer", equal: "Equal rest",
  "home +1": "Home rested 1 day longer", "home +2 or more": "Home rested 2 or more days longer",
};

export const GAME_FIGURES: Record<string, KeyFigureSpec> = {
  "age-and-production-lightly": {
    files: ["aging_curve_lite", "player_metric_landscape"],
    title: "The seasons were there; a column with player ages was not",
    unit: "how many the scan found", format: "count",
    rows: a => [{ label: "Seasons of box scores", value: a.n_seasons }, { label: "Columns with age or birthdate", value: a.age_source_found ? 1 : 0 }],
    sample: (_, l) => `${n0(l.coverage.rows)} player-game rows, ${n0(l.coverage.unique_players)} players, ${gamesN(l.coverage.unique_games)}`,
    limit: "The scan covered one folder, so an age column could exist elsewhere.",
  },
  "catchers-umpires-and-hard-contact-mlb": {
    files: ["mlb_descriptive_leaderboards"],
    title: "Catchers are spread further apart than umpires on the same recorded rate",
    unit: "share of out-of-zone pitches recorded as a strike by call or swing", format: "percent",
    rows: a => ([["Catchers", a.catcher_ooz], ["Umpires", a.umpire_ooz]] as const).flatMap(([who, b]) => {
      const [hi, lo] = range(b);
      return [{ label: `${who}, highest listed`, value: hi }, { label: `${who}, lowest listed`, value: lo }];
    }),
    sample: a => `${a.catcher_ooz.n_qualified} catchers and ${a.umpire_ooz.n_qualified} umpires, seasons ${String(a.observation_window.seasons).replace("_", " and ")}`,
    limit: "Swings are most of this rate, so it does not measure framing or a strike zone.",
  },
  "comebacks-by-deficit-and-time": {
    files: ["comeback_atlas"],
    title: "The larger the deficit, the rarer the comeback",
    unit: "how often the home team won after trailing with 12 to 24 minutes left", format: "percent",
    rows: a => a.cells.filter((c: R) => c.time_band === "rem_12_24" && c.lead_band.startsWith("lead_-")).map((c: R) => {
      const [lo, hi] = c.lead_band.slice(6).split("_").map(Number);
      return { label: hi === 99 ? `Behind by ${lo} or more` : `Behind by ${lo} to ${hi}`, value: c.outcome_rate, n: gamesN(c.n_games) };
    }),
    sample: a => `${n0(total(a.cells.filter((c: R) => c.time_band === "rem_12_24" && c.lead_band.startsWith("lead_-")).map((c: R) => c.n_ticks)))} recorded moments; one game can sit in several bands`,
    limit: "Rates are weighted by recorded moments, not by games.",
  },
  "count-state-and-next-pitch-mlb": {
    files: ["mlb_count_leverage"],
    title: "Four-seam fastballs are most common on three-ball counts",
    unit: "four-seam fastballs as a percent of pitches thrown in that count", format: "points",
    rows: a => ["ahead", "even", "behind", "two_strike", "three_ball"].map(id => {
      const c = a.by_leverage_class.find((x: R) => x.class === id);
      return { label: countClassLabel(id), value: c.pitch_mix_top.find((x: R) => x.pitch_type === "FF").pct, n: `${n0(c.pitch_type_n)} pitches` };
    }),
    sample: a => `${n0(a.n_pitches_total)} pitches`,
    limit: "Two-strike and three-ball counts overlap the other groups, and all pitchers are pooled.",
  },
  "form-curves-and-consistency-nba": {
    files: ["nba_form_curves"],
    title: "A few players changed a great deal between their first and last ten-game window",
    unit: "change in a per-36-minute box-score composite", format: "signed",
    rows: a => [...a.top_movers_risers.slice(0, 4), ...a.top_movers_fallers.slice(0, 4)].map((p: R) => ({ label: p.player_name, value: p.delta, n: gamesN(p.n_qual_games) })),
    sample: a => `${n0(a.input_coverage.movers_eligible)} eligible players, ${n0(a.input_coverage.pooled_windows)} windows`,
    limit: "The four largest rises and falls are shown; the players were picked because their change was large, so part of each change can be selection.",
  },
  "halftime-margins-and-the-second-half-nba": {
    files: ["ctx_team_states"],
    title: "Teams ahead at halftime also won the second half on average, but by little",
    unit: "average second-half margin, in points", format: "signed",
    rows: a => [
      { label: "Led at halftime", value: a.league_mean_reversion.mean_2h_margin_when_led_at_half, n: `${a.league_mean_reversion.n_led} team-games` },
      { label: "Trailed at halftime", value: a.league_mean_reversion.mean_2h_margin_when_trailed_at_half, n: `${a.league_mean_reversion.n_trailed} team-games` },
    ],
    sample: a => gamesN(a.n_games),
    limit: "The two bars are mirror images of the same games, and the sample is too small to establish the pattern.",
  },
  "home-and-away-taken-apart": {
    files: ["home_away_anatomy"],
    title: "Home and away averages differ by a few percent at most",
    unit: "home average minus away average, as a percent of the away average", format: "signed",
    rows: a => Object.keys(BOX).map(k => ({ label: BOX[k], value: a.pooled.league_deltas[k].rel_delta_pct })).sort((x, y) => y.value - x.value),
    sample: a => `${n0(a.input_coverage.rows_valid)} player-games over ${a.input_coverage.seasons_with_venue_flag.length} NBA seasons`,
    limit: "Nothing is adjusted for minutes, pace, opponent or rest.",
  },
  "how-unequal-are-the-leagues": {
    files: ["league_parity_index"],
    title: "By the Gini coefficient, wins were a little less evenly spread in each later season",
    unit: "Gini of win shares; zero means every team won equally often", format: "score",
    rows: a => a.seasons.map((s: R) => ({ label: s.season, value: s.win_share_gini, n: gamesN(s.n_games) })),
    sample: a => `${gamesN(a.input_coverage.games_total)}, NBA only`,
    limit: "Three seasons, the last one with games missing from the source.",
  },
  "lasting-leads-mlb-soccer": {
    files: ["blowout_dynamics"],
    title: "In most of the baseball games recorded, the margin reached two runs and stayed there",
    unit: "share of all games in which the margin reached that size and stayed there to the last recorded score", format: "percent",
    rows: a => [
      ...a.sports.mlb.thresholds.map((t: R) => ({ label: `Baseball, ${t.threshold} runs`, value: t.decided_frac_of_games, n: `${t.n_games_decided} of ${gamesN(t.n_games_total)}` })),
      ...a.sports.soccer_intl.thresholds.filter((t: R) => t.n_games_decided >= a.floors.min_games_per_threshold)
        .map((t: R) => ({ label: `Soccer, ${t.threshold} goal`, value: t.decided_frac_of_games, n: `${t.n_games_decided} of ${gamesN(t.n_games_total)}` })),
    ],
    sample: a => `${gamesN(a.sports.mlb.n_games_usable)} of baseball and ${a.sports.soccer_intl.n_games_usable} of international soccer`,
    limit: "A lead that was lost again does not count, and soccer margins above one goal are left out because too few games had one.",
  },
  "lineups-on-off-and-the-active-missed-proxy": {
    files: ["on_off_showcase"],
    title: "The five largest on/off gaps belong mostly to different players from one season to the next",
    unit: "team points per 48 minutes with the player on court, minus the same with him off", format: "signed",
    rows: a => Object.keys(a.seasons).sort().flatMap(s => a.seasons[s].top_15.slice(0, 5).map((p: R) => ({ label: `${s.replace("_", "-").slice(2)} ${p.player_name}`, value: p.net_rating_delta, n: `${n0(Math.round(p.min_on))} minutes` }))),
    sample: a => Object.keys(a.seasons).sort().map(s => `${a.seasons[s].n_ranked} players ranked in ${s.replace("_", "-")}`).join("; "),
    limit: "Teammates and opponents are mixed into every gap, so it is not one player's effect.",
  },
  "nba-rest-asymmetry": {
    files: ["novel_rest_asymmetry"],
    title: "Home teams won more often the better rested they were than the visitor",
    unit: "how often the home team won, with a 95 percent interval", format: "percent",
    rows: a => a.panels.rest_differential.cells.map((c: R) => ({ label: REST[c.cell] ?? c.cell, value: c.home_win_frequency, n: gamesN(c.n_games), ci: c.ci95 })),
    sample: a => gamesN(a.panels.rest_differential.n_games),
    limit: "Only the longest home rest advantage separates from equal rest, and the pattern is close to absent in the latest season.",
  },
  "pace-star-removal-and-momentum-nba": {
    files: ["cf_pace_variance", "cf_star_removal"],
    title: "In these two models, losing a top player moves the win chance far more than pace does",
    unit: "change in modeled win probability", format: "score",
    rows: (p, s) => {
      const d = s.teams.map((t: R) => t.delta_winprob).sort((x: number, y: number) => x - y);
      const mid = (d[Math.floor((d.length - 1) / 2)] + d[Math.ceil((d.length - 1) / 2)]) / 2;
      const strong = p.curves.find((c: R) => c.fav_strength_at_ref_pace === 0.7);
      return [
        { label: "Slowest to fastest pace, for one favorite", value: strong.upset_swing_slow_minus_fast },
        { label: "Top player removed, smallest change", value: d[0] },
        { label: "Top player removed, middle team", value: mid },
        { label: "Top player removed, largest change", value: d[d.length - 1] },
      ];
    },
    sample: (p, s) => `${s.n_teams} NBA teams; pace taken from ${n0(p.data_params.pace_n)} team-games`,
    limit: "Both are outputs of simple models with stated assumptions, not measured effects.",
  },
  "pitch-velocity-shape-by-type": {
    files: ["statcast_showcase"],
    title: "Changeups and curveballs are spread over a wider range of speeds than four-seam fastballs",
    unit: "miles per hour between the 10th and the 90th percentile of release speed", format: "points",
    rows: a => a.velo_percentiles_by_pitch_type.slice(0, 9).map((p: R) => ({ label: pitchName(p.pitch_type), value: p.p90 - p.p10, n: `${n0(p.n)} pitches` })),
    sample: a => `${n0(a.n_pitches)} pitches; the nine most thrown types with a published speed are shown`,
    limit: "All pitchers are pooled, so a wide range can mean many different pitchers rather than one varied one.",
  },
  "rest-load-and-outcomes-nba": {
    files: ["mechanism_ledger_export"],
    title: "Teams on no rest had a lower average scoring margin in both recorded runs",
    unit: "average margin on no rest minus average margin on at least one day of rest, in points", format: "signed",
    rows: a => a.by_sport.basketball_nba.mechanisms.filter((m: R) => m.mechanism === "b2b_rest_penalty")
      .map((m: R, i: number) => ({ label: `Recorded run ${i + 1}`, value: m.effect, n: `${n0(Number(/\bn=(\d+)/.exec(m.evidence)?.[1]))} team-games` })),
    sample: a => `Both runs carry the same corpus tag in the record (${String(a.by_sport.basketball_nba.mechanisms.find((m: R) => m.mechanism === "b2b_rest_penalty").corpus).replace("player_boxscores_", "NBA box scores ").replace(/(\d{4})_(\d\d)(?!\d)/g, "$1-$2").replace(/_/g, " and ")}); the seasons in the second, larger run were not checked`,
    limit: "The record does not say how far the two runs share the same rows, so the second is not an independent check, and no cause is shown.",
  },
  "sample-size-and-rate-leaderboards-mlb": {
    files: ["mlb_shrinkage"],
    title: "The highest recorded rate, built on few chances, gives way once every rate is pulled toward the average",
    unit: "on-base rate against left-handed pitching, before and after the adjustment", format: "percent",
    rows: a => [...a.groups.find((g: R) => g.key === "platoon_vs_lhp").top_by_shrunk].sort((x: R, y: R) => y.raw_rate - x.raw_rate).slice(0, 4)
      .flatMap((p: R) => [{ label: `${p.name}, recorded`, value: p.raw_rate, n: `${p.n} chances` }, { label: `${p.name}, adjusted`, value: p.shrunk_rate }]),
    sample: a => `${a.groups.find((g: R) => g.key === "platoon_vs_lhp").n_entities} hitters, seasons ${String(a.observation_window.seasons).replace("_", " and ")}`,
    limit: "The average is estimated from the same players, and nothing here forecasts a later rate.",
  },
  "starter-rest-and-the-reference-forecast-mlb": {
    files: ["novel_starter_rest_absorption"],
    title: "Teams won about half their games whatever the starting pitcher's rest",
    unit: "how often the starter's team won, with a 95 percent interval", format: "percent",
    rows: a => a.panels.rest_buckets.cells.map((c: R) => ({ label: `${c.cell} days of rest`, value: c.win_frequency, n: `${n0(c.n_starts)} starts`, ci: c.ci95 })),
    sample: a => `${n0(a.panels.rest_buckets.n_starts)} team-starts`,
    limit: "Short rest is rare in this data, so a small penalty would not show.",
  },
  "surface-transfer-and-form-stability": {
    files: ["tennis_surface_transfer"],
    title: "The typical clay-to-hard gap is small; the spread between players is wide",
    unit: "win rate on clay minus win rate on hard courts, men's tour careers", format: "signed",
    rows: a => { const d = a.combos.atp_career.clay_hard_gap.distribution; return [
      { label: "10th percentile player", value: d.p10 }, { label: "Middle player", value: d.p50 }, { label: "90th percentile player", value: d.p90 },
    ]; },
    sample: a => `${a.combos.atp_career.clay_hard_gap.n_qualifying} of ${n0(a.combos.atp_career.n_players_in_snapshot)} players had enough matches on both surfaces`,
    limit: "Opponent strength is not controlled, and small samples widen the spread.",
  },
};
