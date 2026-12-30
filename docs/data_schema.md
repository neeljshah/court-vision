# Data Schema — NBA AI Basketball System

> **Status:** reference for the private data files, last fully reviewed 2026-07 and corrected 2026-12-30. Sections 1 to 4 describe the output of the basketball video pipeline paused since 2026-09-17; the football sample has its own [CSV](../webapp/public/soccer-tracking/sample_output.csv).

**On this page:** [1. CV Tracking Output — tracking_data.csv](#1-cv-tracking-output--tracking_datacsv) - [2. Shot Log — shot_log.csv](#2-shot-log--shot_logcsv) - [3. Possessions — possessions.csv](#3-possessions--possessionscsv) - [4. Feature Engineering Output — features.csv](#4-feature-engineering-output--featurescsv) - [5. NBA API Cache — data/nba/](#5-nba-api-cache--datanba) - [6. External Data Cache — data/external/](#6-external-data-cache--dataexternal) - [7. Trained Model Artifacts — data/models/](#7-trained-model-artifacts--datamodels) - [8. Game Video Data — data/games/](#8-game-video-data--datagames) - [9. PostgreSQL Schema — database/schema.sql](#9-postgresql-schema--databaseschemasql) - [9b. Multi-Sport Platform Corpora -- data/domains/<sport>/](#9b-multi-sport-platform-corpora----datadomainssport) - [10. Live Data Feeds](#10-live-data-feeds) - [Key Data Quality Notes](#key-data-quality-notes)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

This document describes every data point tracked or collected by the system, what it means, and how it is used in models and analytics.

---

## 1. CV Tracking Output — `tracking_data.csv`

The primary output of the computer vision pipeline. One row per tracker slot per frame (a slot is not a confirmed player). ~25,000 rows per game clip.

### Core Columns

**Units.** The tracker stores positions and speeds in pixels of the flat court map, and later code converts them to
feet (the map is 94 ft long). The `x_position`, `y_position`, `velocity` and ball rows below gave feet; read
them as map pixels until converted. Distances such as `nearest_opponent` are stored in feet. A distance or speed is
physical only where the court map is right, and no map was checked against labelled truth.

The live CSV header has 54 columns (verified via header read); the 36 below are
the ones consumed downstream by feature engineering and models. The remaining
~18 (`bbox_x1/y1/x2/y2`, `ankle_x/y`, `confidence`, `scoreboard_*` raw fields,
`contest_arm_angle`, `jump_detected`, `dribble_hand`, `ball_shot_arc_angle`,
`ball_peak_height_px`, `ball_pass_speed_pxpf`, `direction_deg`, `drive_flag`,
`fast_break_flag`, `possession_side`, `shot_clock_est`) are intermediate /
detector-internal columns not yet promoted to a documented feature.

| Column | Type | Description | ML Use |
|--------|------|-------------|--------|
| `game_id` | str | NBA official game ID (e.g., "0022301234") | Join with NBA API data |
| `frame` | int | Frame index from video start | Time alignment |
| `timestamp` | float | Seconds from video start | Temporal features |
| `player_id` | int | Tracker slot ID (0-9 players, 10 = referee) | Identity linking |
| `team_id` | int | 0 = home team, 1 = away team, 2 = referee | Team separation |
| `x_position` | float | Court X coordinate, from the left baseline (map pixels) | Spatial features |
| `y_position` | float | Court Y coordinate, across the court (map pixels) | Spatial features |
| `velocity` | float | Speed (map pixels per frame) | Fatigue model |
| `acceleration` | float | Change in velocity per frame | Play type feature |
| `ball_possession` | bool | Whether this player has the ball | Possession labeling |
| `event` | str | "shot" / "pass" / "dribble" / "none" | Event counting features |
| `jersey_number` | int | OCR-read jersey number (-1 if unknown) | Player identity |
| `player_name` | str | Resolved player name (via roster lookup) | Identity validation |
| `distance_to_ball` | float | Feet from player to ball | Defender context |
| `nearest_opponent` | float | Feet to nearest opposing player | Spacing metric |
| `nearest_teammate` | float | Feet to nearest same-team player | Spacing metric |
| `handler_isolation` | float | Distance from ball handler to nearest defender | Isolation score |
| `team_spacing` | float | Convex hull area of 5-man unit (sq feet) | Spacing model |
| `team_centroid_x` | float | Team center of mass X | Formation detection |
| `team_centroid_y` | float | Team center of mass Y | Formation detection |
| `paint_count_own` | int | Number of own team players in paint | Paint touches |
| `paint_count_opp` | int | Number of opponents in paint | Interior defense |
| `ball_x2d` | float | Ball X in court coordinates | Ball trajectory |
| `ball_y2d` | float | Ball Y in court coordinates | Ball trajectory |
| `distance_to_basket` | float | Ball distance to nearest basket (feet) | Shot zone |
| `vel_toward_basket` | float | Component of ball velocity toward basket | Shot detection |
| `ball_velocity` | float | Overall ball speed (feet/frame) | Pass/shot speed |
| `possession_type` | str | "transition" / "drive" / "paint" / "post-up" / "double-team" | Play type model |
| `play_type` | str | "isolation" / "P&R" / "spot-up" / "cut" / "hand-off" / "post-up" | Play type model |
| `possession_duration` | float | Seconds elapsed in current possession | Possession value |
| `game_clock` | float | Seconds remaining in period (from scoreboard OCR) | Game state |
| `shot_clock` | float | Shot clock reading in seconds (-1 if unavailable) | Shot pressure |
| `home_score` | int | Home team score (from scoreboard OCR) | Game state |
| `away_score` | int | Away team score (from scoreboard OCR) | Game state |
| `score_diff` | int | home_score - away_score | Clutch context |
| `possession_number` | int | Sequential possession counter for this clip | Possession tracking |

### Notes
- Referee rows: spatial columns (team_spacing, isolation, paint_count) are set to NaN — referees are filtered from analytics calculations
- `jersey_number = -1` when OCR confidence < threshold
- `player_name = "unknown_N"` when OCR has not resolved identity yet
- `shot_clock = -1` when scoreboard OCR cannot read shot clock (broadcast angle)

---

## 2. Shot Log — `shot_log.csv`

One row per detected shot event. Actual header (verified, 15 columns):

| Column | Type | Description | ML Use |
|--------|------|-------------|--------|
| `game_id` | str | NBA game ID | NBA API join |
| `shot_id` | int | Sequential shot counter for this clip | Row identity |
| `frame` | int | Frame of shot detection | Time alignment |
| `timestamp` | float | Seconds from clip start | PBP matching |
| `player_id` | int | Shooter tracker slot ID | Player link |
| `nba_player_id` | int | Resolved NBA.com player ID (once identity is linked) | NBA API join |
| `team` | str | Shooter's team | Team attribution |
| `x_position` | float | Shot origin X (court feet) | Zone classification |
| `y_position` | float | Shot origin Y (court feet) | Zone classification |
| `court_zone` | str | "paint" / "mid_range" / "corner_3" / "above_break_3" | xFG zone feature |
| `defender_distance` | float | Feet from nearest defender at release | xFG input |
| `team_spacing` | float | Offensive spacing at shot moment | xFG input |
| `possession_id` | int | Possession this shot belongs to | Join to `possessions.csv` |
| `possession_duration` | float | Seconds elapsed in possession before shot | Pressure feature |
| `made` | bool | Shot outcome (from NBA API enrichment; NULL if not enriched) | xFG label |

Note: `game_clock`/`score_diff` at shot time and NBA-API `shot_type`/`action_type`
are not columns in this CSV -- they must be joined in from the NBA API PBP cache
(`data/nba/pbp_<game_id>_p*.json`) by frame/timestamp if needed for a clutch or
shot-type feature.

---

## 3. Possessions — `possessions.csv`

One row per possession. Aggregated from tracking_data.csv. Actual header
(verified, 16 columns):

| Column | Type | Description | ML Use |
|--------|------|-------------|--------|
| `game_id` | str | NBA game ID | Join |
| `possession_id` | int | Sequential possession number | Simulator |
| `team` | str | Possessing team | Attribution |
| `start_frame` | int | First frame of possession | Time alignment |
| `end_frame` | int | Last frame of possession | Time alignment |
| `duration_frames` | int | Frame count of possession | Pace model |
| `duration_sec` | float | Seconds elapsed | Pace model |
| `avg_spacing` | float | Mean team spacing during possession | Spacing model |
| `avg_defensive_pressure` | float | Mean defensive pressure score | Defense model |
| `avg_vel_toward_basket` | float | Mean ball velocity toward basket | Drive model |
| `drive_attempts` | int | Drive attempts detected during possession | Drive model |
| `shot_attempted` | bool | Whether a shot was attempted | Possession value |
| `shot_frame` | int | Frame of the shot attempt (-1 if none) | Time alignment |
| `fast_break` | bool | Whether this was a fast-break possession | Play type model |
| `result` | str | "made_2" / "made_3" / "missed" / "turnover" / "foul" / "timeout" | Possession value |
| `outcome_score` | float | Points scored on this possession | Possession value |

Note: `max_pressure`, `handler_isolation`, `paint_touches`, `passes_count`,
`dribbles_count`, and `shot_clock_at_shot` are not columns in this CSV -- those
per-possession aggregates are not currently computed here (some exist per-frame
in `tracking_data.csv` instead).

---

## 4. Feature Engineering Output — `features.csv`

60+ computed features per player per game, ready for ML model input.

### Rolling Window Features (computed at 30, 90, and 150 frames)

| Feature | Description |
|---------|-------------|
| `velocity_mean_Xf` | Average player speed over X frames |
| `distance_Xf` | Total distance traveled over X frames |
| `acceleration_mean_Xf` | Mean acceleration magnitude |
| `shots_per_Xf` | Shot events in rolling window |
| `passes_per_Xf` | Pass events in rolling window |

### Spatial Features

| Feature | Description |
|---------|-------------|
| `team_spacing_mean` | Rolling mean of convex hull spacing |
| `isolation_score` | Handler distance to nearest defender |
| `paint_density_own` | Mean own-team paint count |
| `paint_density_opp` | Mean opponent paint count |
| `off_ball_distance_mean` | Mean distance of non-handlers to ball |

### Context Features (from NBA API)

| Feature | Description | Source |
|---------|-------------|--------|
| `pts_season_avg` | Season scoring average | `player_scraper.py` |
| `pts_last5_avg` | Last 5 games scoring average | Gamelog |
| `ts_pct` | True shooting percentage | Advanced stats |
| `usg_rate` | Usage rate (% team possessions used) | Advanced stats |
| `off_rtg` | Offensive rating | Advanced stats |
| `def_rtg` | Defensive rating | Advanced stats |
| `bpm` | Box plus/minus | BBRef |
| `vorp` | Value over replacement player | BBRef |
| `ws_per_48` | Win shares per 48 minutes | BBRef |
| `contract_year` | Binary flag — final year of contract | Contracts |
| `rest_days` | Days since last game | `schedule_context.py` |
| `back_to_back` | Binary — second game of B2B | `schedule_context.py` |
| `travel_miles` | Miles traveled since last game | `schedule_context.py` |
| `ref_fta_tendency` | Assigned referee's historical FTA rate | `ref_tracker.py` |
| `ref_pace_tendency` | Assigned referee's historical pace | `ref_tracker.py` |
| `on_court_net_rtg` | Player's on-court net rating | On/off splits |
| `hustle_deflections` | Season deflections per game | Hustle stats |
| `hustle_screen_assists` | Screen assists per game | Hustle stats |
| `synergy_pts_per_poss` | Offensive efficiency by play type | Synergy |
| `defender_zone_fg_allowed` | Opponent FG% allowed by zone | Defender zones |
| `matchup_fg_allowed` | FG% allowed vs. specific matchup | Matchup data |

---

## 5. NBA API Cache — `data/nba/`

All NBA Stats API responses, cached to disk with smart TTL.

Player gamelogs are NOT one aggregated file -- they are cached one file per
player: `gamelog_<player_id>_2024-25.json` (verified: 4,386+ individual files
on disk). Likewise, per-game shot charts are cached per game
(`shot_chart_<game_id>.json`), not as one season-wide aggregate; there is no
`advanced_stats_2024-25.json` aggregate file on disk today.

| File Pattern | Contents | Records |
|-------------|----------|---------|
| `gamelog_<player_id>_2024-25.json` | Per-game box score log for one player | one file per player (4,386+ files) |
| `shot_chart_<game_id>.json` | Per-shot location, zone, distance, made/missed for one game | one file per game |
| `hustle_stats_2024-25.json` | Deflections, screens, charges drawn, loose balls | 567 players |
| `on_off_2024-25.json` | On-court vs. off-court net rating splits | 569 players |
| `defender_zone_2024-25.json` | FG% allowed by court zone | 566 players |
| `matchups_2024-25.json` | Who guards whom + pts/poss allowed | 2,269 records |
| `synergy_offense_2024-25.json` | Offensive pts/poss by play type | 300 players |
| `synergy_defense_2024-25.json` | Defensive pts/poss allowed by play type | 300 players |
| `shot_zone_tendency.json` | Player zone preferences (42-dim feature per player) | 566 players |
| `clutch_scores_2024-25.json` | Clutch efficiency composite score | 228-255 players |
| `schedule_*.json` | Full season schedule with home/away/date | 3 seasons |
| `lineups.json` | 5-man unit data (on/off per lineup) | All lineups |

---

## 6. External Data Cache — `data/external/`

| File Pattern | Contents | Records |
|-------------|----------|---------|
| `bbref_advanced_2024-25.json` | BPM, VORP, WS, WS/48 (Basketball Reference) | 736 players |
| `historical_lines_2024-25.json` | Opening + closing spread + total | 1,225 games |
| `contracts_2024-25.json` | Salary, years remaining, contract year flag | 523 players |

---

## 7. Trained Model Artifacts — `data/models/`

The player-stat errors are from one chronological holdout: the last 20% of games by date, 20,354 player-games,
re-measured 2026-07-20 ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 3). This table earlier called them
walk-forward, gave steals as 0.72, and credited blocks with a 16% gain in one session; no saved file backs that gain. The walk-forward figures are
a separate measurement on 50,954 player-games per stat: points 4.58, rebounds 1.90, assists 1.34, threes 0.88, steals 0.71, blocks 0.515, turnovers 0.88.
Do not mix the two sets. The last two rows are March 2026 development figures.

