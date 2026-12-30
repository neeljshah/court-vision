# ML Models — CourtVision

> **Status:** written in spring and summer 2026, corrected 2026-12-30. Basketball tracking has been paused since 2026-09-17. Detail pages: [inventory](ML_MODELS_INVENTORY.md) and [how the two main NBA models work](ML_MODELS_DEEP_DIVE.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

> Model zoo, validation discipline, and honest metrics.
> For the full evidence narrative see
> [`docs/JOB_EVIDENCE_PACKET.md`](JOB_EVIDENCE_PACKET.md).
> For system context see [`ARCHITECTURE.md`](../ARCHITECTURE.md).

**On this page:** [Results](#results) - [Current per-sport model stack (2026-07)](#current-per-sport-model-stack-2026-07) - [Model Inventory](#model-inventory) - [How the Win-Probability Stack Works (deep dive)](#how-the-win-probability-stack-works-deep-dive) - [How the Prop Models Work (deep dive)](#how-the-prop-models-work-deep-dive) - [Validation Discipline](#validation-discipline) - [Model Registry and File Map](#model-registry-and-file-map) - [Planned (Data-Blocked)](#planned-data-blocked)

---

## Results

Each table says how it was measured: some are walk-forward, some use one later block of games.
The inflated +18.38% ROI, endQ3 Brier 0.119, and +54% in-play ROI figures have been
retracted — see `docs/JOB_EVIDENCE_PACKET.md §3-4` for root causes.

### Prop Model MAE (pregame, 20,354-row production-model chronological holdout)

| Stat | MAE | R^2 | Architecture |
|------|-----|-----|--------------|
| PTS | **4.83** | 0.51 | sqrt+Huber XGB/LGB blend + 5-seed MLP, NNLS-stacked |
| REB | **1.92** | 0.38 | LGB q50 (log1p) |
| AST | **1.39** | 0.50 | log1p XGB+LGB + multitask MLP, NNLS-stacked |
| FG3M | **0.89** | 0.29 | XGB q50 (log1p) |
| STL | **0.71** | 0.18 | XGB q50 (log1p) |
| BLK | **0.44** | 0.16 | XGB q50 (log1p) |
| TOV | **0.89** | 0.22 | XGB q50 (log1p) |

MAE column: last-20%-by-date chronological holdout (20,354 player-game rows) scored
through the production inference path by `scripts/verify_production_mae.py`,
re-measured 2026-07-20 (the script fails if any stat drifts >0.02 from this table).
R^2 + architecture: `data/models/quantile_pergame_metrics.json` (99,818 player-game
rows in the training universe). The separate walk-forward OOF measurement (~51K
rows/stat, `data/cache/pregame_oof.parquet`) reads PTS 4.58 / REB 1.90 / AST 1.34 / FG3M 0.88 / BLK 0.515 -- quote it only
under that OOF label; full split in `docs/JOB_EVIDENCE_PACKET.md`.

### Win Probability (pregame)

| Metric | Walk-forward 3-fold | Single-split |
|--------|-------------------|--------------|
| Accuracy | **0.709** | 0.717 |
| Brier score | **0.193** | 0.188 |

**Read these as optimistic.** The weights that combine the five base models were fitted on the same games the
blend was scored on, and two of the base models used those games to decide when to stop training
([model card](evidence/model_cards/nba_winprob_nnls_stack.md)). The comparison with the closing price uses a
different, simpler model and is in the per-sport table below.

Model: five base models combined with non-negative weights (`win_probability.py`). In one trained version the
fit gave XGBoost a weight of zero.

### Player projections at the end of Q3 (550 past games, run of 2026-05-25)

| Stat | Pregame MAE | endQ3 MAE | Reduction |
|------|-------------|-----------|-----------|
| PTS | ~4.65 | **2.46** | **-47%** |
| REB | ~1.90 | **1.00** | **-47%** |
| AST | ~1.37 | **0.68** | **-50%** |
| FG3M | ~0.89 | **0.42** | **-53%** |
| STL | ~0.72 | **0.32** | **-55%** |
| BLK | ~0.44 | **0.20** | **-55%** |
| TOV | ~0.89 | **0.45** | **-50%** |

Important context: most of the ~47–55% reduction is **mechanical** — three quarters
of box score are observed by endQ3. The learned-head value-add over a naive
carry-forward baseline is ~26%, validated walk-forward.

### Player props against closing lines

Against DraftKings, FanDuel and MGM closing lines, no tested version established a return, and none is claimed.
An earlier exception for assists was **RETRACTED 2026-07-21**: it depended on the part of the season and broke in
the playoffs.

---

## Current per-sport model stack (2026-07)

The production pregame model per sport, confirmed against the real module (`src/prediction/`
for NBA win-prob + props, `domains/<sport>/` for the other three) and re-verified with a live
run of `python -m scripts.platformkit.beat_the_close_scoreboard` (real corpora: NBA 2025-26
odds, MLB 2010-2021, soccer 2019-2026, ATP; run from the box with `data/domains/` present —
private, and without it the scoreboard prints `CORPUS NOT PRESENT` and falls
back to this recorded table).

| Sport | Market | Production model | Module | vs-close verdict | n |
|-------|--------|-------------------|--------|-------------------|---|
| NBA | moneyline | MOV-aware Elo (`domains/basketball_nba/predictor.py::NBAPredictor`) | `scripts/platformkit/proof_nba/ml_accuracy.py` | MATCHES_CLOSE (underpowered; Brier 0.1735 vs close 0.1672) | 372 |
| NBA | total O/U | possessions/efficiency model | `scripts/platformkit/proof_nba/asof_box_accuracy.py` | BEHIND (freshness — RMSE 19.172 vs 18.114) | 372 |
| MLB | moneyline | walk-forward MOV-Elo | `scripts/platformkit/proof_mlb/beat_the_close_ml.py` | TRAILS_CLOSE (Brier 0.2429 vs close 0.2390 — the model does not know the starting pitcher; how much of the gap that explains was not isolated) | 13,992 |
| MLB | total O/U | run-rate expected total | `scripts/platformkit/proof_mlb/beat_the_close_total.py` | BEHIND (freshness — RMSE 4.719 vs 4.441) | 1,679 |
| Soccer | O/U-2.5 | EW-Poisson + finishing + pooled-Platt recal | `scripts/platformkit/proof_soccer/beat_the_close_ou.py` | TRAILS_CLOSE (Brier 0.2465 vs close 0.2390) | 7,558 |
| Tennis (ATP) | match-win | surface-Elo + Platt | `scripts/platformkit/proof_tennis/beat_the_close_ml.py` | BEHIND (freshness — Brier 0.2177 vs close 0.2028) | 7,374 |

"Freshness" means the market may know late news that the model does not; how much of a gap that explains was not
isolated. The soccer row is provisional: a forecast could use results from earlier the same day. A diagnostic
without them still trails the close, and a corrected run is pending ([known limitations](KNOWN_LIMITATIONS.md)).

The three `_CLOSE` verdicts come from the 2026-09-24 interval recompute
([memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)), not from the scoreboard run.

WTA runs its own live recalibrator (`proof_tennis/wta_temp_live.py`, temperature T=1.36,
holdout ECE 0.045 -> 0.019; private run, no public result file). That is a calibration change, not a comparison with a price.

These are the same numbers published in [`docs/MARKET_EFFICIENCY_PROOF.md`](MARKET_EFFICIENCY_PROOF.md)
§1, re-run live on 2026-07-07 and confirmed unchanged (the recorded canonical table and the live
harness output agree to 4 decimal places — no drift since last verification).

### Four ideas that were tested and turned down

| Candidate | Verdict | Why | Commit |
|-----------|---------|-----|--------|
| CQR prop intervals (7 stats) | REJECT 7/7 | Sharper pinball/width than incumbent split-conformal on all 7 stats, but over-covers the 90% nominal (91-96% vs incumbent's 88-91%) and fails the strict coverage-proximity check; incumbent constant-width band ships unchanged | `a642eac5` |
| ACI online conformal (in-game) | REJECT (pinball + planted-null) | Recovers coverage under drift (77.7% -> 89.9% on a synthetic non-stationary stream) but pays pinball cost via wider bands, and the planted-null control still shows residual variance drift after shuffling | `fb468a9c` |
| Fit-validity gate (roster fit -> post-move performance) | REJECT (n=417, 5 walk-forward season-pair folds) | Fit does not predict post-move performance on this corpus; fit stays a SCOUTING signal, not a predictive one | `docs/research/intel-layer/FIT_VALIDITY_GATE_PREREG_V2_2026-07-05.md` |
| SP-fatigue in-game class (MLB) | NOT_TESTABLE + velo-decline REJECT | Class closed; do not re-attempt on this corpus without new pitch-level data | private note, 2026-07-04 |

A "planted null" is a test on shuffled data, where a sound method should find nothing. The first one is told in
full in [HONESTY_SYSTEM_EXAMPLE.md](HONESTY_SYSTEM_EXAMPLE.md).

---

## Model Inventory

Every model with its file, inputs and usage is in [ML_MODELS_INVENTORY.md](ML_MODELS_INVENTORY.md#model-inventory).

---

## How the Win-Probability Stack Works (deep dive)

Five base models and how they are combined: [ML_MODELS_DEEP_DIVE.md](ML_MODELS_DEEP_DIVE.md#how-the-win-probability-stack-works-deep-dive).

---

## How the Prop Models Work (deep dive)

Label transforms, medians, intervals and filters: [ML_MODELS_DEEP_DIVE.md](ML_MODELS_DEEP_DIVE.md#how-the-prop-models-work-deep-dive).

---

## Validation Discipline

This section documents the methodology that governs all model evaluation.
Violating these rules causes inflated metrics that collapse on live data.

### Walk-Forward Cross-Validation

**Module:** `src/prediction/walk_forward_backtester.py`

```
Split strategy: expanding window (not k-fold)

fold 1: train [0..N/4]        test [N/4..N/2]
fold 2: train [0..N/2]        test [N/2..3N/4]
fold 3: train [0..3N/4]       test [3N/4..N]

For each fold:
  assert max(train_dates) < min(test_dates)  ← assertion-level leak guard
```

No K-fold on time-ordered data. K-fold would allow future information to flow
into the training window (adjacent folds share temporal neighbors).

**Ship gate:** ALL folds must show delta_MAE < 0. A single fold that regresses
kills the signal.

### Truncation-Invariance Leak Test

**Module:** `tests/test_ingame_leak_free.py`

```python
# Property: a feature computed at time T must be identical
# whether or not future events are in the event stream.

stream_full     = all_events_through_game_end
stream_truncated = all_events[:halfway_point]

features_full      = featurize(stream_full,      as_of=T)
features_truncated = featurize(stream_truncated, as_of=T)

assert np.allclose(features_full[:len_truncated],
                   features_truncated)  # equal within floating-point tolerance
```

This catches a "past" value that changes when later rows are added. The saved test makes one mid-game cut in one
game, so it does not cover every moment of every game.

### Multi-Corpus Calibration Gate

**Module:** `scripts/validate_calibration_multicorpus.py`

A calibration layer only ships if it beats raw model predictions on **≥2
independent out-of-sample corpora**. Single-window calibration gains are artifacts
(the calibrator overfits to the window's specific distribution shift). The
multi-corpus requirement is the minimum bar for durability.

### Shadow Logging + Settlement

**Shadow logger:** `src/prediction/shadow_logger.py`

Records every bet the engine evaluates, including bets the decision engine
**blocked** (`gate_blocked_by` column). This creates a counterfactual dataset:
what would have happened if the threshold had been lower? This prevents
survivorship bias in threshold calibration.

```
data/shadow/<game_id>_<date>.csv
columns: player, stat, direction, predicted_prob, market_prob, edge, ev,
         gate_blocked_by, kelly_fraction, ...
```

**Settlement:** `src/prediction/settlement.py` — nightly join of shadow
log to `cdn.nba.com` final box scores → realized W/L/P and ROI per bet.

### Errors I found in my own numbers

More in [the retraction page](evidence/retraction-story.md).

1. **+18.38% ROI → retracted.** `scripts/run_gate1_full_analysis.py` showed the
   grader reads `devig(over_odds, under_odds)` — the market's own lean — and never
   reads the model prediction.
2. **endQ3 Brier 0.1191 → retracted.** `halftime_pace_shift` and
   `trailing_team_q4_usg_hhi` in `build_quarter_features.py` are computed from Q4
   data, leaking the quarter being predicted. Honest leak-free: ~0.141.
3. **0.79 CV R² → 0.06 holdout R².** Caught in `src/prediction/prop_cv_split.py`;
   corrective regularization hard-coded so the mistake cannot silently reappear.

---

## Model Registry and File Map

The private model files are listed in [ML_MODELS_INVENTORY.md](ML_MODELS_INVENTORY.md#model-registry-and-file-map).

---

## Planned (Data-Blocked)

Models that were waiting for basketball video data are in [ML_MODELS_INVENTORY.md](ML_MODELS_INVENTORY.md#planned-data-blocked).

---

*Related: [`ARCHITECTURE.md`](../ARCHITECTURE.md) · [`docs/CV_TRACKING.md`](CV_TRACKING.md) · [`docs/API.md`](API.md) · [`docs/JOB_EVIDENCE_PACKET.md`](JOB_EVIDENCE_PACKET.md) · [`docs/KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md)*

*Deep dives: [`models/model-registry.md`](models/model-registry.md) (artifact inventory) · [`models/calibration.md`](models/calibration.md) (calibration math + Shin) · [`models/feature-inventory.md`](models/feature-inventory.md) (feature stack + WF verdicts) · [full doc map](INDEX.md)*

*Private runs last repeated 2026-07-07; text corrected 2026-12-30.*

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
