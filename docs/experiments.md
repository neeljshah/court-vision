# Experiments Log

> **Status:** historical log, March 2026, kept as a record; checked 2026-12-30. Not current: the results that stand are in [scoreboard.md](scoreboard.md) and [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md). Except for the win-probability files, no figure below has a saved result file in this repository.

**On this page:** [Win Probability Model](#win-probability-model) - [Player Prop Models](#player-prop-models) - [xFG (Expected Field Goal)](#xfg-expected-field-goal) - [Matchup Model](#matchup-model) - [CLV Backtest](#clv-backtest) - [Pipeline Performance](#pipeline-performance) - [Tracking Quality](#tracking-quality) - [Feature Importance Rankings (Cross-Model)](#feature-importance-rankings-cross-model)

This document tracks model experiments, architecture iterations, and their measured results. Each entry records what was tested, the outcome, and what was learned.

---

## Win Probability Model

### EXP-001: Initial XGBoost Win Probability (2026-03-17)

**Goal:** Train pre-game win probability model on 3 seasons of NBA data.

**Features (68 total, per `feature_cols` in `data/models/win_probability.pkl`):**
- Team offensive/defensive/net rating (last 30 days)
- Pace, eFG%, TS%, TOV% (season-to-date)
- Home/away flag
- Days rest (both teams)
- Back-to-back flag (both teams)
- Travel distance since last game
- Head-to-head last 3 meetings win rate
- Recent form: last 10 games win rate
- (feature set has since grown from the original 27 to 68; see the pickle's `feature_cols` for the full current list)

**Training data:** 2,455 games across 2 seasons (2023-24, 2024-25) (`data/models/win_prob_metrics.json`)

**Validation:** single split for the table below

**Results:**
| Metric | Value |
|--------|-------|
| Accuracy | **71.69%** |
| Brier Score | **0.1880** |
| Log Loss | 0.618 |
| AUC-ROC | 0.72 |

(Accuracy/Brier per `data/models/win_prob_metrics.json`, current model; Log Loss/AUC-ROC are from the original 2026-03-17 run and have not been re-measured against the current model.)

**Baseline comparison:**
- The table above is a single-split result. The 3-fold figures are 0.709 accuracy and 0.193 Brier, both optimistic for the reason given under the next table ([winprob_walk_forward_results.json](../results/winprob_walk_forward_results.json)). An earlier market baseline of about 67.5% was listed here with no artifact and on no stated game set, so it is not a comparison with the market
- Interpretation: matching the devigged close is the honest bar here, not beating it -- see `docs/JOB_EVIDENCE_PACKET.md` for what is currently claimable. CV features (Phase 7) + behavioral features (Phase 4.6) were the planned next steps.

**The walk-forward run, fold by fold** (base models train on earlier games; the combining weights do not; lower Brier is better):

| Fold | Games trained on | Games scored | Winner picked, combined (optimistic) | Brier, combined (optimistic) | XGBoost | LightGBM | Logistic | Neural net | Naive Bayes |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 982 | 491 | 0.737 | 0.1861 | 0.1888 | 0.1883 | 0.2342 | 0.2174 | 0.3588 |
| 3 | 1,473 | 491 | 0.676 | 0.2049 | 0.2176 | 0.2165 | 0.2131 | 0.2161 | 0.3070 |
| 4 | 1,964 | 491 | 0.715 | 0.1880 | 0.1977 | 0.1929 | 0.2020 | 0.1940 | 0.2674 |
| **Mean** | | | **0.709** | **0.1930** | | | | | |

**Read the combined column as optimistic.** The five base models train on earlier games only, but the weights that combine
them are fitted on the same 491 games the fold is scored on, and XGBoost and LightGBM also stop training on those games. A lower
combined score than each single model is therefore expected from the fit; it is not evidence that combining helps on new games.
No separate test games were kept. The [model card](evidence/model_cards/nba_winprob_nnls_stack.md) says the same about the weights.

The combined score varies between folds with a standard deviation of 0.0084. There is no market price in this file, so it says
nothing about the close.

**Top features (SHAP):**
1. home_net_rtg (last 30 days) — 18% importance
2. away_net_rtg (last 30 days) — 16% importance
3. home_team_def_rtg — 11%
4. rest_days_home — 9%
5. travel_miles_away — 7%
6. head_to_head_win_rate — 6%

**Notes:**
- sklearn version mismatch caused ISSUE-016 (retrain required after conda env update)
- Model saved to `data/models/win_probability.pkl`

---

### EXP-002: Win Probability — Retrain with ref + synergy features (Phase 4.6)

**Status:** 🔲 Planned (this entry has not been revisited since 2026-03-19; no evidence in the codebase that this retrain was run -- treat as unconfirmed, not necessarily still queued)

**Hypothesis:** Adding ref_pace_tendency and synergy matchup data will improve accuracy by ~2-3%.

**Features to add:**
- ref_pace_tendency (assigned referee's historical pace)
- ref_fta_tendency (assigned referee's historical FTA rate)
- synergy_pts_per_poss (offensive efficiency by play type for key starters)
- defender_zone_fg_allowed (matchup-level zone defense metrics)

**Target:** 70-71% accuracy

---

## Player Prop Models

### EXP-003: Prop Models v1 — 219 Features (2026-03-18)

**Goal:** Train 7 player prop prediction models (pts/reb/ast/fg3m/stl/blk/tov).

**Architecture:**
- Algorithm: LightGBM regressor (`n_features_in_` = 219 in `data/models/props_lgb_pts.pkl`; feature set has grown from the original 30 since this entry was written)
- Training: walk-forward validation (same methodology as EXP-001)
- Output: predicted stat value + confidence interval (P25/P75 from prediction variance)

**Feature groups:**
1. Season averages (pts_avg, reb_avg, ast_avg, min_avg, fg_pct, 3pt_pct)
2. Rolling form (last5_pts, last10_pts, last15_pts, last20_pts)
3. Advanced stats (ts_pct, usg_rate, off_rtg, def_rtg, efg_pct)
4. BBRef extended (bpm, vorp, ws_per_48) — added in this version
5. Schedule context (rest_days, back_to_back, travel_miles)
6. Contract context (contract_year flag) — added in this version
7. Opponent context (opp_def_rtg, opp_pts_allowed_to_position)

**Results:**
> **Do not quote the MAE tables in this entry.** These March 2026 figures have not been reproduced. The current per-game holdout MAE is PTS 4.83, REB 1.92, AST 1.39, FG3M 0.89 ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 3).

| Model | MAE as recorded in March 2026 | R² |
|-------|-----------------|-----|
| Points | **0.32** | 0.92 |
| Rebounds | **0.11** | 0.94 |
| Assists | **0.09** | 0.93 |
| 3PM | **0.09** | 0.91 |
| Steals | **0.07** | 0.90 |
| Blocks | **0.05** | 0.92 |
| Turnovers | **0.08** | 0.91 |

**Top features for points model (SHAP):**
1. pts_last5_avg — 22% importance
2. pts_season_avg — 18%
3. usg_rate — 14%
4. min_avg — 11%
5. ts_pct — 8%
6. opp_def_rtg — 7%
7. rest_days — 4%
8. contract_year — 2% (modest but meaningful on high-contract players)

**Comparison vs. baseline (season average only):**
| Model | Baseline MAE | Model MAE | Improvement |
|-------|-------------|-----------|-------------|
| Points | 0.51 | 0.32 | -37% |
| Rebounds | 0.18 | 0.11 | -39% |
| Assists | 0.15 | 0.09 | -40% |

**Notes:**
- Contract year flag: about 2% better on stars in a contract year, as logged (a handful of seasons, not a test)
- BBRef BPM slightly more predictive than NBA net_rtg alone for props
- Rest days + travel: about 4% of the model's importance, as logged. Rest signals were later rejected against the close

---

### EXP-004: Prop Models v2 — 52 Features (Phase 4.6)

**Status:** 🔲 Planned (this entry has not been revisited since 2026-03-19; the live props model has since grown to 219 features, but no evidence ties that growth to this specific feature list -- treat as unconfirmed)

**Hypothesis:** Adding 22 features from already-cached but unwired data will reduce MAE by ~30%.

**New features being added:**
- VORP, WS/48 (BBRef)
- Hustle deflections, screen assists (NBA Hustle)
- On/off net rating (NBA Tracking)
- Synergy pts/poss by play type
- Defender zone FG% allowed, matchup_fg_allowed
- contested_shot_pct, pull_up_pct, catch_and_shoot_pct, avg_defender_dist
- shot_zone_tendency_entropy
- cap_hit_pct (from contracts)
- games_in_last_14
- ref_fta_tendency, ref_pace_tendency
- shot_clock_pressure_score, fatigue_penalty
- momentum_shift_flag, scoring_run_length

**Target:**
| Model | March 2026 MAE (not reproduced) | Target MAE |
|-------|------------|-----------|
| Points | 0.32 | ~0.22 |
| Rebounds | 0.11 | ~0.07 |
| Assists | 0.09 | ~0.06 |

---

## xFG (Expected Field Goal)

EXP-005 and EXP-006: the chance that a shot goes in. Moved to [experiments-shots-matchups.md](experiments-shots-matchups.md#xfg-expected-field-goal).

## Matchup Model

EXP-007: scoring against a given defender. Moved to [experiments-shots-matchups.md](experiments-shots-matchups.md#matchup-model).

---

## CLV Backtest

### EXP-008: Closing Line Value Baseline (2026-03-18)

**Goal:** Establish a baseline. Despite the title, no closing line was used, so this is not a closing-line-value test.

**Method:** Use actual game margins as ground truth. Predict game winner from current win probability model. Measure:
- What % of predictions correctly identified the winner
- Average absolute error vs. actual point margin

**Results:**
| Metric | Value |
|--------|-------|
| Winner accuracy | **70.7%** |
| Average margin error (MAE) | **10.2 pts** |
| Games evaluated | **3,685** |

**Notes:**
- The study measured winner picks and margin error on 3,685 games. It measured no closing-line value: that needs a price recorded before the game and one at the close
- 70.7% winner accuracy on these games is not an edge: later tests against the devigged close found no pregame advantage (see [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md))
- Margin error of 10.2 pts is expected — game totals are inherently volatile
- It was meant as a baseline for closing-line tracking. It cannot serve as one, because it holds no prices
- Phase 4.6 goal: push winner accuracy to ~73% with 22 new features

---

## Pipeline Performance

### EXP-009: Processing Speed Benchmarks

**Hardware:** RTX 4060 (8.6GB VRAM), Intel i7-13700H, 32GB RAM

| Configuration | FPS | Notes |
|--------------|-----|-------|
| YOLOv8n, imgsz=1280 | 2.0 fps | ISSUE-021: bottleneck |
| YOLOv8n, imgsz=640 | 5.1 fps | After ISSUE-021 fix |
| YOLOv8n, imgsz=640 + embedding fix | **5.7 fps** | +12% from ISSUE-022 fix |
| YOLOv8x, imgsz=640 (target) | ~3.5 fps | Phase 2.5 (expected to detect more) |

**Key fix (ISSUE-021):** Dropped `imgsz` from 1280 → 640. The log's reason was that the small model gains nothing from a larger input. **A later test disagrees.**
On 2026-09-04 one AI model marked 143 foot positions on 15 frames of one women's basketball shot, in a stretch the record calls friendlier than the clip as a whole. Players found within 100 pixels:

| Model | Input size | Found, of 143 |
|---|---:|---:|
| YOLOv8n (the setting in use) | 640 | 25 |
| YOLOv8n | 1920 | 73 |
| YOLOv8x (larger model) | 1920 | 65 |

The test did not count wrong boxes or measure speed at 1920 ([record](evidence/tracking/g298_detector_capacity_and_input_resolution_2026-09-04.md)).

**Key fix (ISSUE-022):** Pre-compute `det["deep_emb"]` before the cost matrix loop. Was computing 256-dim embedding per match attempt, causing O(n²) GPU calls.

**Timeline per game type** (these timings do not agree with the frame rates above and have not been re-measured):
- 30-second clip: ~8 seconds
- 5-minute clip: ~1.5 minutes
- 20-minute period: ~6 minutes
- Full 48-minute game: ~6 hours

---

## Tracking Quality

### EXP-010: Phase 2 Tracking Quality Metrics (2026-03-16)

> These are estimates from watching clips in March 2026. No labelled ground truth exists, so none of the figures below is a measured
> result. A court map worked on selected footage and did not carry over to other footage
> ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 4).

**Baseline (before Phase 2 fixes):**
- Team separation accuracy: ~45% (all players labeled same team)
- ID switch rate: ~23% per possession
- Ball detection rate: ~51%
- Event detection (shots): 0 (EventDetector not firing)

**After Phase 2 fixes:**
- Team separation: ~87% (k-means warm-up clustering)
- ID switch rate: ~15% per possession
- Ball detection rate: ~78%
- Shot detection: ~17 per clip (EventDetector fixed)

**Phase 2.5 targets (never reached or tested):**
- Team separation: ~92% (pose keypoints + jersey OCR voting)
- ID switch rate: ~3% (ByteTrack)
- Ball detection: ~88%
- Position: the log aimed for 6 to 8 inches, from an assumed 12 to 15. Neither was ever measured, and the starting figure is withdrawn

---

## Feature Importance Rankings (Cross-Model)

Features that appear in top-5 importance for 3+ models:

| Feature | Models | Avg Importance |
|---------|--------|---------------|
| pts_last5_avg / relevant_stat_last5 | Props (all 7) | 22% |
| season_avg / usg_rate | Win prob, all props | 15-18% |
| home_net_rtg / team ratings | Win prob, game models | 16% |
| defender_distance | xFG, matchup | 14% |
| rest_days | Win prob, all props, game models | 4-9% |
| ts_pct / efg_pct | Props (pts, 3pm) | 8% |

**Interpretation:** Rolling form (last5) is the strongest predictor for props. Team quality metrics dominate game-level predictions. Rest and travel take 4-9% of the importance in each model. Importance inside a model is not a gain over the market: every rest signal was later rejected ([signal-inventory.md](signal-inventory.md#the-60-tested-classes-by-sport)).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