| File | Model | Key Metric |
|------|-------|------------|
| `win_probability.pkl` | Pre-game win probability (5-way NNLS stack) | 0.7094 acc / 0.193 Brier (three folds; optimistic, the combining weights were fitted on the scored games: [model card](evidence/model_cards/nba_winprob_nnls_stack.md)); 0.717 / 0.188 (single-split) |
| `props_pts.json` | Points prop model (sqrt+Huber blend) | MAE 4.83 |
| `props_reb.json` | Rebounds prop model (LGB-q50) | MAE 1.92 |
| `props_ast.json` | Assists prop model (multitask MLP) | MAE 1.39 |
| `props_fg3m.json` | 3-pointers made prop model (XGB-q50) | MAE 0.89 |
| `props_stl.json` | Steals prop model (XGB-q50) | MAE 0.71 |
| `props_blk.json` | Blocks prop model (XGB-q50) | MAE 0.44 |
| `props_tov.json` | Turnovers prop model (XGB-q50) | MAE 0.89 |
| `game_total.json` | Game total (over/under) model | Trained |
| `game_spread.json` | Game spread model | Trained |
| `game_blowout.json` | Blowout probability model | Trained |
| `game_first_half.json` | First half total model | Trained |
| `game_pace.json` | Game pace model | Trained |
| `xfg_v1.pkl` | Expected field goal (xFG v1) | Brier 0.226 |
| `matchup_model.json` | Matchup scoring differential (M22) | R² 0.796, MAE 4.55 |

