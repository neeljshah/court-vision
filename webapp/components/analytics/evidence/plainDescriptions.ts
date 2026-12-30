// What each chart shows, in plain words, for the modules whose own line is written in field names.
// No figure is typed here: the module's own line, figures included, stays in the chart's full view.
export const PLAIN_DESCRIPTIONS: Record<string, string> = {
  blowout_dynamics: "How far into a game a lead of a given size was reached and then kept to the end. It reads the score only, not a model or a market price.",
  brier_skill_scores: "How much better or worse the model's Brier score is than the live market price and than a simple baseline, for MLB and international soccer. The model trails the market price in both.",
  calibration_by_market_type: "Model and market Brier scores for each market type that has recorded outcomes. MLB totals have no recorded outcomes, so they are not scored.",
  calibration_stability: "Gap between forecast and outcome in each probability group, with a 95% interval that resamples whole games. International soccer has few games, so read its groups with caution.",
  cf_pace_variance: "A formula, not observed games: how the chance of an upset changes with the number of possessions. Fewer possessions help the underdog a little.",
  cross_sport_scoreboard: "Model against market for each sport and market. Most rows have too little data to settle, or favor the market.",
  ctx_lineup_proxy: "Team win rate with a player active against the same team without him, inside his own time with the team, with a 95% interval on the difference. Teammates and opponents are not controlled for.",
  cv_tracking_stats: "How much data the earlier basketball video tracker produced. These are counts only: they do not say how good the tracking was.",
  fwd_claim_scoreboard: "The latest recorded verdict for each idea tested, by sport. Halves, seasons and repeats of one idea are listed separately, so this is not a count of independent findings.",
  kernel_transfer: "The one calibration number that can be compared between sports, for the two sports whose files hold it. The other sports carry a written verdict instead.",
  market_disagreement_profile: "Who was closer to the outcome when model and market disagreed, by size of the disagreement. At the largest disagreements it was usually the market.",
  micro_absorption: "How much of the pregame price movement falls in each stretch of time before the start, from line histories collected for this project.",
  micro_closing_decay: "Brier score of the market price at set times before the start. Each time uses its own set of games, and the samples are small.",
  novel_load_bearing_index: "How much each NBA team's estimated win probability depends on its most important player. A second method mostly names a different player, so read it as a rough guide.",
  qa_coverage_stats: "How the question-answering page handled its fixed set of test questions, and what share of answerable questions it covers. Refusing when no source exists is intended.",
  residual_autocorrelation: "How strongly forecast errors repeat from one reading to the next within a game, for model and market. Readings this alike are not independent evidence.",
  soccer_calibration_pack: "Forecast against outcome for international soccer in play, model and market. The market is closer; the sample is small.",
  soccer_form_stability: "How far two rankings of the same national teams agree: recent form and expected-goal strength. It is not a test over time and not a forecast.",
  tick_microstructure: "Timing of the recorded price feed: how often readings arrive and how late. It is a measurement of the feed, not a trading signal.",
};
