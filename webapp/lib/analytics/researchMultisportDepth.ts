import type { ResearchAnalysis } from "./researchTypes";
import { field as f, labRows, snapshot, type SourceRow } from "./labHelpers";
import { safeDivide } from "./researchMultisportHelpers";
import { buildTennisSurfaceFolds } from "./tennisSurfaceFolds";
import { velocityMonths, velocityWindow, type VelocitySnapshot } from "./mlbVelocityMonths";

const MLB = [
  { title: "MLB Statcast velocity glossary", url: "https://www.mlb.com/glossary/statcast/velocity" },
  { title: "Baseball Savant pitch fields", url: "https://baseballsavant.mlb.com/csv-docs" },
];
const SHRINKAGE = [{ title: "Efron (2014), Two Modeling Strategies for Empirical Bayes Estimation", url: "https://arxiv.org/abs/1409.2677" }];
const SCORING = [{ title: "Gneiting & Raftery (2007), Strictly Proper Scoring Rules", url: "https://doi.org/10.1198/016214506000001437" }];

const analysis = (base: Omit<ResearchAnalysis, "novelty">): ResearchAnalysis => ({ ...base, novelty: "Derived analysis" });
const rounded = (value: number): number => Number(value.toFixed(6));

function mlbDepth(): ResearchAnalysis[] {
  const velo = snapshot<VelocitySnapshot>("mlb_velo_bands");
  const bandFields = [
    f("largest_share", "Largest band share", "percent"),
    f("largest_band_pitch_estimate", "Estimated pitches in largest band", "number", 0),
    f("published_band_count", "Published bands", "number", 0),
    f("n", "Pitches", "number", 0), f("median_velo", "Median velocity", "mph"),
    f("apr_sep_change", "April to September change", "mph", 1),
    f("six_month_range", "Six-month range", "mph", 1),
    ...velocityMonths.flatMap(month => [
      f(month.toLowerCase() + "_mph", month + " median", "mph", 1),
      f(month.toLowerCase() + "_n", month + " pitches", "number", 0),
    ]),
  ];
  const shrinkage = snapshot<{ observation_window: { as_of: string; seasons: string }; groups: Array<{ label: string; biggest_regressors: Array<{ name: string; n: number; raw_rate: number; shrunk_rate: number; regression: number }> }> }>("mlb_shrinkage");
  const bands = velo.velo_band_shares_by_pitch_type.map(row => {
    const largest = Object.entries(row.band_share_pct).reduce((best, item) => item[1] > best[1] ? item : best, ["unavailable", 0]);
    const largestShare = rounded(largest[1] / 100);
    return { ...row, label: row.pitch_type, largest_band: largest[0], largest_share: largestShare, largest_band_pitch_estimate: rounded(row.n * largestShare), published_band_count: Object.keys(row.band_share_pct).length };
  });
  const regressors = shrinkage.groups.flatMap(group => group.biggest_regressors.map(row => {
    const regression = rounded(row.shrunk_rate - row.raw_rate);
    return { ...row, label: row.name, group: group.label, regression, absolute_regression: rounded(Math.abs(regression)) };
  }));
  return [
    analysis({
      id: "mlb-velocity-band-concentration", title: "Pitch Velocity Band Concentration", sport: "mlb",
      category: "Pitch context", source: "mlb_velo_bands", status: "Descriptive",
      description: "Find the most common speed band for each pitch type and compare monthly median release speeds from April through September 2025.",
      scope: `The 2025 Statcast snapshot includes ${velo.n_analyzed.toLocaleString("en-US")} analyzed pitches. Bands require ${velo.floors.band_share_min_pitches_per_type} pitches per type. Monthly series require at least two months with ${velo.floors.drift_min_pitches_per_cell} or more pitches each. Exact game dates are unavailable.`,
      caveat: "Band counts are estimates from rounded shares. Monthly samples can include different pitchers and differ from the pooled count. Changes describe the league mix and cannot establish changes for individual pitchers.",
      fields: bandFields,
      rows: labRows(bands, bandFields, "label", row => `Largest band: ${row.largest_band}`).map((row, i) => {
        const monthly = velocityWindow(velo, row.label);
        const path = `velo_band_shares_by_pitch_type[${i}]`;
        return {
          ...row, values: { ...row.values, ...monthly.values }, note: monthly.note,
          sourcePaths: [path + ".band_share_pct", path + ".n", path + ".median_velo", ...monthly.sourcePaths],
        };
      }),
      formula: "Largest share = maximum band percentage / 100. Estimated pitches = pitch count x largest share. Change = September median - April median. Range = highest - lowest monthly median.",
      interpretation: "A larger share means a greater concentration in one speed band. The signed change compares endpoints. The range captures fluctuations in between. Both comparisons require all six monthly medians.",
      references: MLB,
    }),
    analysis({ id: "mlb-shrinkage-displacement", title: "Published Shrinkage Displacement", sport: "mlb", category: "Rate support", source: "mlb_shrinkage", description: "Shows how far the published empirical-Bayes rate moves from the raw rate for the snapshot's listed largest regressors.", scope: `Fixed ${shrinkage.observation_window.seasons.replace("_", "-")} source slice; listed largest regressors from ${shrinkage.groups.length} public rate groups, not every eligible entity.`, caveat: "The source's selected regressors and prior are retained. Movement toward a pooled mean is a presentation of the published shrinkage, not proof that a raw rate is wrong or a future estimate.", status: "Descriptive subset", fields: [f("absolute_regression", "Absolute movement", "pp"), f("regression", "Shrunk minus raw", "pp"), f("raw_rate", "Raw rate", "percent"), f("shrunk_rate", "Shrunk rate", "percent"), f("n", "Source events", "number", 0)], rows: labRows(regressors, [f("absolute_regression", "Absolute movement", "pp"), f("regression", "Shrunk minus raw", "pp"), f("raw_rate", "Raw rate", "percent"), f("shrunk_rate", "Shrunk rate", "percent"), f("n", "Source events", "number", 0)], "label", row => String(row.group)), formula: "derived shift = shrunk rate - raw rate; absolute movement = abs(derived shift)", interpretation: "The sign shows whether the derived shrunk-minus-raw difference is upward or downward; the absolute value shows its size without discarding either rate.", references: SHRINKAGE, asOf: shrinkage.observation_window.as_of }),
  ];
}

