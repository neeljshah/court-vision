// keyFiguresForecast.ts -- key figures of the papers on forecasts and testing, by slug. DATA module.
// Every value, sample size and count is read from the named files at build time
// (public/data/showcase/<file>.json); the words here carry no result (PaperKeyFigure.test.tsx).
import { gamesN, n0, rowsN, total, type KeyFigureSpec, type R } from "./keyFigureTypes";

const SPORT: Record<string, string> = { mlb: "Baseball", soccer_intl: "International soccer" };
const SIDES = [["model_prob", "model"], ["market_prob", "market"]] as const;
const inGame = (stability: R) => (["mlb", "soccer_intl"] as const)
  .map(s => `${SPORT[s]}: ${rowsN(stability.sports[s].n_rows)} from ${gamesN(stability.sports[s].n_games)}`).join("; ");
const SEGMENTS: Record<string, string> = { "early(inn1-3)": "Innings 1 to 3", "mid(inn4-6)": "Innings 4 to 6", "late(inn7+)": "Inning 7 on" };

export const FORECAST_FIGURES: Record<string, KeyFigureSpec> = {
  "brier-decomposition-reliability-resolution": {
    files: ["murphy_decomposition", "calibration_stability"],
    title: "The market scored better than the model in both sports",
    unit: "Brier score; lower is better", format: "score",
    rows: a => ["mlb", "soccer_intl"].flatMap(s => SIDES.map(([key, side]) => ({ label: `${SPORT[s]}, ${side}`, value: a.sports[s][key].brier, side }))),
    sample: (_, s) => inGame(s),
    limit: "Rows repeat within a game, and a soccer draw is scored as a half.",
  },
  "calibration-over-time-and-market-type": {
    files: ["calibration_over_time", "calibration_stability"],
    title: "The model's calibration error was larger than the market's in every month measured",
    unit: "expected calibration error; lower is better", format: "score",
    rows: a => ["mlb", "soccer_intl"].flatMap(s => Object.keys(a[s]).sort().flatMap(month => (["model", "market"] as const)
      .map(side => ({ label: `${SPORT[s]} ${month}, ${side}`, value: a[s][month][`${side}_ece`], n: rowsN(a[s][month].n), side })))),
    sample: (_, s) => inGame(s),
    limit: "Two months cannot show a trend, and no interval is published on the change.",
  },
  "calibration-reliability-by-sport-and-state": {
    files: ["calibration_stability"],
    title: "In baseball only the model has probability ranges that clearly miss; in soccer both sides do",
    unit: "share of probability ranges whose gap interval excludes zero; lower is better", format: "percent",
    rows: a => ["mlb", "soccer_intl"].flatMap(s => SIDES.map(([key, side]) => {
      const x = a.sports[s].sides[key];
      return { label: `${SPORT[s]}, ${side}`, value: x.n_significant_bins / x.n_eligible_bins, text: `${x.n_significant_bins} of ${x.n_eligible_bins}`, side };
    })),
    sample: inGame,
    limit: "The soccer sample is small, so it supports no verdict on the sport.",
  },
  "closing-reference-movement-measured": {
    files: ["novel_market_foresight_premium"],
    title: "The market price said more about the result than a simple score-only model at every baseball checkpoint",
    unit: "market foresight premium: the market's skill lead over a score-only model, per bit of uncertainty left", format: "score",
    rows: a => a.results.mlb.checkpoints.map((c: R) => ({ label: `Checkpoint ${c.checkpoint}`, value: c.mfp, n: rowsN(c.n) })),
    sample: a => `Baseball: ${rowsN(total(a.results.mlb.checkpoints.map((c: R) => c.n)))} across ${a.results.mlb.n_checkpoints} checkpoints`,
    limit: "The last checkpoint has very few rows, and a weak score-only model also raises this number.",
  },
  "how-accurate-is-the-reference-forecast": {
    files: ["bookmaker_accuracy"],
    title: "Closing prices from different sources score almost the same",
    unit: "Brier score; lower is better", format: "score",
    rows: a => ([["Tennis", a.sports.tennis], ["Soccer goals", a.sports.soccer]] as const).flatMap(([name, s]) => s.books.map((b: R) => ({ label: `${name}, ${b.book === "MarketAvg" ? "market average" : b.book}`, value: b.brier }))),
    sample: a => `${gamesN(a.sports.soccer.n_shared)} of soccer and ${n0(a.sports.tennis.n_shared)} tennis matches priced by all sources`,
    limit: "No interval is published on the gaps, so the sources are not ranked.",
  },
  "how-proposed-signals-survive-testing": {
    files: ["fwd_claim_scoreboard"],
    title: "Fewer than half of the idea families ended as verified",
    unit: "idea families, by their latest status", format: "count",
    rows: a => ([["verified", "Verified"], ["null", "No effect found"], ["not_testable", "Could not be tested"], ["retracted", "Withdrawn"], ["provisional", "Provisional"]] as const)
      .map(([k, label]) => ({ label, value: a.summary.by_status[k] })),
    sample: a => `${a.summary.n_families} idea families from ${a.n_ledger_rows} recorded test runs`,
    limit: "One dated copy of the record, and verified here means a local test, not a gain over the market.",
  },
  "how-to-read-a-courtvision-paper": {
    files: ["state_conditioned_calibration"],
    title: "The worked example: the model's calibration error is larger than the market's",
    unit: "calibration error weighted by rows; lower is better", format: "score",
    rows: a => (["model", "market"] as const).map(side => ({ label: `Baseball, ${side}`, value: a.sports.mlb[`${side}_ece_n_weighted`], side })),
    sample: a => `${rowsN(a.sports.mlb.n_records)} from ${a.sports.mlb.n_files} game files, less ${a.sports.mlb.n_skipped_no_state_field} rows with no inning`,
    limit: "One corpus, with no interval on either error.",
  },
  "repeated-observations-and-effective-support": {
    files: ["residual_autocorrelation"],
    title: "Thousands of rows come from far fewer games",
    unit: "the count of each, on one scale", format: "count",
    rows: a => ["mlb", "soccer_intl"].flatMap(s => [
      { label: `${SPORT[s]}, in-game rows`, value: a.sports[s].n_records }, { label: `${SPORT[s]}, game files`, value: a.sports[s].n_files },
    ]),
    sample: a => ["mlb", "soccer_intl"].map(s => `${SPORT[s]}: middle correlation between neighboring rows ${a.sports[s].model.median} over ${a.sports[s].model.n_games} usable series`).join("; "),
    limit: "Neither count is the number of independent observations; the game count is the safer one to read.",
  },
  "tennis-forecasts-held-to-the-reference": {
    files: ["tennis_showcase"],
    title: "The fuller pregame model scored better than the simple one in both held-out directions",
    unit: "Brier score on held-out match states; lower is better", format: "score",
    rows: a => ([["Tested on women's tour", "atp_train_wta_test"], ["Tested on men's tour", "wta_train_atp_test"]] as const).flatMap(([name, key]) => {
      const d: R = a.pregame_prior_cross_corpus.directions[key];
      return [{ label: `${name}, simple model`, value: d.brier_base, n: `${n0(d.n_test_states)} states` }, { label: `${name}, fuller model`, value: d.brier_prior }];
    }),
    sample: a => `${n0(total(Object.values(a.pregame_prior_cross_corpus.directions).map((d: R) => d.n_test_states)))} held-out states in all`,
    limit: "Both are my own models; neither is compared with the market.",
  },
  "the-graveyard-what-null-results-teach": {
    files: ["honesty_exhibit"],
    title: "Most recorded rows could not be tested, and among the rest no effect was the common outcome",
    unit: "recorded test rows, by outcome", format: "count",
    rows: a => ([["confirmed", "Confirmed in a local test"], ["null", "No effect found"], ["not_testable", "Could not be tested"], ["failed_replication", "Failed a repeat test"], ["other", "Other"]] as const)
      .map(([k, label]) => ({ label, value: total(a.sports.map((s: R) => s[k])) })),
    sample: a => `${n0(total(a.sports.map((s: R) => s.total)))} rows from ${a.sports.length} test records`,
    limit: "One automatic search supplies most of the rows, so this is not a rate for hand-made ideas.",
  },
  "what-carries-across-sports": {
    files: ["kernel_transfer"],
    title: "The model is the less reliable side in both sports that can be compared",
    unit: "reliability part of the Brier score; lower is better", format: "score",
    rows: a => a.rows.filter((r: R) => r.reliability_comparable).flatMap((r: R) => (["model", "market"] as const)
      .map(side => ({ label: `${SPORT[r.sport]}, ${side}`, value: r[`reliability_${side}`], n: rowsN(r.n), side }))),
    sample: a => `${a.rows.filter((r: R) => r.reliability_comparable).length} of ${a.n_rows} sport and market pairs can be compared`,
    limit: "Two sports are not a pattern, and draws make the soccer scale a rough one.",
  },
  "where-forecast-errors-live": {
    files: ["residual_anatomy"],
    title: "Near-even forecasts early in the game hold the largest share of baseball's error",
    unit: "share of all baseball forecast error, by inning group and forecast range", format: "percent",
    rows: a => { const s = a.sports.mlb.segments; const all = total(s.map((x: R) => x.total_abs_residual_mass));
      return [...s].sort((x: R, y: R) => y.total_abs_residual_mass - x.total_abs_residual_mass).slice(0, 6).map((x: R) => ({
        label: `${SEGMENTS[x.time_bucket] ?? x.time_bucket}, forecast ${x.prob_bucket.split("-").map((p: string) => `${Math.round(Number(p) * 100)}`).join(" to ")}%`,
        value: x.total_abs_residual_mass / all, n: rowsN(x.n) })); },
    sample: a => `${rowsN(total(a.sports.mlb.segments.map((x: R) => x.n)))} from ${a.sports.mlb.n_files} game files; the six largest groups are shown`,
    limit: "A group with more rows holds more error, so a large share does not mean a worse forecast.",
  },
};
