import { snapshot } from "./labHelpers";
import type { Sport } from "./dashboardTypes";

export type Finding = {
  slug: string;
  title: string;
  dek: string;
  sport: Sport;
  artifactIds: string[];
  asOf: string | null;
  artifactStatus: string;
};

type ArtifactHeader = { as_of?: string | null; generated_at?: string | null; input_coverage?: { date_max?: string | null } };
const publishedAsOf = (id: string): string | null => {
  try {
    const artifact = snapshot<ArtifactHeader>(id);
    return artifact.as_of || artifact.generated_at || artifact.input_coverage?.date_max || null;
  } catch {
    return null;
  }
};

const define = (slug: string, title: string, dek: string, sport: Sport, artifactIds: string[], fallbackAsOf?: string): Finding => ({
  slug, title, dek, sport, artifactIds,
  asOf: artifactIds.map(publishedAsOf).find(Boolean) || fallbackAsOf || null,
  artifactStatus: artifactIds.length ? `Source artifact: ${artifactIds.join(", ")}` : "Source: evidence packet, section 4",
});

export const findingsIndex: Finding[] = [
  // measured on 2026-09-16; the exposed artifacts' own dates are older than the measurement
  { ...  define("ingame-join-integrity", "MLB in-game join integrity", "Mixed-game tick files and incomplete state rows, and the revision-2 calibration artifacts rebuilt from the segment-clean corpus.", "mlb", ["state_conditioned_calibration", "calibration_stability", "murphy_decomposition", "brier_skill_scores", "residual_anatomy", "calibration_by_market_type", "residual_autocorrelation", "calibration_over_time", "calibration_atlas", "market_disagreement_profile", "info_arrival_curve", "market_overreaction", "soccer_calibration_pack"], "2026-09-16"), asOf: "2026-09-16", artifactStatus: "Status: regenerated from the segment-clean corpus" },
  define("retraction", "Retractions", "The six numbers we took back, with what was wrong and the published correction.", "all", [], "2026-07-23"),
  define("effective-sample-size", "Effective sample size", "Why repeated within-game rows carry less independent information than their count suggests, in MLB and international soccer.", "all", ["ess_ledger"]),
  define("verdict-flips", "Verdict flips", "Ideas whose verdict changed when they were tested again, shown in order.", "all", ["verdict_flip_anatomy"]),
  define("mlb-leaderboards", "MLB leaderboards, with the nulls", "Descriptive Statcast leaderboards, shown beside a rejected umpire signal and a park factor too sparse to rank.", "mlb", ["mlb_descriptive_leaderboards"]),
  define("tennis", "Tennis: points, tiebreaks, altitude and travel", "Raw point gap; game-level and tiebreak nulls; altitude and travel.", "tennis", ["tennis_grain_and_myths"]),
  define("nba-momentum", "NBA momentum, tested", "Fatigue and clutch effects held in our tests; five other tests were null.", "nba", ["nba_momentum_tested"]),
  define("q4-shift", "The fourth-quarter shift", "Descriptive per-player Q4 versus earlier-quarter rate shifts, with their confounds stated.", "nba", ["nba_q4_shift"]),
  define("shrinkage", "When the leaderboard regresses", "How far early leaders move back toward the group average once sample size is taken into account.", "mlb", ["mlb_shrinkage"]),
  define("reliability", "Reliability decomposition and its closure check", "Murphy decomposition tables for in-game MLB and international soccer forecasts, with the part of the score they do not account for.", "all", ["murphy_decomposition"]),
  define("forecast-life", "The life of a forecast", "When information arrives before a game, and how the forecast scores as the game goes on.", "all", ["novel_line_half_life", "info_arrival_curve"]),
  define("soccer-home-advantage", "Home advantage in international football", "International matches split on the observed neutral-site flag.", "soccer", ["soccer_home_advantage"]),
  define("bookmaker-accuracy", "How close were the market sources' scores?", "Proportional-devig Brier measurements on shared-game subsets.", "all", ["bookmaker_accuracy"]),
  define("rim-deterrence", "Rim deterrence: an on/off leaderboard", "An NBA on/off rim-deterrence leaderboard with its roster confound.", "nba", ["rim_deterrence"]),
  define("league-parity", "How competitive is each season?", "A three-season NBA win-share concentration ledger with scope caveats.", "nba", ["league_parity_index"]),
  define("lineup-synergy", "Lineup synergy: a five-man residual ledger", "A five-man residual ledger published with its small-minutes limitation.", "nba", ["lineup_synergy"]),
  define("favorite-longshot", "A favorite-longshot audit of the market", "A favorite-longshot audit of observed market calibration by sport.", "all", ["market_favorite_longshot"]),
];