function soccerDepth(): ResearchAnalysis[] {
  const soccer = snapshot<{ as_of?: string; n_rows: number; minute_ece: { n: number; buckets: Array<{ minute_lo: number; minute_hi: number; n: number; mean_p: number; mean_y: number; ece: number }> } }>("soccer_calibration_pack");
  const rows = soccer.minute_ece.buckets.map(row => ({ ...row, label: `${row.minute_lo}-${row.minute_hi} minutes`, support_share: rounded(safeDivide(row.n, soccer.minute_ece.n) ?? 0), signed_gap: rounded(row.mean_y - row.mean_p) }));
  return [analysis({ id: "soccer-minute-calibration-support", title: "Minute-Bucket Calibration Support", sport: "soccer", category: "Outcome calibration", source: "soccer_calibration_pack", description: "Places each published minute bucket's support beside its mean forecast-outcome gap and recorded calibration error.", scope: `${soccer.minute_ece.n.toLocaleString("en-US")} published rows across minute buckets from a ${soccer.n_rows.toLocaleString("en-US")}-row soccer snapshot.`, caveat: "Rows can be repeated observations within matches. These bucket summaries are recorded calibration diagnostics, not independent samples, a causal time effect, or a performance conclusion.", status: "Descriptive", fields: [f("signed_gap", "Outcome minus forecast", "pp"), f("support_share", "Share of bucket rows", "percent"), f("mean_p", "Mean forecast", "percent"), f("mean_y", "Mean outcome", "percent"), f("ece", "Published absolute calibration error", "pp"), f("n", "Rows", "number", 0)], rows: labRows(rows, [f("signed_gap", "Outcome minus forecast", "pp"), f("support_share", "Share of bucket rows", "percent"), f("mean_p", "Mean forecast", "percent"), f("mean_y", "Mean outcome", "percent"), f("ece", "Published absolute calibration error", "pp"), f("n", "Rows", "number", 0)], "label", "Published minute buckets"), formula: "support share = bucket rows / all minute-bucket rows; signed gap = mean outcome - mean forecast", interpretation: "Use support to judge how much each bucket contributes to the snapshot; signed gap preserves direction while the source ECE remains an absolute-error summary.", references: SCORING, asOf: soccer.as_of })];
}

