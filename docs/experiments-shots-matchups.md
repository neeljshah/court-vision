# Experiments Log: Shot and Matchup Models

> **Status:** historical log, March 2026, kept as a record; checked 2026-12-30. Not current: the results that stand are in [scoreboard.md](scoreboard.md) and [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md). Except for the win-probability files, no figure below has a saved result file in this repository.

Part of [experiments.md](experiments.md), moved here on 2026-12-30 to keep both pages short. It holds EXP-005 to EXP-007.

**On this page:** [xFG (Expected Field Goal)](#xfg-expected-field-goal) - [Matchup Model](#matchup-model)

---

## xFG (Expected Field Goal)

### EXP-005: xFG v1 — Zone + Distance + Defender (2026-03-17)

**Goal:** Predict shot probability given shooting context.

**Training data:** 221,866 shots (3 seasons, 569 players, shot_chart_scraper.py)

**Features:**
- shot_zone (paint / mid_range / corner_3 / above_break_3 / restricted_area)
- shot_distance (feet from basket)
- shot_type (jump shot / layup / dunk / hook / tip)
- season_fg_pct (shooter's season FG% from same zone)
- defender_distance (from NBA shot dashboard data)

**Model:** XGBoost binary classifier (made = 1)

**Results:**
| Metric | Value |
|--------|-------|
| Brier Score | **0.226** |
| Log Loss | 0.632 |
| AUC-ROC | 0.69 |
| Baseline (shot_pct = zone average) | Brier 0.248 |

**Improvement over zone-average baseline:** the two Brier scores above give 8.9%: (0.248 - 0.226) / 0.248. The log said 9.7%

**Feature importance:**
1. shot_zone — 31%
2. shot_distance — 24%
3. season_fg_pct — 19%
4. defender_distance — 14%
5. shot_type — 12%

**Notes:**
- Defender distance data came from `nba_tracking_stats.get_shot_dashboard()` — added 14% to model importance
- The log also guessed at a gap to a commercial shot model (10-15% on the Brier score) and that pose estimation would close about 60% of it. These were guesses: this model was never compared with an outside one, and no gain from pose estimation was measured

---

### EXP-006: xFG v2 (Phase 7)

**Status:** 🔲 Planned (requires 20+ full games with enriched CV shots; this entry has not been revisited since 2026-03-19 -- treat as unconfirmed whether still queued)

**New features:**
- closeout_speed_mph (from CV EventDetector.events) — how fast defender closed out
- shot_clock_decay (pressure score from shot quality module) — probability of forced shot
- fatigue_penalty (per-player minutes-adjusted efficiency) — late-game shooting impact
- shot_arc (parabola fit from ball trajectory) — Phase 2.5 ball tracking
- contest_angle (arm extension from pose estimation) — Phase 2.5

**Target:** Brier ~0.200 (vs. current 0.226)

---

## Matchup Model

### EXP-007: M22 Matchup Model (2026-03-18)

**Goal:** Predict player scoring differential based on defender matchup.

**Architecture:** XGBoost regressor

**Features (22):**
- defender_zone_fg_allowed (by zone)
- synergy_defense_pts_per_poss (by play type)
- matchup_pts_per_poss (historical matchup)
- hustle_deflections, screen_assists (defender hustle)
- on_off_def_rtg (defender's impact on defense)
- attacker_zone_shot_tendency
- attacker_pull_up_pct, catch_and_shoot_pct
- attacker_ts_pct, avg_defender_dist_allowed

**Results:**
| Metric | Value |
|--------|-------|
| R² | **0.796** |
| MAE | **4.55 pts** |

**Training data:** 3 seasons × 2,269 matchup records

**Notes:**
- M22 = Model version 22 (internal naming: features count)
- Highest impact features: defender_zone_fg_allowed (23%), synergy_def_pts_per_poss (19%)
- This feeds into the matchup context layer of prop models (Phase 4.6)


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
