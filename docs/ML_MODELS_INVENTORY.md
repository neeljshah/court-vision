# ML models: the inventory, file by file

> **Status:** reference page to [ML_MODELS.md](ML_MODELS.md), written in spring and summer 2026 and corrected 2026-12-30. Figures without a named result file are development figures.

> **Repository layout note.** Files named here under `src/`, `api/`, `domains/`, `tests/`, `data/` and most of `scripts/` are in the private repository; reviewers can request read access.

## Model Inventory

### Win Probability

**File:** `data/models/win_probability.pkl`
**Algorithm:** XGBoost classifier (5-way NNLS stack)
**Features:** team pace, offensive/defensive rating differentials, rest days,
travel distance (`schedule_context.compute_travel_distance`), synergy isolation
PPP, referee FTA tendency, back-to-back flag

```python
# Load and predict
from src.prediction.win_probability import load, predict
model = load("data/models/win_probability.pkl")
result = predict("BOS", "MIL", season="2025-26")
# {"home_win_prob": 0.61, "confidence_interval": [0.56, 0.66], ...}
```

**endQ3 Brier — honest version:** the famous endQ3 Brier 0.1191 figure is
**retracted** (two Q4-derived features leaked; the cited source reports 0.1354,
not 0.1191). Leak-free walk-forward endQ3 Brier: **~0.141** after removing
`halftime_pace_shift` and `trailing_team_q4_usg_hhi` from `build_quarter_features.py`.

---

### Player Prop Models

**Primary dispatch:** `src/prediction/prop_model_stack.py` — `stack_predict()`
**Fallback:** `src/prediction/player_props.py` — `predict_props()`
**Files:** `data/models/props_{stat}_v2.json` (v2 active; v1 retained as fallback)

```python
from src.prediction.prop_model_stack import stack_predict
result = stack_predict("Jayson Tatum",
                       game_context={"away_team": "MIL", "season": "2025-26"})
# result.predictions → {"pts": 27.4, "reb": 8.1, "ast": 4.8, ...}
# result.confidence  → 0.82
# result.suppressed  → False (True if DNP risk > 0.40)
```

#### Architecture by Stat

For five of the seven stats a median (q50) model had the lower absolute error in development tests, so it is used there.

| Stat | Primary model | Reason noted at the time |
|------|-------------|--------------|
| PTS | sqrt+Huber XGB/LGB + 5-seed MLP, NNLS | High variance; NNLS balances |
| REB | LGB q50 (log1p) | Right-skewed; median is the better point estimate |
| AST | log1p XGB+LGB + multitask MLP, NNLS | Q50 + multitask share signal |
| FG3M | XGB q50 (log1p) | Discrete count; median beats mean |
| BLK | XGB q50 (log1p) | Largest gain in development: -16% MAE |
| TOV | XGB q50 (log1p) | log1p transform reduces impact of outlier games |
| STL | XGB q50 (log1p) | R²=0.18 — do not size aggressively |

**Dispatch logic** (`prop_pergame.py::_USE_Q50_STATS`):
```python
_USE_Q50_STATS = {"reb", "fg3m", "stl", "blk", "tov"}
# AST + PTS use the NNLS-stacked ensemble
```

#### Quantile Intervals

`data/models/quantile_calibration.json` — per-stat q10/q90 scale factors for 80%
empirical coverage. `src/prediction/quantile_calibration.py` applies the calibration.

#### Conformal Prediction Intervals

**Module:** `src/prediction/conformal_props.py` — `ConformalPredictor`

Split conformal intervals. Coverage holds on average if new games behave like the calibration games:

```python
from src.prediction.conformal_props import ConformalPredictor

cp = ConformalPredictor()
cp.calibrate(y_holdout, model.predict(X_holdout))
lo, hi = cp.predict_interval(y_hat=22.5, coverage=0.80)
# Only bet when interval_width < 1.5 × vig_width (rule of thumb)
```