function tennisDepth(): ResearchAnalysis[] {
  const tennis = snapshot<{ ingame_surface_context: { tours: Record<string, { n_states_joined: number; pooled_brier_h0_blind: number; pooled_brier_h1_surface: number; pooled_delta_h1_minus_h0: number; n_folds: Array<{ n_test: number; brier_h0: number; brier_h1: number }> }> } }>("tennis_showcase");
  const rows: SourceRow[] = Object.entries(tennis.ingame_surface_context.tours).map(([tour, row]) => { const higherErrorFolds = row.n_folds.filter(fold => fold.brier_h1 > fold.brier_h0).length; return { label: tour.toUpperCase(), n: row.n_states_joined, blind_brier: row.pooled_brier_h0_blind, surface_brier: row.pooled_brier_h1_surface, delta: row.pooled_delta_h1_minus_h0, higher_error_folds: higherErrorFolds, n_folds: row.n_folds.length, fold_test_states: row.n_folds.reduce((sum, fold) => sum + fold.n_test, 0), fold_positive_share: rounded(safeDivide(higherErrorFolds, row.n_folds.length) ?? 0) }; });
  return [analysis({ id: "tennis-surface-prior-brier-delta", surfaceFolds: buildTennisSurfaceFolds(tennis.ingame_surface_context.tours), title: "Surface-Prior Brier Delta", sport: "tennis", category: "Surface evidence", source: "tennis_showcase", description: "Keeps the published surface-specific versus surface-blind Brier comparison and its fold direction count together for each tour.", scope: "Two tour rows from the public in-game surface-context receipt; each preserves its joined-state count and published folds.", caveat: "This is the source's rejected calibration comparison, not a player surface effect, match forecast, or market result. Brier differences are recorded for the stated held-out design only.", status: "Descriptive reject", fields: [f("delta", "Surface minus blind Brier", "number", 6), f("blind_brier", "Surface-blind Brier", "number", 6), f("surface_brier", "Surface-specific Brier", "number", 6), f("higher_error_folds", "Folds with higher surface Brier", "number", 0), f("n_folds", "Published folds", "number", 0), f("fold_test_states", "Fold test states", "number", 0), f("fold_positive_share", "Higher-error fold share", "percent"), f("n", "Joined states", "number", 0)], rows: labRows(rows, [f("delta", "Surface minus blind Brier", "number", 6), f("blind_brier", "Surface-blind Brier", "number", 6), f("surface_brier", "Surface-specific Brier", "number", 6), f("higher_error_folds", "Folds with higher surface Brier", "number", 0), f("n_folds", "Published folds", "number", 0), f("fold_test_states", "Fold test states", "number", 0), f("fold_positive_share", "Higher-error fold share", "percent"), f("n", "Joined states", "number", 0)], "label", "Published tours"), formula: "delta = pooled surface-specific Brier - pooled surface-blind Brier; fold share = higher-error folds / published folds", interpretation: "Positive delta and a high fold share mean the surface-specific variant had larger recorded squared probability error in this receipt; they do not establish a general surface effect.", references: SCORING })];
}

export function getMultisportDepthResearch(): ResearchAnalysis[] {
  return [...mlbDepth(), ...soccerDepth(), ...tennisDepth()];
}
