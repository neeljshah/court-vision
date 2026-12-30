// figureNotes.ts -- what the axes of each staged picture show, in plain words, keyed by file name.
// The pictures are saved files whose own labels are often code names; the page can only explain them.
// Written from looking at the pictures (2026-12-30). No result is stated here, only how to read.
export const FIGURE_NOTES: Record<string, string> = {
  "agent_fleet_history.png": "Left: saved changes per day, with a line for the share made by agents. Right: the hour of the day against the day of the week; darker means more changes.",
  "calibration_over_time.png": "Across: the month. Up: the average squared miss of a probability (Brier) or the gap between the chance stated and how often it happened (ECE). Lower is better in both.",
  "cf_pace_variance.png": "Across: possessions per team. Up: the underdog's chance of winning, in percent, from a formula. Each line is one strength of favourite.",
  "cf_star_removal.png": "Each bar is one player: the points of win chance his team would lose without him, computed from ratings. It is an upper limit, not a measured effect.",
  "comeback_atlas.png": "Each row is the home team's lead: lead_+01_05 is ahead by 1 to 5 points, lead_-01_05 behind by 1 to 5, lead_00 level. Each column is the time left: rem_00_02 is the last two minutes, ot is overtime. The colour is the model's chance minus the market's; gray cells have fewer than 30 games or no published state.",
  "ctx_lineup_proxy.png": "Each line is one player: his team's win rate in games he played minus games he missed, with a 95% interval.",
  "ctx_player_splits.png": "Each bar is one player: the average size of the change in his shooting efficiency (true shooting) by strength of opponent, home or away, and rest.",
  "ctx_team_states.png": "Each dot is one team. Across: its points margin in the second half after leading at halftime. Up: the same after trailing. Every dot is gray because no team has enough games, so none should be read as a finding.",
  "fwd_claim_scoreboard.png": "Each bar is one sport: the number of families of claims, coloured by where they stand now.",
  "honesty_exhibit.png": "Each bar counts test results, coloured by result. The tall bar is a batch of generated ideas (interaction_factory), not a sport.",
  "info_arrival_curve.png": "Across: the inning in baseball, or five-minute steps of a soccer match. Up: the market's average squared miss minus the model's. Below zero, the market was closer.",
  "kernel_transfer.png": "One panel for each sport. The two bars are the model and the market. Up: the reliability part of the Brier score, which is the squared gap between the chance stated and how often it happened; lower is better. The scale differs between panels, so compare bars only inside one panel. The NBA and tennis panels have no bars. soccer_intl means international soccer.",
  "market_disagreement_profile.png": "Across: how far the model's probability was from the market's. Up: the average squared miss (Brier); lower is better. soccer_intl means international soccer.",
  "market_overreaction.png": "Across: the size of a price move, in points of probability. Up: the price it moved to minus how often that outcome happened.",
  "mechanism_survival.png": "Each bar is one kind of idea: the share of the log rows that could be tested that held up. n is the number of rows that could be tested; repeat runs of one idea each count.",
  "micro_absorption.png": "Across: hours before the start. Up: the share of the pregame price movement that had already happened.",
  "micro_closing_decay.png": "Across: time before the start. Up: the market's average squared miss (Brier); lower is better.",
  "qa_coverage_stats.png": "Three counts for the answer engine: checks passed and failed, the kind of answer it gave to every test question, and the share it answered in each sport. The panels are saved too flat to read here.",
  "statcast_showcase.png": "Left: how often each pitch type was thrown; FF is a four-seam fastball, SL a slider, CH a changeup. Right: pitch speed in miles per hour; the bar runs from the 10th to the 90th percentile and the dot is the middle value.",
  "tick_microstructure.png": "Left and right: seconds between two price records, for baseball and for the WNBA. Middle: the size of each price change, in probability. Up: how many.",
  "why_attribution.png": "Each row is a state of the game: its stage and the model's chance. Each column is the chance one stage later. The number is how much more often the outcome happened in the later state than in the earlier one.",
  "xsport_structure.png": "NBA only. Left: the market's own error. Middle: how often favourites and longshots won, minus their price. Right: how often a team came back against a favourite priced at 0.85 or more.",
};
