# Repository Structure Guide

> **Status:** the first section is current (public tree, 2026-12-30). Everything below it is a plan of March 2026 for the private tree, kept as a record; do not read it as today's layout.

**On this page:** [What the public repository holds today](#what-the-public-repository-holds-today) - [The plan of March 2026 (private tree, historical)](#the-plan-of-march-2026-private-tree-historical) - [Target Structure](#target-structure) - [Current Redundancies to Resolve](#current-redundancies-to-resolve) - [Single Source of Truth](#single-source-of-truth)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

## What the public repository holds today

Counted from the files at commit `e97ba8452` (8,200 files):

| Folder | Files | What it is |
|---|---:|---|
| [webapp/](../webapp/README.md) | 1,774 | the website: source, and the data files it shows |
| `docs/` | 5,703 | documents; 3,891 of the files are dated evidence records |
| [scripts/platformkit/eval_gate/](../scripts/platformkit/eval_gate/) | 216 | the validation code: walk-forward split, devig, comparison tests, claim checks |
| [scripts/platformkit/analytics_showcase/](../scripts/platformkit/analytics_showcase/) | 219 | the saved analytics results and the checks that re-read them |
| [scripts/platformkit/intel_validation/](../scripts/platformkit/intel_validation/) | 167 | checks behind the descriptive player and team claims |
| [scripts/platformkit/benchmarks/](../scripts/platformkit/benchmarks/) | 21 | recorded model-against-market runs |
| [scripts/platformkit/execution/](../scripts/platformkit/execution/) | 12 | paper fill and markout code; nothing here can send an order |
| [scripts/hooks/](../scripts/hooks/) | 6 | guards that keep private files out of this repository |
| [kernel/](kernel/README.md) | 34 | the shared contract for all sports; several packages are stubs |
| `domains/` | 5 | recorded test results, by sport |
| [results/](../results/README.md) | 5 | early model result files |
| [tests/](../tests/README.md) | 3 | the few tests that need no private code |

The engine (`src/`), the API, the tracking code and the raw data are private. To find a document, use
[PROJECT_INDEX.md](PROJECT_INDEX.md) or [INDEX.md](INDEX.md).

---

## The plan of March 2026 (private tree, historical)

This part describes the structure intended at the time, the duplicates to remove, and the main file for each module. File
counts and sizes in it are from then. Read it with these corrections (private tree checked 2026-12-30):

- Gone: `run_full_game.py`, `autonomous_loop.py`, `smart_loop.py`, the two `_check_*.py` scripts named below, `bbox_crop.py`,
  `visualize.py`, most of `src/re_id/` and the root copies `DATA_SCHEMA.md` and `MACHINE_LEARNING.md`. `run_clip.py` moved to `scripts/`.
- "152+ modules" for prediction is a file count (151 today). An audit in June 2026 counted about 130, of which about 12 were in use.
- Win probability is a blend of five models, not one. Play-by-play covers 3,627 of 3,685 games.
- The basketball tracking has been paused since 2026-09-17.

Current pages: [ARCHITECTURE.md](../ARCHITECTURE.md), [data_schema.md](data_schema.md), [ML_MODELS.md](ML_MODELS.md) and [TRACKING.md](TRACKING.md).

---

## Target Structure

```
nba-ai-system/
│
├── src/                              # ALL production source code lives here
│   ├── tracking/                     # Computer vision tracking (20 modules)
│   │   ├── advanced_tracker.py       # AdvancedFeetDetector — main tracking orchestrator
│   │   ├── ball_detect_track.py      # Ball tracking (Hough + CSRT + optical flow)
│   │   ├── color_reid.py             # Team color separation (KMeans + EMA)
│   │   ├── court_detector.py         # Per-clip court detection (Phase 2.5)
│   │   ├── event_detector.py         # Shot / pass / dribble detection
│   │   ├── jersey_ocr.py             # Jersey number reading (EasyOCR)
│   │   ├── osnet_reid.py             # OSNet appearance model
│   │   ├── play_type_classifier.py   # Play type labeling
│   │   ├── player.py                 # Player data class
│   │   ├── player_detection.py       # YOLOv8 wrapper
│   │   ├── player_identity.py        # Jersey OCR → player name resolution
│   │   ├── possession_classifier.py  # Possession type labeling
│   │   ├── rectify_court.py          # SIFT homography estimation
│   │   ├── scoreboard_ocr.py         # Game clock + score extraction
│   │   ├── tracker_config.py         # Tracking hyperparameters
│   │   ├── evaluate.py               # Tracking quality metrics
│   │   ├── video_handler.py          # Video I/O
│   │   └── utils/
│   │       └── plot_tools.py
│   │
│   ├── data/                         # Data collection (45 modules)
│   │   ├── bbref_scraper.py          # Basketball Reference (BPM, VORP, WS)
│   │   ├── cache_utils.py            # TTL-aware file caching
│   │   ├── contracts_scraper.py      # HoopsHype salary data
│   │   ├── db.py                     # PostgreSQL connection helper
│   │   ├── game_matcher.py           # Match tracking game to NBA game_id
│   │   ├── injury_monitor.py         # NBA official + Rotowire injury feed
│   │   ├── line_monitor.py           # Opening/closing line tracking
│   │   ├── lineup_data.py            # 5-man unit on/off data
│   │   ├── nba_enricher.py           # CV shot → NBA PBP outcome matching
│   │   ├── nba_stats.py              # Core NBA Stats API wrapper
│   │   ├── nba_tracking_stats.py     # Hustle / on-off / synergy / defender zones
│   │   ├── news_scraper.py           # ESPN headline feed
│   │   ├── odds_scraper.py           # Historical betting lines (OddsPortal)
│   │   ├── pbp_scraper.py            # Play-by-play (3,685 games)
│   │   ├── player_identity.py        # Player identity resolution
│   │   ├── player_scraper.py         # 63-metric self-improving player loop
│   │   ├── prop_validator.py         # Prop data quality validation
│   │   ├── props_scraper.py          # DraftKings / FanDuel live props
│   │   ├── ref_tracker.py            # Referee tendencies + assignments
│   │   ├── schedule_context.py       # Rest days, travel, back-to-back
│   │   ├── shot_chart_scraper.py     # Shot chart data (221K shots)
│   │   └── video_fetcher.py          # yt-dlp game clip downloader
│   │
│   ├── prediction/                   # ML model training + inference (152+ modules)
│   │   ├── clutch_efficiency.py      # Clutch efficiency composite
│   │   ├── game_models.py            # 5 game-level models
│   │   ├── game_prediction.py        # Pre-game prediction orchestrator
│   │   ├── matchup_model.py          # M22 matchup model
│   │   ├── player_props.py           # 7 player prop models
│   │   ├── shot_zone_tendency.py     # Zone tendency model
│   │   ├── win_probability.py        # Pre-game win probability (XGBoost)
│   │   └── xfg_model.py              # Expected field goal (xFG v1)
│   │
│   ├── analytics/                    # Basketball analytics signals (27 modules)
│   │   ├── betting_edge.py           # CLV backtest + EV computation
│   │   ├── defense_pressure.py       # Defensive pressure index
│   │   ├── defensive_scheme.py       # Zone vs man detection
│   │   ├── drive_analysis.py         # Drive frequency + FTA conversion
│   │   ├── game_flow.py              # Score flow + momentum
│   │   ├── lineup_synergy.py         # 5-man unit net rating
│   │   ├── micro_timing.py           # Shot clock pressure + fatigue
│   │   ├── momentum.py               # EMA-smoothed momentum
│   │   ├── momentum_events.py        # Momentum event detection
│   │   ├── off_ball_events.py        # Cut / screen / off-ball distance
│   │   ├── passing_network.py        # Touch map + ball movement
│   │   ├── pick_and_roll.py          # P&R frequency + coverage type
│   │   ├── play_recognition.py       # Rule-based play type labeling
│   │   ├── player_defensive_pressure.py # Per-player defensive impact
│   │   ├── rebound_positioning.py    # Crash angle + box-out detection
│   │   ├── shot_creation.py          # Shot creation type classification
│   │   ├── shot_quality.py           # Shot quality score (0-1)
│   │   ├── space_control.py          # Spatial control metrics
│   │   ├── spacing.py                # Convex hull team spacing
│   │   └── spatial_types.py          # Shared spatial type definitions
│   │
│   ├── features/                     # Feature engineering
│   │   └── feature_engineering.py   # 60+ ML features, rolling windows
│   │
│   ├── pipeline/                     # Pipeline orchestration (6 modules)
│   │   ├── unified_pipeline.py       # Main pipeline: video → CSV
│   │   ├── model_pipeline.py         # Train / eval / save orchestration
│   │   ├── tracking_pipeline.py      # CV-only pipeline
│   │   ├── feature_pipeline.py       # Feature computation pipeline
│   │   ├── data_loader.py            # Data loading utilities
│   │   └── run_pipeline.py           # Pipeline CLI
│   │
│   ├── re_id/                        # Deep appearance re-identification
│   │   ├── models/model.py           # CBAM attention architecture
│   │   ├── module/
│   │   │   ├── cbam.py               # Convolutional Block Attention Module
│   │   │   ├── reid.py
│   │   │   ├── loss.py
│   │   │   └── transform.py
│   │   └── tools/
│   │       ├── inference.py
│   │       └── train.py
│   │
│   ├── detection/                    # YOLOv8 detection wrapper
│   │   └── detection/
│   │       ├── models/detection_model.py
│   │       └── tools/
│   │           ├── inference.py
│   │           └── train.py
│   │
│   └── utils/                        # Shared utilities
│       ├── bbox_crop.py
│       ├── frame.py
│       └── visualize.py
│
├── api/                               # FastAPI backend (repo root, not src/api/) -- 31 files
│   ├── main.py
│   ├── live_v2_app.py
│   ├── live_game_router.py
│   ├── predictions_router.py
│   ├── devig_router.py
│   ├── analytics_router.py
│   └── models_router.py
│
├── data/                             # All data artifacts
│   ├── models/                       # Trained model files (471 JSON/PKL)
│   ├── nba/                          # NBA API cache (gamelogs, shots, PBP, etc.)
│   ├── external/                     # BBRef, odds history, contracts
│   └── games/                        # Per-game: video + tracking CSV outputs
│       └── {game_id}/
│           ├── clip.mp4
│           ├── tracking_data.csv
│           ├── shot_log.csv
│           ├── possessions.csv
│           └── features.csv
│
├── database/                         # PostgreSQL schema
│   └── schema.sql
│
├── tests/                            # Test suite (pytest)
│   ├── test_phase2.py                # 84 tracking tests
│   └── test_phase3.py                # 104 ML model tests
│
├── docs/                             # Technical documentation
│   ├── decisions.md                  # Architecture decisions
│   ├── experiments.md                # Model experiments + results
│   ├── improvements.md               # Continuous improvement log
│   └── repository_structure.md       # This file
│
├── resources/                        # Model weights + court panoramas
│   ├── yolov8n.pt                    # Primary detector (6.5 MB)
│   ├── yolov8x.pt                    # High-accuracy detector (137MB)
│   ├── yolov8n-pose.pt               # Pose estimation
│   └── Rectify1.npy                  # Precomputed homography
│
├── scripts/                          # Utility scripts (non-production)
│   ├── debug/                        # Diagnostic scripts
│   │   ├── _bench_run.py
│   │   ├── _check_ball.py
│   │   ├── _check_track.py
│   │   └── ...
│   └── loops/                        # Development loops
│       ├── autonomous_loop.py
│       └── smart_loop.py
│
├── vault/                            # Obsidian knowledge vault
├── notebooks/                        # Jupyter notebooks
│
├── run_clip.py                       # process a game clip (now in scripts/)
├── run_full_game.py                  # full game processing (gone)
├── README.md
├── SYSTEM_OVERVIEW.md
├── DATA_SCHEMA.md
├── ROADMAP.md
├── MACHINE_LEARNING.md
├── requirements.txt
└── .env.example
```

---

## Current Redundancies to Resolve

Five sets of duplicate folders and entry points found in March 2026, with the planned action for each. Moved to [repository_structure_redundancies.md](repository_structure_redundancies.md#current-redundancies-to-resolve).

---

## Single Source of Truth

| Component | Canonical Location |
|-----------|-------------------|
| Player tracking | `src/tracking/advanced_tracker.py` |
| Ball tracking | `src/tracking/ball_detect_track.py` |
| Team color re-ID | `src/tracking/color_reid.py` |
| Court homography | `src/tracking/rectify_court.py` |
| Event detection | `src/tracking/event_detector.py` |
| Feature engineering | `src/features/feature_engineering.py` |
| Pipeline orchestration | `src/pipeline/unified_pipeline.py` |
| Win probability model | `src/prediction/win_probability.py` |
| Player props model | `src/prediction/player_props.py` |
| xFG model | `src/prediction/xfg_model.py` |
| NBA API data | `src/data/nba_stats.py` + `nba_tracking_stats.py` |
| Shot chart data | `src/data/shot_chart_scraper.py` |
| Caching layer | `src/data/cache_utils.py` |
| Database schema | `database/schema.sql` |
| Trained model artifacts | `data/models/` |
| NBA API cache | `data/nba/` |
| External data | `data/external/` |


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