---

## 8. Game Video Data — `data/games/`

The 24 game folders. Moved to [data_schema_platform.md](data_schema_platform.md#8-game-video-data--datagames).

## 9. PostgreSQL Schema — `database/schema.sql`

Twelve core tables. Moved to [data_schema_platform.md](data_schema_platform.md#9-postgresql-schema--databaseschemasql).

## 9b. Multi-Sport Platform Corpora -- `data/domains/<sport>/`

File layout and time rules for the other sports. Moved to [data_schema_platform.md](data_schema_platform.md#9b-multi-sport-platform-corpora----datadomainssport).

## 10. Live Data Feeds

Injuries, lines and referees. Moved to [data_schema_platform.md](data_schema_platform.md#10-live-data-feeds).

---

## Key Data Quality Notes

1. **Shot enrichment gap**: shots across the 24 game directories in `data/games/` have not been enriched with NBA PBP outcomes yet -- requires running `run_clip.py --game-id [id]` on a real game clip. Planned for Phase 6.

2. **Identity resolution**: Jersey OCR resolves some players per clip; the rate has not been measured against labels. Unknown players are tracked with anonymous IDs (`unknown_N`) and linked to rosters manually in `data/player_identity_map.json`.

3. **Court coordinate accuracy**: not measured. The homography outputs court coordinates, but no labelled ground truth exists, so no position accuracy in inches is claimed (see [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 4).

4. **PBP coverage**: 3,627/3,685 games (98.4%) have play-by-play data. Remaining 58 are preseason games.

5. **Shot chart coverage**: 221,866 shots from 569 players across 3 seasons. Each shot has: zone, distance, shot type, action type, and made/missed label -- used to train xFG v1.

6. **ID crosswalk is not assumed**: ESPN `event_id` != NBA-stats `game_id`; MLB `game_pk` != book `event_id`; ESPN `event_id` != Kalshi/Polymarket ids. Cross-feed joins are done by team-name + commence-time resolution and their coverage must be verified; in-play liveness is decided venue-natively, never via an ESPN id cross-join. Unmatched rows are omitted, never force-joined.

7. **Prices are captured, never fabricated**: a missing line or odds field yields an omitted node / skipped row (never a guessed number). All capture is PAPER / measurement only; no $-edge is claimed. `data/` is local-only and gitignored.

See also: [DATA.md](DATA.md) - [DATA_OUTPUTS.md](DATA_OUTPUTS.md) - operations/data-pipeline.md *(private repository)* - [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) - [INDEX.md](INDEX.md)


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
