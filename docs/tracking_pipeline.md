# Tracking Pipeline

> **Status:** the basketball video pipeline, **paused since 2026-09-17**; kept as a technical record, checked 2026-12-30. The current tracking work is the [football sample](FOOTBALL_TRACKING.md), which uses other code and its own networks.

**On this page:** [Honest framing](#honest-framing) - [Entry Points](#entry-points) - [Video Decode Path](#video-decode-path) - [VRAM Flush Interval](#vram-flush-interval) - [Performance Reference (RTX 4090, Phase G config)](#performance-reference-rtx-4090-phase-g-config) - [Per-Frame Processing Loop](#per-frame-processing-loop) - [Possession Segmentation](#possession-segmentation) - [NBA API Enrichment](#nba-api-enrichment) - [Output Schema](#output-schema) - [Tracker Parameters](#tracker-parameters) - [Known Failure Modes](#known-failure-modes) - [Data Quality Gates](#data-quality-gates)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

> Operational runbook for the per-frame tracking loop. For the stage-by-stage
> deep dive with real algorithms + failure modes see
> [`docs/CV_TRACKING.md`](CV_TRACKING.md) and
> [`docs/architecture/cv-pipeline.md`](architecture/cv-pipeline.md). Honest numbers:
> [`docs/JOB_EVIDENCE_PACKET.md`](JOB_EVIDENCE_PACKET.md).

## Honest framing

This pipeline outputs court coordinates, identities, and events from broadcast
video on one consumer GPU, at an estimated ~$0.48 per game in compute (about 6 hours at $0.08 an hour; not re-measured; [CV_TRACKING](CV_TRACKING.md)). The downstream spatial
features it produces were wired into the prop models and have shown **no measured gain**
([KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)). What more video would have added is unknown. No court position was checked against labelled truth, and no
standard tracking score (MOTA, IDF1) exists. A frozen audit accepted no game as
evidence of coordinate quality ([CV_TRACKING.md](CV_TRACKING.md)). The active appearance model is the
**colour histogram**, not a network trained for basketball; the second choice, OSNet, had general ImageNet weights. A row
describes a tracker slot, which can move from one person to another.

## Entry Points

The commands of the time. The first script is now `scripts/run_clip.py` in the private repository; `run.py` no longer exists.

```bash
# Single clip — full pipeline (tracking → enrichment → features → analytics)
python run_clip.py --video game.mp4 --game-id 0022300001 --period 1 --start 0 --no-show

# Tracking quality metrics only
python run.py --eval
```

---

## Video Decode Path

The pipeline prefers GPU-accelerated video decode via **decord** (NVDEC engine):

```python
# src/pipeline/unified_pipeline.py::_decord_frame_iter
# 1st choice: decord (pip install decord) — NVDEC GPU decode, frees ~1.5 CPU cores/worker
# Fallback:   PyAV CPU decode — silent fallback if decord not installed
```

**Speeds noted at the time** (spring 2026, rented GPUs; not re-measured. On my own RTX 4060 a full run did about 5 to 7 frames a second):
- With decord: ~20 fps/worker on RTX 4090, ~80 fps aggregate (4 workers)
- Without decord (PyAV fallback): ~11 fps/worker, ~45 fps aggregate
- Install: `pip install decord` on pod before launch

---

## VRAM Flush Interval

```python
# src/pipeline/unified_pipeline.py
_VRAM_FLUSH_INTERVAL = 3000   # MUST be 3000, never 100
```

`torch.cuda.empty_cache()` is called every `_VRAM_FLUSH_INTERVAL` frames. Setting this to 100 forces GPU syncs every 100 frames → 10x slowdown. The value 3000 is enforced by the pod launch script preflight check.

---

## Performance Reference (RTX 4090, Phase G config)

| Config | fps/worker | Aggregate (4 workers) |
|--------|-----------|----------------------|
| decord + OMP_NUM_THREADS=6 | ~20 | ~80 |
| PyAV + no OMP cap | ~11 | ~45 |
| PyAV + OMP cap | ~11 | ~45 |

**fps interpretation:** The `PROFILE TOTAL=0.3s` log line is NOT the frame interval — decord batches decode. Real fps = `max_frame / wall_seconds_since_worker_start`.

---

## Per-Frame Processing Loop

```
Frame (BGR numpy array)
    ↓
1. Court rectification
   rectify_court.py → apply homography M to map frame pixels to 2D court coords

2. Player detection
   YOLOv8n(frame, classes=[0]) → list of (x1,y1,x2,y2) bboxes
   Head position: (x1+x2)//2, y1
   Foot position: (x1+x2)//2, y2  ← used for court coords

3. Team classification
   For each bbox: crop jersey region (center 40% of bbox height)
   HSV histogram → adaptive thresholds (brightness-adjusted) → team_id

4. Kalman prediction
   For each active track: predict next position from [cx,cy,vx,vy,w,h] state

5. Hungarian assignment
   Cost matrix (N_detections × N_tracks):
     cost[i,j] = (1 - IoU(det_i, track_j)) × 0.75
               + appearance_distance(det_i, track_j) × 0.25
   scipy.optimize.linear_sum_assignment → lowest-total-cost matching for that frame

6. Track update
   Matched: update Kalman state, update HSV appearance embedding (EMA α=0.7)
   Unmatched detections: create new track
   Unmatched tracks: increment lost counter; if lost > MAX_LOST → move to gallery

7. Re-identification
   For new detections: compare HSV histogram to lost-track gallery
   If distance < 0.45 → reassign original track ID
   Gallery entries expire after GALLERY_TTL=300 frames

8. Ball tracking
   Hough circles on grayscale frame → if found, reinit CSRT
   If Hough fails: CSRT update → if CSRT fails: Lucas-Kanade optical flow
   If all fail: trajectory prediction from last 6-frame mean velocity
   Possession: argmax IoU(ball_bbox, player_bboxes)

9. Event detection
   EventDetector.update(players, ball) → event label per player per frame
   Shot: player had possession + ball leaves frame upward + speed spike
   Pass: possession transfer between players
   Dribble: ball near same player, low vertical velocity

10. Spatial metrics (per frame)
    team_spacing: convex hull area of 5 on-court players
    team_centroid_x/y: mean position
    paint_count_own/opp: players in lane
    handler_isolation: distance from ball-handler to nearest defender

11. CSV row written
    frame, timestamp, player_id, team_id, x, y, speed, acceleration,
    ball_possession, event, team_spacing, paint_count, possession_id, confidence
```

---

## Possession Segmentation

A new possession starts when:
- Ball possession changes from team A to team B
- A shot is detected
- The ball goes out of frame for > N frames

Each possession row in `possessions.csv`:
- `possession_id`, `team_id`, `start_frame`, `end_frame`, `duration_s`
- `avg_spacing`, `avg_pressure`, `shot_attempted`, `fast_break`, `result` (filled by enricher)

---

## NBA API Enrichment

`src/data/nba_enricher.py` runs after tracking:

1. Fetch play-by-play for the game (`nba_api.stats.endpoints.playbyplayv3.PlayByPlayV3`)
2. Time-align tracking timestamps to game clock
3. For each shot in `shot_log.csv`: find matching play-by-play event → label `made` (True/False)
4. For each possession in `possessions.csv`: find result (scored/turnover/foul) + score_diff at end

Outputs: `shot_log_enriched.csv`, `possessions_enriched.csv`
Cache: raw API responses saved to `data/nba/` — not re-fetched on subsequent runs

---

## Output Schema

### tracking_data.csv
| Column | Type | Description |
|---|---|---|
| `game_id` | str | NBA game identifier |
| `frame` | int | Video frame number |
| `timestamp` | float | Seconds from video start |
| `player_id` | int | tracker slot: 0–9 for players, 10 for the referee; not a confirmed identity |
| `team_id` | int | 0=team A, 1=team B, 2=referee |
| `x_position` | float | 2D court X coordinate |
| `y_position` | float | 2D court Y coordinate |
| `speed` | float | court-map pixels per frame; a real speed only where the court map is right |
| `acceleration` | float | Speed delta from last frame |
| `ball_possession` | bool | Player holds ball this frame |
| `event` | str | shot / pass / dribble / none |
| `team_spacing` | float | Convex hull area of the slots labelled with that team |
| `possession_id` | int | Which possession this frame belongs to |
| `confidence` | float | Track confidence (1.0 → 0.0 as track ages) |

### shot_log_enriched.csv
| Column | Description |
|---|---|
| `player_id` | Shooter |
| `x`, `y` | Court coordinates |
| `court_zone` | restricted / paint / mid-range / corner3 / above-break3 |
| `defender_distance` | Nearest defender (court units) |
| `team_spacing` | Convex hull area at shot time |
| `possession_id` | Parent possession |
| `shot_clock` | Estimated from play-by-play |
| `made` | True/False (from NBA API) |
| `shot_quality` | 0–1 score from shot_quality.py |

---

## Tracker Parameters

Read from the private code on 2026-12-30. The main tracker keeps person boxes from confidence 0.22 up. Boxes
at or above a second cut (0.3 in the settings file) count as strong; weaker ones may only fill a track that already exists.
Other pages gave a single cut of 0.35 or 0.5.

| Parameter | Value | Effect |
|---|---|---|
| `MAX_LOST` | 90 frames | Frames before track moved to gallery |
| `GALLERY_TTL` | 300 frames | Frames before gallery entry expires |
| `REID_THRESHOLD` | 0.45 | HSV histogram distance for re-ID match |
| `_H_MIN_INLIERS` | 5 | Minimum SIFT inliers to accept new homography |
| `_H_RESET_INLIERS` | 40 | SIFT inliers threshold for hard EMA reset |
| `_REANCHOR_INTERVAL` | 60 | Frames between court-line drift checks |
| `_REANCHOR_ALIGN_MIN` | 0.35 | Minimum white-pixel alignment before forcing reset |
| `_H_EMA_ALPHA` | 0.15 | Homography smoothing factor |
| Kalman Q | 5e-2 | Process noise (position uncertainty) |
| Kalman R | 0.1 | Measurement noise |

---

## Known Failure Modes

| Stage | Failure | Effect / mitigation |
|---|---|---|
| Homography | replay/graphic overlay or close panorama corrupts M | every court coord wrong; 2-frame confirm gate + EMA blend + drift re-anchor + last-valid fallback |
| Ball | `ball_valid_pct = 0%` (`ball_track_suspended` stuck True, ~8% of games) | events fall back to last-known possessor coords; below 80% valid -> API-only features |
| Tracking | ghost slots near stars; 10-slot ceiling | only ~5-6 stable slots; phantom eviction via `MAX_LOST=90`, speed/jump caps |
| Identity | jersey-OCR noise wall (occlusion/rotation/overlay) | ~4% per-player attribution; neither aggregate team/position nor per-player features are validated |
| Scoreboard | per-quarter `scoreboard_period` NaN / percentile-filled | per-quarter signals defeated; last-known caching on skipped frames |

## Data Quality Gates

| Gate | Threshold | Failure behavior |
|---|---|---|
| `ball_valid_pct` | >= 80% | fall back to API-only features |
| Player re-ID coverage | >= 8 of 10 | excluded from spatial feature training set |
| Homography error | below keypoint RMS threshold | fall back to last valid M; flag game |

---

*Related: [`docs/CV_TRACKING.md`](CV_TRACKING.md) - [`docs/architecture/cv-pipeline.md`](architecture/cv-pipeline.md) - [`docs/JOB_EVIDENCE_PACKET.md`](JOB_EVIDENCE_PACKET.md) - [`docs/INDEX.md`](INDEX.md)*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
