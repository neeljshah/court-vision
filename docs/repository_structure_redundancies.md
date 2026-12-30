# Repository Structure: Redundancies Listed in March 2026

> **Status:** superseded. Part of a plan of March 2026 for the private tree, kept as a record; today's public layout is in [repository_structure.md](repository_structure.md).

Part of [repository_structure.md](repository_structure.md), moved here on 2026-12-30 to keep both pages short. It is part of the plan of March 2026 for the private tree, not today's layout.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

---

## Current Redundancies to Resolve

The repository has grown organically, resulting in several parallel implementations that should be consolidated.

### 1. Three Pipeline Directories

| Directory | Status | Action |
|-----------|--------|--------|
| `src/pipeline/` | Earlier basketball pipeline; paused since 2026-09-17 | Keep — earlier basketball pipeline (historical) |
| `pipeline/` (root) | Legacy | Archive → `scripts/legacy/pipeline/` |
| `pipelines/` (root) | Legacy | Archive → `scripts/legacy/pipelines/` |

**Single source of truth:** `src/pipeline/unified_pipeline.py`

The root `pipeline/` contains `run_all.py`, `ingest_game.py`, `export_data.py`, `render_video.py`, `generate_graphs.py` — all superseded by `src/pipeline/` modules.

---

### 2. Two Model Directories

| Directory | Status | Action |
|-----------|--------|--------|
| `src/prediction/` | ✅ Active | Keep — production models |
| `models/` (root) | Legacy | Move `base.py` to `src/prediction/base.py`; archive rest |

The root `models/` contains `win_probability.py`, `shot_probability.py`, `momentum_detector.py`, `player_impact.py`, `lineup_optimizer.py` — early prototypes, superseded by `src/prediction/`.

The `models/artifacts/` directory contains 5 older `.joblib` files — these are NOT the current trained models. Current models are in `data/models/`.

---

### 3. Two Tracking Directories

| Directory | Status | Action |
|-----------|--------|--------|
| `src/tracking/` | Earlier basketball pipeline; paused since 2026-09-17 | Keep — earlier basketball tracker (historical) |
| `tracking/` (root) | Legacy | Archive → `scripts/legacy/tracking/` |

The root `tracking/` contains 8 files: `tracker.py`, `ball_kalman.py`, `homography.py`, `coordinate_writer.py`, `database.py`, `seed_historical.py`, `schema.sql`. These predate the current `src/tracking/` architecture.

The `tracking/schema.sql` is distinct from `database/schema.sql` — the latter is authoritative.

---

### 4. Debug Scripts in Root Directory

14 `_*.py` diagnostic scripts currently live in the repository root. These should move to `scripts/debug/`:

```
_bench_run.py       → scripts/debug/
_check_ball.py      → scripts/debug/
_check_ball2.py     → scripts/debug/
_check_map.py       → scripts/debug/
_check_pano.py      → scripts/debug/
_check_track.py     → scripts/debug/
_check_video.py     → scripts/debug/
_check_video2.py    → scripts/debug/
_diag_atl.py        → scripts/debug/
_diag_det.py        → scripts/debug/
_diag_det2.py       → scripts/debug/
_diag_fps.py        → scripts/debug/
_diag_poss.py       → scripts/debug/
_fetch_gsw_pbp.py   → scripts/debug/
```

---

### 5. Multiple Entry Points

| Script | Status | Action |
|--------|--------|--------|
| `run_clip.py` | In use at the time; now `scripts/run_clip.py`, paused | Keep in root |
| `run_full_game.py` | In use at the time; since removed | Keep in root |
| `run.py` | Legacy | Archive → `scripts/legacy/` |
| `process_game.py` | Legacy | Archive → `scripts/legacy/` |
| `autonomous_loop.py` | Dev tool | Move → `scripts/loops/` |
| `smart_loop.py` | Dev tool | Move → `scripts/loops/` |
| `improve_loop.py` | Dev tool | Move → `scripts/loops/` |
| `monitor_loop.py` | Dev tool | Move → `scripts/loops/` |
| `continuous_runner.py` | Dev tool | Move → `scripts/loops/` |
| `quality_report.py` | Utility | Move → `scripts/` |
| `check_video.py` | Diagnostic | Move → `scripts/debug/` |


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
