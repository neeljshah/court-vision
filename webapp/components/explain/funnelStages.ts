// funnelStages.ts -- the IN-DEPTH funnel narrative for the How-it-works page.
//
// READ-ONLY framing, synthesized from .planning/product/funnel/COVERAGE.md +
// HIGHEST_LEVEL_SCORECARD.md. This is prose, not numbers: every live figure is
// fetched from the API elsewhere. Each stage expands the one-line lib/api
// FUNNEL_STAGES blurb with what the stage IS and the honest discipline on it.
//
// HONESTY RAILS: markets are efficient; more signals/models != more $ edge; a
// gate REJECT is a SUCCESS kept as VALIDATED SCOUTING, never force-fed; UNITS /
// probability only, NO $ field, never a fabricated edge; vs_close UNPROVEN.

export interface FunnelStageDetail {
  key: string;
  label: string;
  /** One-line essence. */
  essence: string;
  /** What the stage IS, in 2-3 honest sentences. */
  detail: string;
  /** The discipline / honest caveat carried at this stage. */
  discipline: string;
  /** Glossary term keys to surface as InfoTips for this stage (decodable terms). */
  tips?: string[];
}

export const FUNNEL_STAGE_DETAIL: FunnelStageDetail[] = [
  {
    key: "data",
    label: "DATA",
    essence: "Raw game truth, ingested per game across four sports.",
    detail:
      "Box scores and play-by-play, plus public ESPN / Kalshi / Polymarket odds, are " +
      "ingested per game for NBA, MLB and soccer (tennis shares the engine). " +
      // 241 games and the null result: docs/CV_TRACKING.md, docs/evidence/cv-pipeline.md.
      "Computer-vision tracking covered 241 NBA games as a research input and has shown no " +
      "measured predictive value. Each sport serves forecasts from a small part of its data; " +
      "the rest is ingested but not used in a served forecast.",
    discipline:
      "The close is a yardstick, never a feature. Season-final aggregates are never " +
      "used as features for an individual game (no future leak).",
    tips: ["devig", "provenance"],
  },
  {
    key: "signals",
    label: "SIGNALS",
    essence: "Candidate signals from 60 classes, each gated leak-free; none has shipped.",
    detail:
      "A signal generator proposes candidate features from the data. Every one is " +
      "run through the same leak-free, walk-forward, cross-corpus gate before it can " +
      // 0 of 60 typed from the EVIDENCE.md row "Signal discovery".
      "touch a prediction. 0 of 60 candidate signal classes shipped (verdicts only: per-signal statistics were not archived, so the family-wide test cannot be computed) -- markets are efficient.",
    discipline:
      "A rejected signal is kept as a research note and is not added to the model. " +
      "A recorded rejection is a result, not a failure.",
    tips: ["edge"],
  },
  {
    key: "models",
    label: "MODELS",
    essence: "Team ratings and gradient-boosted models, with a recalibration step.",
    detail:
      "Win-probability models built on team ratings (Elo adjusted for margin of victory), " +
      "gradient-boosted player-prop models and totals models are " +
      "separate components. The rating model's win probability is designed to be recalibrated " +
      "per sport (Platt, temperature or isotonic) so the probabilities mean what they say. " +
      "De-vig is applied to the market odds they are compared with, not to the model. " +
      "Calibration -- not raw accuracy -- is the objective.",
    discipline:
      "Calibrated to held-out Brier / BSS, not to in-sample fit. Single-fold lifts are " +
      "treated as selection artifacts until they replicate on independent corpora.",
    tips: ["Brier", "BSS", "calibration"],
  },
  {
    key: "engines",
    label: "ENGINES",
    essence: "Win, spread and total for a game come from one distribution.",
    detail:
      // Served NBA and MLB distributions: docs/evidence/KNOWLEDGE_CONSUMPTION_MAP_2026-09-24.md section 2.
      "Each sport's engine describes one distribution of final scores: a Gaussian margin and " +
      "total for NBA, run counts for MLB, goal counts for soccer, simulated points for tennis. " +
      "The NBA possession simulator is a separate research engine; as of the 2026-09-24 audit " +
      "the served NBA forecast does not use it, and player props are priced separately.",
    discipline:
      "Moneyline, spread and total are read from the same distribution, so they cannot " +
      "disagree with each other. Player props carry no such guarantee.",
    tips: ["probability"],
  },
  {
    key: "prediction",
    label: "ONE PREDICTION",
    essence: "One pregame forecast per game.",
    detail:
      "The result is a single calibrated prediction per market, shown with where it came " +
      "from. Signals that were tested but not used are listed beside the number, not fed " +
      "into it.",
    discipline:
      "Units and probabilities only; no $ field anywhere and no edge claimed. The label " +
      "vs_close UNPROVEN marks anything not shown to improve on the closing price.",
    tips: ["units", "vs_close", "tier"],
  },
  {
    key: "intelligence",
    label: "INTELLIGENCE",
    essence: "Validation and a concept graph close the loop.",
    detail:
      "The in-game repricer starts from the pregame forecast (the one measured calibration " +
      "improvement, against a static pregame forecast; against the live Kalshi price the model " +
      "scored behind on MLB and international soccer, and the soccer result has not been " +
      "re-established since a data repair), a " +
      "concept graph with no named people records what each signal means, and the validation " +
      "gate re-runs every stage. The self-improvement loop is built but switched off; a person " +
      "has to turn it on.",
    discipline:
      "Brier score against the devigged close is the pregame yardstick; closing-line value " +
      "cannot be measured yet. Real-money execution is off by default; paper mode only.",
    tips: ["CLV", "INERT"],
  },
];
