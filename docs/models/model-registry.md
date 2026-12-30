# Model Registry — 56 Named NBA Models and Their Status

> **Status:** NBA model list of spring 2026, corrected 2026-12-30. Kept as a record of what was built, stubbed or planned. Of the 56 names, 24 were trained and in use at the time; the video, news and sequence tiers were never finished.

**On this page:** [Architecture](#architecture) - [Tier 1 — NBA API Only (13 models, SHIPPED)](#tier-1--nba-api-only-13-models-shipped) - [Tier 2 — Shot Chart Data (5 models, SHIPPED)](#tier-2--shot-chart-data-5-models-shipped) - [Tier 2B — Lifecycle + Betting Signals (6 models, SHIPPED)](#tier-2b--lifecycle--betting-signals-6-models-shipped) - [Tier 3 — 20+ CV Games (10 models, RETRAIN AT 80 GAMES)](#tier-3--20-cv-games-10-models-retrain-at-80-games) - [Tier 4 — 50+ CV Games (8 models, RETRAIN AT 80 GAMES)](#tier-4--50-cv-games-8-models-retrain-at-80-games) - [Tier 5 — NLP / Feedback Loop (7 models, PHASE 9)](#tier-5--nlp--feedback-loop-7-models-phase-9) - [Tier 6 — 200+ CV Games (7 models, PHASE 33)](#tier-6--200-cv-games-7-models-phase-33) - [Artifact Inventory - files on disk, by role](#artifact-inventory---files-on-disk-by-role) - [Model Serving](#model-serving)

*Grouped by the data each needs. 56 is the number of names on this page, not of models in use. The model files and code are in the private repository.*

**What stands today:** the player-stat errors in [JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md) section 3. The win-probability run below has a saved result
file, but its combined figures are optimistic, for the reason given under the table. R² and ECE values in
the tier tables are development figures with no saved result file.

### The win-probability model, fold by fold

Five base models train on earlier games. They are then combined with weights fitted on the games being scored. Lower Brier is better.

| Fold | Games trained on | Games scored | Winner picked, combined (optimistic) | Brier, combined (optimistic) | XGBoost | LightGBM | Logistic | Neural net | Naive Bayes |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 982 | 491 | 0.737 | 0.1861 | 0.1888 | 0.1883 | 0.2342 | 0.2174 | 0.3588 |
| 3 | 1,473 | 491 | 0.676 | 0.2049 | 0.2176 | 0.2165 | 0.2131 | 0.2161 | 0.3070 |
| 4 | 1,964 | 491 | 0.715 | 0.1880 | 0.1977 | 0.1929 | 0.2020 | 0.1940 | 0.2674 |
| **Mean** | | | **0.709** | **0.1930** | | | | | |

**Read the combined column as optimistic.** The five base models train on earlier games only, but the weights that combine
them are fitted on the same 491 games the fold is scored on, and XGBoost and LightGBM also stop training on those games. A lower
combined score than each single model is therefore expected from the fit; it is not evidence that combining helps on new games.
No separate test games were kept. The [model card](../evidence/model_cards/nba_winprob_nnls_stack.md) says the same about the weights.

Source: [winprob_walk_forward_results.json](../../results/winprob_walk_forward_results.json). The file holds no market price. The comparison with the
close uses another model, a rating system, and is in [scoreboard.md](../scoreboard.md).

---

## Architecture

The 56 models are organized into 6 data-requirement tiers. Tier determines when retrain is warranted, not model importance.

| Tier | Data gate | Count | Algorithm | Production gate |
|------|-----------|-------|-----------|-----------------|
| 1 | NBA API only | 13 | XGBoost + Ridge stacker | Shipped |
| 2 | Shot chart data | 5 | XGBoost | Shipped |
| 2B | Lifecycle + betting signals | 6 | XGBoost / logistic | Shipped |
| 3 | 20+ CV games | 10 | XGBoost | Retrain gate: 80 games |
| 4 | 50+ CV games | 8 | XGBoost | Retrain gate: 80 games |
| 5 | NLP / feedback loop | 7 | XGBoost / logistic | Requires NLP pipeline |
| 6 | 200+ CV games | 7 | LSTM + ensemble | Requires 200+ game corpus |

**Model registry file:** `data/models/model_registry.json`

---

## Tier 1 — NBA API Only (13 models, SHIPPED)

Trained on NBA API data only.

| Model | Target | R² | MAE | ECE | Notes |
|-------|--------|-----|-----|-----|-------|
| pts_prop | Points O/U | 0.41 (holdout) | 4.12 | 0.021 | Largest sample |
| reb_prop | Rebounds O/U | 0.40 | 2.1 | 0.028 | Solid; reb is noisier than pts |
| ast_prop | Assists O/U | 0.46 | 1.7 | 0.024 | |
| fg3m_prop | 3PM O/U | 0.28 | 1.0 | 0.035 | 3PM has high variance |
| tov_prop | Turnovers O/U | 0.25 | 1.1 | 0.041 | Moderate signal |
| blk_prop | Blocks O/U | 0.18 | 0.6 | 0.056 | Low R²; rare event |
| stl_prop | Steals O/U | 0.09 | 0.7 | 0.071 | Near-zero signal; Poisson-ish |
| win_prob | Win probability | — | — | — | Calibrated; XGBoost |
| game_total | Game O/U | — | — | — | Pace model |
| spread | Point spread | — | — | — | Game-level |
| lineup_net | Lineup net rating | — | — | — | Feeds lineup weighting |
| blowout_prob | Blowout probability | — | — | — | Garbage time trigger |
| team_pace | Actual team pace | — | — | — | Feeds pts/possession calc |

**These are older development figures, not the current holdout.** The audited production-model holdout (20,354 player-games) is MAE PTS 4.83, REB 1.92, AST 1.39, FG3M 0.89, STL 0.71, BLK 0.44, TOV 0.89; see [JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md) section 3.

**Steals note:** the low R² (0.09) is expected for a count that averages under one a game: most of the variation is chance. The model is kept because the simulator needs a distribution for steals, not because it predicts them well.

---

## Tier 2 — Shot Chart Data (5 models, SHIPPED)

| Model | Target | Performance | Notes |
|-------|--------|-------------|-------|
| xfg_model | Expected FG% by zone | Brier score 0.226 | Feeds pts model as feature |
| shot_quality_v1 | Shot quality score | — | Spatial shot rating |
| zone_tendency | Player shot zone preference | — | Situational |
| shot_creation | Self-created vs assisted shots | — | Catch-and-shoot probability |
| fta_rate | Free throw attempts per possession | — | Referee interaction model |

---

## Tier 2B — Lifecycle + Betting Signals (6 models, SHIPPED)

Trained but not yet generating standalone betting signal at volume. They filter `bet_selector.py` output rather than producing bets independently.

| Model | Target | Notes |
|-------|--------|-------|
| load_management | Probability of rest decision | Binary classifier |
| injury_return | Expected performance on return from injury | Regression |
| injury_risk | Probability of in-game injury exit | Risk model |
| breakout_predictor | Probability of above-expected game | Positive deviation |
| public_fade | "Fade the public" signal | Market timing |
| soft_book_lag | Books lagging market consensus | Execution timing |

---

## Tier 3 — 20+ CV Games (10 models, RETRAIN AT 80 GAMES)

These models were meant to add features from video. Seven games had complete video features, out of about 85 tracked (June 2026), which is too few to
judge anything. The planned retrain at 80 games did not run: the pipeline has been paused since 2026-09-17. The R² columns are development figures and targets.

| Model | Target | R² noted then | Target R² | Key CV features |
|-------|--------|------------|-----------|----------------|
| pts_cv | Points (with spatial) | 0.47* | ≥ 0.55 | defender_distance, spacing_score |
| reb_cv | Rebounds (with spatial) | 0.40* | ≥ 0.48 | paint_density, off-ball movement |
| ast_cv | Assists (with spatial) | 0.46* | ≥ 0.54 | spacing_score, handler_isolation |
| fg3m_cv | 3PM (with spatial) | 0.28* | ≥ 0.36 | spacing_score, closeout_speed |
| contested_shot | Contested FG% | — | — | defender_distance, contest_angle |
| open_shot | Open FG% | — | — | spacing_score |
| transition_pts | Transition vs half-court scoring | — | — | transition_flag |
| paint_scoring | Points in paint | — | — | paint_density |
| catch_shoot_3p | C&S 3P% | — | — | catch_shoot_flag |
| fatigue_decay | Performance vs legs_fatigue | — | — | legs_fatigue |

*Same small sample. Rebounds, assists and threes equal the values without video in Tier 1; points differ (0.47 against 0.41), on a sample too small to read.

**No Tier 3–4 model is added to live sizing until a CV A/B test confirms Δ R² ≥ +0.05 on holdout.**

---

## Tier 4 — 50+ CV Games (8 models, RETRAIN AT 80 GAMES)

Trained stubs requiring larger CV sample for meaningful training.

| Model | Target | Status |
|-------|--------|--------|
| scheme_classification | Team offensive scheme per possession | Stub |
| pnr_outcome | PnR ball-handler vs roller outcome | Stub |
| off_ball_quality | Off-ball player contribution | Stub |
| spacing_efficiency | Lineup spacing → 3P opportunity rate | Stub |
| blowout_lineup | Lineup changes in blowout scenarios | Stub |
| intraday_drift | Player performance vs morning-set line | Stub |
| matchup_cv | Per-matchup CV-adjusted performance | Stub |
| shot_trajectory | FG% from trajectory features | Stub |

---

## Tier 5 — NLP / Feedback Loop (7 models, PHASE 9)

| Model | Target | Status |
|-------|--------|--------|
| injury_severity_clf | Injury severity from report text | Partial |
| dnp_probability | P(DNP) from current injury status | Partial |
| lineup_confirmation | P(lineup confirmed at tipoff) | Planned |
| reporter_credibility | Credibility score for injury sources | Partial |
| rest_prediction | P(star player resting today) | Planned |
| sentiment_analysis | Press conference / media tone | Planned |
| edge_decay_classifier | Detecting when a model edge is decaying | Planned |

---

## Tier 6 — 200+ CV Games (7 models, PHASE 33)

| Model | Target | Notes |
|-------|--------|-------|
| live_win_prob_lstm | In-play win probability | LSTM; requires sequential game state |
| prop_pricing_lstm | Full prop distribution from LSTM | Sequential game-state encoding |
| player_impact | True player impact (with/without) | Network model |
| game_script_lstm | Game script prediction | Sequence model |
| lineup_embedding | Deep lineup compatibility | Transformer-based |
| spatial_sequence | Spatial-temporal possession sequence | STGNN |
| fatigue_sequence | Player fatigue trajectory | LSTM on running distance |

These require 200+ CV games for meaningful LSTM sequence training. Code is scaffolded (`data/models/live_win_prob_lstm.pt` is a placeholder). None has been trained.

---

## Artifact Inventory - files on disk, by role

The central manifest is `data/models/model_registry.json` (lineage, data windows,
metrics). The load-bearing artifacts the serving graph actually reads:

| Role | Artifact path(s) | Produced by | Read by |
|------|------------------|-------------|---------|
| Win-prob 5-way stack | `data/models/win_probability.pkl` (XGB raw bytes + LGB/LR/MLP-list/NB + NNLS weights + isotonic calibrator) | `win_probability.train()` | `win_probability.load()` / `predict()` |
| Win-prob metrics | `data/models/win_prob_metrics.json` (acc, Brier, per-base Brier, `w_xgb..w_nb`, `meta_fit_source`, seasons) | `_save_metrics()` | dashboards / docs |
| Prop root models | `data/models/props_{stat}.json` (XGB), `props_lgb_{stat}.pkl`, `props_cb_{stat}.cbm` | `prop_pergame` trainers | `prop_model_stack.predict_base_learner()` |
| Prop q50 backends | `quantile_pergame_{stat}_q50.json` (XGB), `quantile_pergame_lgb_{stat}_q50.pkl` (LGB) | `prop_quantiles` | `prop_pergame._load_q50_model()` |
| Prop WF metrics | `quantile_pergame_metrics.json` (MAE + coverage_80 per stat) | walk-forward eval | docs / monitoring |
| Interval calibration | `quantile_calibration.json` (per-stat q10/q90 scale `s`) | `quantile_calibration` grid search | `quantile_calibration.apply()` |
| Ridge meta-correction | `prop_stack_meta.json` (`coef`, `intercept` per stat) | `prop_model_stack.train_meta()` | `stack_predict()` |
| Over/under win-prob calib | `calibration_win_{stat}.joblib` | `CalibrationLayer.train_win_prob()` | `CalibrationLayer.win_prob()` |
| Cohort calibrator | `cohort_calibrator.pkl` | `train_cohort_calibration()` | `_get_cohort_calibrator()` |
| Segment Platt | `segment_calibrator.pkl` | `SegmentCalibrator.save()` | `SegmentCalibrator.calibrate()` |
| Edge isotonic | `edge_isotonic_*.joblib` (per stat) | edge calibration | `betting_edge` |
| Quarantine state | `quarantine_state.json` | monitoring loop | `stack_predict()` |
| xFG | `xfg_v1.pkl`, `xfg_cv_stack.pkl` (CV-gated) | xFG trainer | shot-prob endpoint |
| OOF predictions | `data/cache/pregame_oof.parquet` (byte-identical to calibration frame) | walk-forward | MAE verification |

**Honest artifact caveats (do not gloss over):**

- `prop_residuals.json` is the file that the Ridge meta, the isotonic over/under calibrators and the
  Kelly correlation matrix train from. A version from 2026-05-26 exists; the planned one, rebuilt from the
  80-game video run, was never made. Calibration was recorded as running largely as identity passthrough.
  The correlation matrix is filled, but the bet selector does not pass the open exposure, so bets are sized as if
  independent ([KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md#kelly-correlation-matrix-unpopulated)).
- The `live_win_prob_lstm.pt` (Tier 6) is a **placeholder**, not a trained model.
- Tier 3 R^2 values come from the small video sample described above, and no gain
  from video features has been measured.

> **Honesty rail.** Registry counts and R^2 values are model-quality / calibration
> metrics. They are not edge or ROI claims, and several headline figures (the
> retracted +18.38% ROI, endQ3 Brier 0.119, +54% in-play) are documented
> measurement artifacts - see [`../ML_MODELS.md`](../ML_MODELS.md) "Self-Caught
> Leaks" and [`../JOB_EVIDENCE_PACKET.md`](../JOB_EVIDENCE_PACKET.md).

---

## Model Serving

All Tier 1–2B models are registered in `data/models/model_registry.json` and served via `api/main.py` *(private repository)*.

**API endpoints** (private service; the public site has no server behind it):
- `POST /predict/player-props` — batch prediction for a slate
- `GET /predict/win-probability` — game win probability
- `GET /predict/game-total` — over/under for game
- `POST /portfolio/kelly-size` — Kelly-fractional bet sizing
- `GET /portfolio/positions` — current active positions
- `GET /lines/current` — live lines from Odds API
- `GET /health` — system health
- `GET /models/registry` — list all registered models
- `GET /calibration/metrics` — current ECE and calibration stats

---

*See [feature-inventory.md](feature-inventory.md) for what goes into each model. See [calibration.md](calibration.md) for how model outputs are calibrated. See [cv-pipeline.md](../architecture/cv-pipeline.md) for how CV features are generated.*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](../INDEX.md) - [Home](../../README.md) - [Glossary](../GLOSSARY.md)
