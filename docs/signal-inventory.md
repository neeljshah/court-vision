# Signal Inventory

> **Status:** catalog written 2026-04 to 2026-07, checked 2026-12-30. Sections 1 to 7 list the inputs built for the NBA player models; section 8 is the test result: 60 candidate classes tested, none used.

**On this page:** [1. API Box-Score Features](#1-api-box-score-features) - [2. API Derived Features](#2-api-derived-features) - [3. CV Spatial Features](#3-cv-spatial-features) - [4. CV Temporal Features](#4-cv-temporal-features) - [5. CV Biomechanical Features](#5-cv-biomechanical-features) - [6. Market Microstructure Features](#6-market-microstructure-features) - [7. Sentiment / NLP Features](#7-sentiment--nlp-features) - [8. Discovered Signals — the SHIP / REJECT verdict catalog](#8-discovered-signals--the-ship--reject-verdict-catalog) - [Feature Count Summary](#feature-count-summary)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

Catalog of features built for CourtVision's NBA player models. Features are
grouped by data source tier. "Wired" means the feature is in the current training
set for at least one prop model. Feature counts are counted from the tables below; the exact column lists
are in src/features/feature_engineering.py *(private repository)*.

> **What this list is not.** A "wired" column is an input, not a measured gain. No model here scored better than the devigged closing price
> ([scoreboard.md](scoreboard.md)). The descriptive intelligence/atlas layer that feeds many of these features
> has shown no gain on the served model. No betting edge is claimed here. The single truth source
> for any number is [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md); retracted figures listed
> there are never reprinted as current. Sibling docs:
> [INTELLIGENCE.md](INTELLIGENCE.md) - [PLAYER_INTELLIGENCE.md](PLAYER_INTELLIGENCE.md) -
> [MEMORY_GRAPH.md](MEMORY_GRAPH.md) - [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

---

## 1. API Box-Score Features

**Source:** `nba_api` game logs, 2018-19 to present. Fetched by `src/data/nba_stats.py`.

| Feature | Definition | Source function | Wired |
|---------|-----------|----------------|-------|
| pts_L{3,5,10,20} | Points rolling mean, last N games | `add_rolling_features` | ✅ |
| reb_L{3,5,10,20} | Rebounds rolling mean | `add_rolling_features` | ✅ |
| ast_L{3,5,10,20} | Assists rolling mean | `add_rolling_features` | ✅ |
| fg3m_L{3,5,10,20} | 3PM rolling mean | `add_rolling_features` | ✅ |
| blk_L{3,5,10,20} | Blocks rolling mean | `add_rolling_features` | ✅ |
| stl_L{3,5,10,20} | Steals rolling mean | `add_rolling_features` | ✅ |
| tov_L{3,5,10,20} | Turnovers rolling mean | `add_rolling_features` | ✅ |
| min_L{3,5,10,20} | Minutes played rolling mean | `add_rolling_features` | ✅ |
| fg_pct_L10 | Field goal % rolling 10 | `add_rolling_features` | ✅ |
| ft_pct_L10 | Free throw % rolling 10 | `add_rolling_features` | ✅ |
| pts_season_mean | Season-to-date weighted mean | `add_rolling_features` | ✅ |
| regression_weight | Bayesian regression-to-mean weight | `compute_regression_weight` | ✅ |
| pts_max_L5 | Maximum pts in last 5 games | `add_rolling_features` | ✅ |
| usage_rate | Possession-end usage rate | `usage_rate_model.py` | ✅ |
| ts_pct | True shooting percentage | `true_shooting_model.py` | ✅ |
| per_100_pts | Points per 100 possessions | `add_per100_features` | ✅ |
| per_100_reb | Rebounds per 100 possessions | `add_per100_features` | ✅ |

**Total: 41 columns.**

---

## 2. API Derived Features

**Source:** Computed from `nba_api` game logs + schedule + lineup data.
Functions: `add_context_features`, `add_external_player_features`,
`get_home_away_splits` in `src/features/feature_engineering.py`.

| Feature | Definition | Source | Wired |
|---------|-----------|--------|-------|
| pace_diff | Team pace vs opponent pace differential | `add_context_features` | ✅ |
| team_implied_total | Vegas-implied team total from game total + spread | `add_context_features` | ✅ |
| opp_def_rtg_pos | Opponent defensive rating vs player's position | `add_context_features` | ✅ |
| back_to_back | 1 if game is second of back-to-back | `add_context_features` | ✅ |
| home_away | Home/away indicator | `get_home_away_splits` | ✅ |
| rest_days | Days since last game | `rest_day_model.py` | ✅ |
| altitude | Venue altitude above sea level (ft) | `altitude_model.py` | ✅ |
| travel_miles | Travel distance since last game | `travel_impact_model.py` | ✅ |
| ref_foul_rate | Referee crew historical foul rate | `add_external_player_features` | ✅ |
| lineup_net_rtg | Current 5-man unit net rating | `add_context_features` | ✅ |
| opp_lineup_net_rtg | Opponent current 5-man unit net rating | `add_context_features` | ✅ |
| injury_risk_score | Player injury risk index (days since return, workload) | `injury_risk.py` | ✅ |
| load_mgmt_flag | Load management probability | `load_management.py` | ✅ |
| schedule_strength | SOS over next 7 days | `add_context_features` | Partial |

**Total: 14 columns.**

---

## 3. CV Spatial Features

**Source:** Broadcast video, processed through the basketball pipeline (YOLOv8 → SIFT
homography → Kalman+Hungarian → colour-histogram re-ID → EasyOCR → EventDetector). The other appearance network, OSNet, had
general ImageNet weights and was the second choice. Rows describe tracker slots, not confirmed players.
Post-homography computation in `src/features/feature_engineering.py`::`compute_spatial_features`.

**~85 games tracked** and **7 games with full feature extraction** end-to-end
(defender_distance / spacing / fatigue): a folder count of June 2026, separate from the 241 games in the player-name step
([KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)). Target at the time: 80 CLEAN for the production CV-feature
gate (Tier 3/4 model retrain); that pipeline has been paused since 2026-09-17. Features marked "Partial" are in the model feature set but
carry imputed means for non-CV games.

| Feature | Definition | Source function | Wired |
|---------|-----------|----------------|-------|
| defender_distance | Meters to nearest defender at shot release (court coords) | `compute_spatial_features` | Partial |
| spacing_score | Convex-hull area of 4 off-ball offensive players, normalized to half-court | `add_momentum_features` | Partial |
| legs_fatigue | Cumulative running distance last 6 min, exponentially decayed | `add_fatigue_features` (via `add_external_player_features`) | Partial |
| spacing_advantage | Own team spacing minus opponent spacing (ft²) | `add_momentum_features` | Partial |
| nearest_opponent | Distance to nearest opponent player (ft) | `compute_spatial_features` | Partial |
| nearest_teammate | Distance to nearest teammate (ft) | `compute_spatial_features` | Partial |
| handler_isolation | Distance from the ball-handler to the nearest opponent | `compute_spatial_features` | Partial |
| team_centroid_x | X-position of team centroid relative to basket | `compute_spatial_features` | Partial |

**Total: 8 columns. No measured gain.** Earlier text gave these columns a model importance (SHAP) of about 0.
The private file behind it says that no video data was present when the model was trained, so it is not a reading
per feature ([KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)). The retrain that was to test them did not run.

defender_distance, spacing_score and legs_fatigue were the columns the project hoped would add most. That
hope has not been tested, and no court position behind them was checked against labelled truth. What more video would add
to a forecast is unknown.

---

## 4. CV Temporal Features

**Source:** Frame-level event detections aggregated over rolling windows. Computed by
`add_event_features` and `add_basket_features` in
src/features/feature_engineering.py *(private repository)*.

| Feature | Definition | Window | Wired |
|---------|-----------|--------|-------|
| shots_{N} | Shot attempts in last N frames | 5, 10, 20 | ✅ |
| passes_{N} | Pass events in last N frames | 5, 10, 20 | ✅ |
| dribbles_{N} | Dribble events in last N frames | 5, 10, 20 | ✅ |
| basket_dist_mean_{N} | Mean distance to basket over last N frames | 5, 10 | ✅ |
| drive_rate_{N} | Proportion of frames with player driving toward basket | 5, 10 | ✅ |
| pace_30 | Shots + turnovers per 30 frames (rolling) | 30 | ✅ |
| shot_quality_proxy | zone_weight × defender_factor × spacing_factor (composite) | — | ✅ |
| team_velocity_mean | Mean team movement speed (ft/frame) | frame-level | ✅ |
| opp_velocity_mean | Opponent mean movement speed | frame-level | ✅ |

**Total: 17 columns, available only for games that went through the paused video pipeline.** Distances and speeds
need a working court map; event counts do not.

---

## 5. CV Biomechanical Features

**Source:** Pose estimation and shot biomechanics, extracted by Phase 10.5
(`add_pose_features` in `src/features/feature_engineering.py`).

| Feature | Definition | Source | Wired |
|---------|-----------|--------|-------|
| ankle_x, ankle_y | Ankle joint coordinates from pose estimation | `add_pose_features` | Partial |
| contest_arm_angle | Angle of nearest defender's contest arm | `add_pose_features` | Partial |
| jump_detected | Binary: player in jump phase at shot release | `add_pose_features` | Partial |
| shot_arc | Inferred shot arc from wrist-to-ball trajectory | `add_pose_features` | Partial |
| body_lean | Torso lean angle at shot release | `add_pose_features` | Partial |
| contact_indicator | Binary: defensive contact detected | `add_pose_features` | Partial |

**Total: 7 columns. The code exists; the columns are not in the active feature set.**

---

## 6. Market Microstructure Features

**Source (design):** a paid odds service (dropped 2026-07-22), Pinnacle, Action Network. Collected by
`src/data/line_monitor.py` and `src/data/action_network.py`. Coverage varied by book, and DraftKings was blocked when last
checked in June 2026.

| Feature | Definition | Source | Wired |
|---------|-----------|--------|-------|
| pinnacle_no_vig_prob | Shin-devigged Pinnacle opening line probability | `betting_edge.py` | Partial |
| line_velocity | Pinnacle line movement per hour since open | `line_monitor.py` | Not in model |
| steam_flag | Binary: Pinnacle moved ≥0.5 pt in < 5 min | `line_monitor.py` | Not in model |
| public_pct | % of bets on one side (Action Network) | `action_network.py` | Not in model |
| vig_differential | Vig gap between Pinnacle and soft book | `betting_edge.py` | Partial |
| sharp_pct | % of money (not bets) on one side | `action_network.py` | Not in model |

**Total: 6 columns, used in `bet_selector.py` as filters for paper selections, not as model inputs.**

---

## 7. Sentiment / NLP Features

**Source:** Injury reports, beat reporter Twitter, press conferences. Processed by
`src/prediction/nlp_models.py` (Phase 9).

| Feature | Definition | Source | Wired |
|---------|-----------|--------|-------|
| injury_severity | Numeric injury severity score from NLP classifier | `nlp_models.py` | Partial |
| reporter_credibility | Beat reporter reliability score (historical accuracy) | `beat_reporter_credibility.py` | Partial |
| lineup_freshness | Hours since last official lineup announcement | `nlp_models.py` | Partial |
| dnp_probability | Probability of DNP (did not play) | `dnp_predictor.py` | ✅ |
| load_signal | NLP-detected load management language in pregame reports | `nlp_models.py` | Partial |

**Total: 5 columns. Coverage is partial because beat reporter
data collection is not fully automated. `dnp_predictor.py` (AUC 0.979, from a private metrics file, not checkable here) is the most
complete NLP model.**

---

## 8. Discovered Signals — the SHIP / REJECT verdict catalog

The features above are the *engineered* inputs. Separately, the self-improving loop's **ARM-A**
proposes **candidate signals**: simple transforms of the features above (base
signals) and combinations of two or more columns (joint signals). Each has to pass the gate below before it may enter a model.

### The gate (how a verdict is reached, leak-free)

This is the design of the gate. For the 60 classes below only the verdicts were kept, so I cannot show that each one went through
every step. By design a candidate must clear, in order:

1. **Expanding walk-forward** — trained only on the past, scored on the held-out future; no
   in-sample peeking.
2. **Null-shuffle permutation** — the label is permuted many times; the real lift must beat the
   permuted-null distribution, not just zero.
3. **Benjamini-Hochberg FDR** — across the whole candidate batch, controlling false-discovery rate
   so one lucky candidate in a large sweep is not mistaken for signal.
4. **>=2 independent corpora** — single-fold lifts are treated as artifacts, not promotions. A pass on local data is not a
   replication; that needs data the search has not seen.

### Verdict vocabulary

| Verdict | Meaning |
|---|---|
| **REJECT** | No lift survives the gate. Recorded, not hidden. It is the outcome of every class tested so far. |
| **DEFER** | The source data is not yet available (a builder is named that would unblock it); no claim either way. |
| **VARIANCE_ONLY** | Moves interval width / volatility, not the central prediction — display-only, never a Kelly signal. |
| **SHIP** | Lift survived this stage. **Still an UNVERIFIED CANDIDATE, not a claimed edge** — requires multi-fold WF, independent corpus, CLV grading, and cross-season hold-out before any edge language is permitted. |

### The 60 tested classes, by sport

None of the 60 was used: the record gives each class the verdict REJECT, with the devigged closing price as the
benchmark. The names are the class names in
the code: `Elo` is the team or player rating, `B2B` a game on consecutive days, `H2H` earlier meetings, `Lam`
expected goals, `Bo5` best of five sets, `Surf` the court surface.

| Sport | Classes | Used | Tested classes |
|---|---:|---:|---|
| NBA | 16 | 0 | `EloIdentity`, `AbsRestDiff`, `RestDiffSigned`, `HomeB2BIndicator`, `AwayB2BIndicator`, `RollingWin10Home`, `EloMismatchMagnitude`, `RestBucket`, `EloXRestDiff`, `EloXHomeB2B`, `B2BDifferential`, `Win10XElo`, `EloClosenessXRest`, `AbsRestDiffXEloMismatch`, `Win10XRestDiff`, `EloRatioXB2BDiff` |
| MLB | 14 | 0 | `EloMismatchMagnitude`, `H2HResidual`, `RestDiffSigned`, `AbsRestDiff`, `EloDiffXH2HInteraction`, `EloHomeAdvantage`, `RestDiffXEloDiffInteraction`, `EloH2HProduct`, `RestWeightedElo`, `EloSumRestDiff`, `H2HXRestDiff`, `EloRatioH2H`, `AbsRestDiffXEloDiff`, `EloClosenessSqH2H` |
| Soccer | 15 | 0 | `AttackingImbalance`, `LamTotalDeviation`, `SignedRestDiff`, `HomeAttackShare`, `LamTotalRestInteraction`, `AbsRestDiff`, `LowScoringFlag`, `LamDiffRestDiffProduct`, `LamTotalAbsRestDiff`, `LamRatio`, `HighVolumeAttackImbalance`, `HomeAttackShareRestDiff`, `LamDiffSquared`, `SignedLamDiffRestDiff`, `LamWeightedRestDiff` |
| Tennis | 15 | 0 | `AbsRestDiff`, `SurfVsOverallElo`, `EloGapMagnitude`, `BestOf5`, `RestSurfaceInteraction`, `SurfSpecialistFlag`, `SignedRestDiff`, `EloRestInteraction`, `SurfDiffEloDamped`, `Bo5EloDiff`, `SignedRestEloDiff`, `SurfEloAbsDiff`, `RestCloseMatch`, `EloSurfProduct`, `RestAsymmetryBo5` |
| **All** | **60** | **0** | |

Source: [retro_correction_report.txt](../scripts/platformkit/eval_gate/retro_correction_report.txt). I kept the
verdicts and not each class's statistics, so the 60 cannot be re-tested as one family
([spa_catalog_report.txt](../scripts/platformkit/eval_gate/spa_catalog_report.txt); [what can and cannot be said about
them](evidence/MULTIPLICITY_MEMO_2026-09-22.md)). A separate registry holds 86 signals; none of those was compared with a market price.

### Observed verdicts (honest)

- **Signal catalogs (NBA / MLB / soccer / tennis):** the recorded verdict is **REJECT for every class in all
  four sports** (table above). No edge is claimed.
- **NBA prop-model signals (qualitative):** no candidate edge is claimed.
  The earlier **AST** (assists) edge claim was **RETRACTED 2026-07-21** as
  regime-dependent: it broke in the playoffs (see [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)).
  An earlier BLK over->under-only segment filter is not claimed as an edge either. Most point-feature additions **REJECT** (a long run
  of feature-add reverts). An earlier note here compared momentum signals with random picks; no saved record backs it, and it is
  withdrawn. Video features have shown no gain (section 3).

These are reported qualitatively where an exact figure would risk reprinting a retracted artifact.
The discipline: record honest rejects; never fabricate a dollar ROI.

---

## Feature Count Summary

Counted from the tables above; a feature listed over several windows counts once per window. Earlier
versions of this page gave rounded totals that did not match its own tables.

| Class | Columns listed | State in those tables |
|---|---:|---|
| Box score (NBA API) | 41 | 41 wired |
| Derived from schedule, line-ups, referees | 14 | 13 wired, 1 partial |
| Video, spatial | 8 | 8 partial |
| Video, over time | 17 | 17 wired |
| Video, body pose | 7 | 7 partial |
| Market prices | 6 | 2 partial, 4 not in the model |
| Injury and news text | 5 | 4 partial, 1 wired |
| **Total** | **98** | |

"Wired" means the column reaches the feature code. It does not mean that the column improves a forecast: the video
columns were empty for games without video, and that pipeline has been paused since 2026-09-17.

**Siblings:** [INTELLIGENCE.md](INTELLIGENCE.md) (151-file manifest + build mechanism) ·
[PLAYER_INTELLIGENCE.md](PLAYER_INTELLIGENCE.md) (dossier showcase + scope) ·
[MEMORY_GRAPH.md](MEMORY_GRAPH.md) (person-free knowledge graph) ·
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) · [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) ·
[full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