The interval `[y_hat ± q]` covers the true value at the chosen rate only if calibration and new games are
exchangeable (their order carries no information). Games are ordered in time and seasons change, so that can fail:
measured coverage varies by stat and window ([known limitations](KNOWN_LIMITATIONS.md#quantile-coverage)). `q` is the empirical
quantile of absolute residuals on the calibration holdout.

---

### In-Play Residual Stack

**Primary entry point:** `src/prediction/live_engine.py` — `project_from_snapshot()`

Architecture: layered residual stack on top of the pregame base model.

```
pregame base prediction (q50)
  + endQ1 period snapshot head    (SHIPPED, cycle 106a)
  + endQ2 period snapshot head    (SHIPPED, cycle 106a)
  + foul_change residual          (SHIPPED: PTS -0.24 on foul stratum)
  + blowout_flip residual         (SHIPPED: data/models/blowout_residual.lgb)
  + heat_check shrinkage          (SHIPPED: stratified dispatch)
  + learned Q4 minute trajectory  (SHIPPED, cycle 110: PTS -0.2312 MAE)
  = live projection
      + calibrated q10/q90 bands  (80% empirical coverage)
```

Rejected: endQ3 period head (2/7 stats, did not meet ≥4/7 ship gate).

**Ship gate for period heads:** 4/4 walk-forward folds positive AND production
single-split positive AND ≥4/7 stats win. Cycle 105a (play_probability) failed
correctly: WF 4/4 on only 2/7 stats → rejected.

#### In-Play Usage

```python
from src.prediction.live_engine import project_from_snapshot

# Snapshot: dict with period, minutes_played, current_pts, current_reb, ...
proj = project_from_snapshot(player_id=2544, game_id="0022400512", snapshot=snapshot)
# proj.pts, proj.reb, proj.ast, ... (projected final stats)
# proj.intervals → {pts: (lo, hi), ...}  (80% calibrated bands)
```

---

### xFG (Expected Field Goal)

**File:** `data/models/xfg_v1.pkl`
**Brier score:** 0.226 on 221,866 shots (3 seasons)
**Stack:** `data/models/xfg_cv_stack.pkl` (CV-augmented; gated on CV data availability)

Features: shot distance, court zone, nearest defender distance, shot angle,
fatigue proxy, game clock, shot clock.

```python
# Via API: GET /predictions/shot?defender_dist=3.1&shot_angle=45&court_zone=paint
# → {"probability": 0.487, "model": "xfg_v1", ...}
```

---

### Supporting Models

| Model | File | Algorithm | Key metric |
|-------|------|-----------|------------|
| DNP predictor | `data/models/dnp_model.pkl` | LogisticRegression | AUC 0.979 (private metrics file, not checkable here) |
| Matchup model | `data/models/matchup_model.json` | XGBoost | R² 0.796 |
| Overtime probability | `data/models/overtime_probability.pkl` | Classifier | — |
| Referee FTA tendency | `data/nba/ref_fta_tendency.json` | Lookup table | Integrated into win-prob features |
| Age curve | `data/models/age_curve_model.pkl` | Regression | — |
| Altitude impact | `data/models/altitude_model.pkl` | Regression | — |
| Back-to-back | `data/models/back_to_back_model.pkl` | XGBoost | — |
| Injury risk | `data/models/injury_risk.pkl` | XGBoost | — |
| Injury return | `data/models/injury_return.pkl` | XGBoost | — |
| Load management | `data/models/load_management.pkl` | Logistic | — |
| Line movement | `data/models/line_movement_predictor.pkl` | — | Sharp-money detector |
| Breakout predictor | `data/models/breakout_predictor.pkl` | XGBoost | — |
| Foul trouble | `data/models/foul_trouble.pkl` | — | — |
| Garbage time | `data/models/garbage_time.pkl` | — | — |
| Rotation predictor | `data/models/rotation_predictor.pkl` | — | — |
| Soft book lag | `data/models/soft_book_lag.pkl` | — | Sharp-window timing |
| CV-derived (Tier 4/5) | `data/models/tier4_*.pkl`, `tier5_*.pkl` | — | Waits for basketball tracking data; no forecast gain was shown |

**Model registry:** `data/models/model_registry.json` — central manifest tracking
model lineage, data windows, and metrics. 7 models registered.

---

### De-Vig Engine

**Module:** `src/prediction/devig.py`

Four de-vig methods implemented from scratch:

| Method | Notes |
|--------|-------|
| **Shin (1992)** | Default; insider-trading model; numerically stable bisection solver |
| Proportional (alias `additive`) | Each implied probability divided by their sum |
| Multiplicative | Log-linear |
| Power | Exponent shrinkage |

```python
from src.prediction.devig import shin_devig_pair

fair_over, fair_under = shin_devig_pair(over_odds=-115, under_odds=-105)
# about 0.511 and 0.489: the raw prices imply 0.535 + 0.512, a margin of 0.047
```

A public version with its own test is in
[shin.py](../scripts/platformkit/eval_gate/shin.py) and [test_shin.py](../scripts/platformkit/eval_gate/test_shin.py).

---

### Kelly Sizing + CLV

**Module:** `src/prediction/betting_portfolio.py` — `kelly_corr()`

```
b = net decimal odds (decimal odds minus 1)
full_kelly = (win_prob * b - (1 - win_prob)) / b     # zero or less: no bet
stake      = 0.25 * full_kelly                       # a quarter of Kelly
stake      = min(stake, 0.04)                        # at most 4% of the bankroll per bet
# at most 20 open bets; sizing stops after a 15% drawdown
```

These values were read from the private code on 2026-12-30. The code can shrink a stake for correlated bets, but its
saved correlation matrix is not used (the bet selector does not pass the open exposure), so today bets are treated as independent. All of it is paper only
([risk framework](risk-framework.md)).

**CLV tracking:** `src/prediction/betting_portfolio.py` records predicted prob
vs Pinnacle closing line when available. Historical Gate 1 ran on DK/FD/MGM/BetRivers
closes (8,360 bets); no Pinnacle closing-line
reading existed as of 2026-10-23, the last published summary ([packet section 5](JOB_EVIDENCE_PACKET.md)).

---

## Model Registry and File Map

| File | Purpose |
|------|---------|
| `data/models/model_registry.json` | Central manifest: lineage, data windows, metrics |
| `data/models/quantile_pergame_metrics.json` | Walk-forward MAE + coverage_80 per stat |
| `data/models/quantile_calibration.json` | Per-stat q10/q90 scale factors |
| `data/models/win_prob_metrics.json` | Win-prob evaluation metrics |
| `data/models/game_models_metrics.json` | Game-level model evaluation |
| `data/models/dnp_model_meta.json` | DNP model metadata |
| `data/models/gate1_results_summary.json` | Real-Vegas Gate 1 (8,360 bets, DK/FD/MGM/BetRivers) |
| `data/cache/pregame_oof.parquet` | Predictions for games held out of training |
| `data/models/edge_isotonic_*.joblib` | Per-stat isotonic calibration of the model-minus-price gap |

---

## Planned (Data-Blocked)

A plan from spring 2026. These models needed more tracked basketball games and were never trained; basketball
tracking has been paused since 2026-09-17.

### CV Behavioral (requires 20+ A/B-grade games)

- **xFG v2 (Full Spatial):** closeout speed + shot-clock at release + fatigue penalty → target Brier 0.200
- **Play-type classifier:** ISO / P&R / Spot-up / Cut / Transition from CV event sequence
- **Spacing rating → scoring efficiency**

### Prop models with tracking features

All 7 prop models will retrain with `drives_per_36`, `box_out_rate`,
`off_ball_distance_per_36`, `closeout_speed_allowed` when sufficient CV game
coverage exists. Earlier text gave their importance as about zero. No tracking data was present in that file, so importance was not measured, and no forecast gain was shown ([known limitations](KNOWN_LIMITATIONS.md#cv-signal-lift-in-production--shap--0)).

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
