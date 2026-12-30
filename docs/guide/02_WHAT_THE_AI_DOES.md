# What the AI Does -- End to End

> **Status (2026-12-30): a dated walkthrough of the private NBA pipeline, mid-2026, with results updated.** Read it to see how
> one game becomes a probability. For what may be quoted, use [10_HONEST_LIMITS.md](10_HONEST_LIMITS.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

> **Framing note:** This is a calibrated prediction engine, not a product that claims profit.
> Measured against the devigged close, it trails on MLB moneyline and soccer O/U 2.5 (soccer provisional, [known limitations](../KNOWN_LIMITATIONS.md)),
> and 372 NBA games are too few to tell. In-game conditioning improves a static forecast (see [Step 8](02b_SIMULATION_AND_LIVE.md)).
> The record behind every number is `docs/JOB_EVIDENCE_PACKET.md`.

---

## Plain-language summary

Given a game scheduled tonight, the system does the following:

1. Pulls fresh stats for every player and team from the NBA API (box scores, game logs,
   synergy data, injury monitor).
2. Builds a feature vector for each player capturing recent form, opponent defensive
   ratings, home/away splits, and contextual signals (rest, travel, referee tendencies).
3. Runs seven trained XGBoost/LightGBM models -- one per statistical category -- to
   predict each player's likely final line for PTS, REB, AST, FG3M, STL, BLK, TOV.
4. Runs a separate win-probability model (a 5-way NNLS-stacked ensemble) to estimate the
   probability each team wins.
5. Feeds both outputs into a possession-level Monte Carlo simulation. The sim runs
   thousands of synthetic games, player by player, possession by possession, routing each
   scoring opportunity through a shared "scoring pie." This makes the outputs coherent:
   the moneyline, the game total, player props, and same-game parlay prices all come from
   the same pool of simulated paths.
6. Passes win probabilities through a calibration step (Platt or isotonic), and removes the
   bookmaker margin from market prices (Shin) so the two can be compared.
7. Serves pregame predictions via the FastAPI layer (~99 endpoints).

During a live game the system repeats a subset of those steps after each quarter checkpoint,
conditioning the pregame prior on the realized score state, foul counts, and blowout
factors. This improves on the static pregame forecast; most of the gain is the score itself.

---

## Step 1 -- Data ingest

### What data comes in

- **NBA Stats API** (keyless): per-player game logs, season averages, synergy offensive /
  defensive play-type breakdowns (isolation PPP, post-up, P&R), referee FTA tendency, team
  pace and rating differentials.
- **Schedule and context**: arena coordinates for travel-distance computation
  (`src/data/schedule_context.py::compute_travel_distance`), back-to-back flags.
- **Injury monitor** (`src/data/injury_monitor.py`): pulls the injury feed and returns a
  DNP probability per player. A DNP probability above 0.30 suppresses that player's
  prediction at the confidence-gate stage.
- **Broadcast video (offline; the earlier basketball pipeline, paused since 2026-09-17)**: a YOLOv8n ball detector, SIFT homography, Kalman +
  Hungarian multi-object tracker, OSNet re-ID, and EasyOCR scoreboard reader turned raw
  broadcast frames into per-player court-coordinate and event data stored in
  `data/nba_ai.db`. This feed is wired into the feature layer as an optional enhancement
  but no forecast lift from it has been measured. Earlier versions gave SHAP importance ~0
  here; the private lift file holds no video data, so that was not a measurement.

### Caching and staleness

Game-log and player-average caches expire after 24 hours (`_GAMELOG_TTL_HOURS = 24` in
`src/prediction/player_props.py`). An offline mode (`NBA_OFFLINE=1`) bypasses network
fetches and serves the last-written cache, used in backtesting flows where rate-limiting
is a concern.

---

## Step 2 -- Feature engineering

The prop models use a per-player, per-game feature matrix built from:

- **Bayesian rolling averages** (shrinkage prior weight = 15 games; pulls the rolling
  average toward the season average when sample size is small).
- **Opponent defensive rating** (points allowed per 100 possessions).
- **Home/away splits** from historical game logs.
- **Historical head-to-head performance** vs the specific opponent.
- **Context flags**: back-to-back, travel distance, rest days, synergy isolation PPP for
  both team and opponent, referee FTA tendency.

The CV-derived tracking features (velocity, defender distance, shot zone distributions)
are built in `src/features/feature_engineering.py` and `src/features/advanced_features.py`
and are joined to the same matrix. As noted above, whether they help has not been measured.

All features are built as-of the prediction date using strict expanding-window joins --
no future information leaks in.

---

## Step 3 -- The seven prop models

Seven XGBoost / LightGBM regressors, one per stat, live in `src/prediction/player_props.py`
(base models) and `src/prediction/prop_model_stack.py` (the stacked dispatch layer).

### Architecture by stat

A prop line splits outcomes at the **median**, not the mean, so most stats use a model of the
median (q50) instead of a squared-error objective.

| Stat | Primary model | Architecture note |
|------|---------------|-------------------|
| PTS  | sqrt+Huber XGB/LGB + 5-seed MLP, NNLS-stacked | High variance; ensemble balances |
| REB  | LGB q50 (log1p) | Right-skewed; median beats mean |
| AST  | log1p XGB+LGB + multitask MLP, NNLS-stacked | Multitask shares signal across stats |
| FG3M | XGB q50 (log1p) | Discrete count; median is the right estimator |
| STL  | XGB q50 (log1p) | R^2=0.18; low confidence |
| BLK  | XGB q50 (log1p) | A development run recorded -16% MAE; no public file |
| TOV  | XGB q50 (log1p) | log1p reduces impact of outlier games |

### Holdout metrics (20,354-row production-model chronological holdout)

| Stat | MAE | R^2 |
|------|-----|-----|
| PTS  | 4.83 | 0.51 |
| REB  | 1.92 | 0.38 |
| AST  | 1.39 | 0.50 |
| FG3M | 0.89 | 0.29 |
| STL  | 0.71 | 0.18 |
| BLK  | 0.44 | 0.16 |
| TOV  | 0.89 | 0.22 |

MAE column: last-20%-by-date chronological holdout (20,354 player-game rows) scored
through the production inference path by `scripts/verify_production_mae.py`,
re-measured 2026-07-20 (the script fails if any stat drifts >0.02 from this table).
R^2 + architecture: `data/models/quantile_pergame_metrics.json` (99,818 player-game
rows in the training universe). The separate walk-forward OOF measurement (~51K
rows/stat, `data/cache/pregame_oof.parquet`, OOF byte-identical to the calibration
frame) reads PTS 4.58 / REB 1.90 / AST 1.34 / FG3M 0.88 / BLK 0.515 -- quote it only
under that OOF label; full split in `docs/JOB_EVIDENCE_PACKET.md`.

### The stacking layer

`src/prediction/prop_model_stack.py::stack_predict()` wraps the base models in a Ridge
meta-model trained on residuals. A confidence gate suppresses a prediction when:
- The edge vs the market line is below the threshold, OR
- DNP probability exceeds 0.30, OR
- Injury multiplier falls below 0.70.

---

## Step 4 -- Win probability

`src/prediction/win_probability.py` trains a 5-way NNLS-stacked ensemble (XGBoost +
logistic) on three seasons of NBA games. In one trained version, NNLS autonomously zeroed
the XGB weight, leaving the logistic component as the effective model -- a notable example
of the stack making its own regularization decision.

### Features used

Team pace, offensive and defensive rating differentials, rest days, travel distance,
synergy isolation PPP (team and opponent), referee FTA tendency, back-to-back flag.

### Walk-forward metrics (3 folds, optimistic)

- Accuracy: 0.709
- Brier score: 0.193

Read these as optimistic: the blend weights were fitted on the same games that were scored
([model card list](../models/model-registry.md)). No market comparison was made for this model.

Held-out moneyline test of the separate MOV-Elo model: Brier 0.1735 vs 0.1666 for the
Shin-devigged close, n=372 games, 95% CI of the gap includes 0, underpowered. It does
not beat the close. The earlier full-season pair was withdrawn 2026-09-14 (no artifact).
An earlier private backtest reported spread and total closing-line value near 0 (correlation
with the outcome 0.001); no public file supports it, so it is not quoted as a reading.

---

## Steps 5 to 9

The possession simulation, the calibration step, the pregame API, the in-game forecasts and the signal search are on their own
page: [02b Simulation, calibration and live](02b_SIMULATION_AND_LIVE.md).

---

## One contract, five adapters, four sports

The shared machinery (walk-forward gating, calibration, the MC sim framework,
the discovery loop, devig, shadow logging) is planned to live in `kernel/`; in the public tree several of its packages are still empty placeholders. Each sport implements
a thin adapter under `domains/<sport>/predictor.py` that provides:

- A `SportContext` (runtime interface validated by `kernel/testing/conformance.py`)
- A `feature_spec.py` (identical train and inference feature matrix -- the main source of
  subtle bugs if they drift)
- An `ingest_manifest.py` (per-corpus leak class and freshness SLA)

The adapters: `domains/basketball_nba/`, `domains/mlb/`, `domains/soccer/`,
`domains/soccer_intl/`, `domains/tennis/`. They follow one contract. The shared code they are meant to
use is still split between `kernel/`, `src/` and `scripts/platformkit/`.

```
                                  kernel/
           +----------+----------+----------+----------+----------+
           |          |          |          |          |          |
    basketball_nba   mlb      soccer   soccer_intl   tennis
       predictor.py  predictor.py  predictor.py  predictor.py  predictor.py
       cohesive_read  cohesive_read  cohesive_read  cohesive_read  cohesive_read
       live_read      live_read      live_read      live_read      live_read
```

Each adapter emits a single calibrated win probability per matchup. Every other market
(totals, spreads, props, SGP, in-game repricer) is derived from that anchor so the
markets stay mutually coherent across sports.

---

## Where to look in the repo

| What | File |
|------|------|
| Possession Monte Carlo simulator | `src/sim/basketball_sim.py` |
| Same-game parlay pricing from sim | `src/sim/sgp_from_sim.py` |
| Win probability model | `src/prediction/win_probability.py` |
| Seven prop base models | `src/prediction/player_props.py` |
| Prop stacking / dispatch layer | `src/prediction/prop_model_stack.py` |
| In-game live projection entry point | `src/prediction/live_engine.py` |
| Feature engineering (CV + schedule) | `src/features/feature_engineering.py` |
| Devig (Shin + 3 other methods) | `src/prediction/devig.py` |
| Quantile calibration | `src/prediction/quantile_calibration.py` |
| Conformal prediction intervals | `src/prediction/conformal_props.py` |
| Walk-forward harness with leak guard | `src/prediction/walk_forward_backtester.py` |
| Signal discovery engine (LLM-free) | `src/loop/discovery.py` |
| Ship gate (5 criteria + FDR) | `src/loop/gate.py` |
| Kernel / adapter contract | `docs/PLATFORM.md` |
| NBA adapter | `domains/basketball_nba/predictor.py` |
| Pregame calibration record | `docs/CALIBRATION_RECORD.md` |
| Pregame results and rejects | `docs/MARKET_EFFICIENCY_PROOF.md` |
| Numbers and the do-not-claim list | `docs/JOB_EVIDENCE_PACKET.md` |
| In-game scoreboard (all sports) | `scripts/platformkit/ingame_scoreboard.py` |
| Beat-the-close scoreboard | `scripts/platformkit/beat_the_close_scoreboard.py` |

---
<!-- nav-footer -->
**Navigate:** [Up: guide index](README.md) - [Home](../../README.md)
