# Architecture, part 2: the paused basketball video pipeline and the module list

> **Status (2026-12-30):** historical. This is the earlier basketball system as it was designed; its video pipeline has
> been paused since 2026-09-17, and no forecast gain from it was ever shown. All the code named here is private, so none
> of it runs on a public clone. Moved here unchanged from [ARCHITECTURE.md](../ARCHITECTURE.md), which has the rest.

**On this page:** [video pipeline](#broadcast-cv-pipeline) - [data flow](#data-flow-detailed) - [modules](#module-ownership) - [integration points](#integration-points) - [invariants](#key-invariants)

## Broadcast-CV Pipeline

**Status: the earlier basketball pipeline has been paused since 2026-09-17; its audit accepted no
game as coordinate-quality evidence. This section is the historical design. Separate, newer work:
the football broadcast tracking sample, December 2026 ([write-up](FOOTBALL_TRACKING.md)).**

The CV pipeline was designed to convert raw
`.mp4` broadcast footage into per-frame player positions, ball location, and
game events using only a consumer GPU (RTX 4060). Cost (estimate, not re-measured): **about $0.48/game**
(about 6 hours at about $0.08 an hour; derivation in [CV_TRACKING](CV_TRACKING.md)).

```
Broadcast Video (.mp4)
        │
        │  PyAV/decord frame decode
        │  (async _FramePrefetcher thread overlaps decode with GPU compute)
        ▼
┌───────────────────────────────────────────┐
│  STAGE 1 — Court Homography               │
│  src/pipeline/unified_pipeline.py         │
│  src/tracking/court_detector.py           │
│                                           │
│  • HSV masking → HoughLinesP → line       │
│    intersection → cv2.getPerspectiveTransform  │
│  • Three-tier SIFT acceptance:            │
│    <8 inliers → keep prev M              │
│    8–39 → EMA blend (α=0.3)             │
│    ≥40 → hard reset                      │
│  • EMA smoothing + every-60-frame drift   │
│    re-anchor (alignment < 0.35 → reset)  │
│  • Replay/scene-cut suspension            │
│  Output: 3×3 homography M, pixel → feet  │
└─────────────────┬─────────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────────┐
│  STAGE 2 — Person Detection               │
│  src/tracking/advanced_tracker.py         │
│  (YOLOv8n, custom-trained ball detector) │
│                                           │
│  • YOLOv8n nano (class 0 = person)       │
│    conf ≥ 0.35, input 640×640            │
│  • Separate YOLOv8n fine-tuned ball      │
│    detector: scripts/train_ball_yolo.py  │
│    weights: models/weights/yolov8n_ball  │
│    .{pt,onnx,engine}                     │
│  Output: [x1,y1,x2,y2,conf] per person  │
└─────────────────┬─────────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────────┐
│  STAGE 3 — Multi-Object Tracking          │
│  src/tracking/advanced_tracker.py         │
│  class AdvancedFeetDetector               │
│                                           │
│  Kalman filter (per slot):                │
│    state = [cx, cy, vx, vy, w, h]        │
│    constant-velocity prediction model     │
│                                           │
│  Hungarian assignment:                    │
│    cost[i,j] = 0.75 × (1 − IoU)         │
│              + 0.25 × appearance_dist     │
│    scipy.optimize.linear_sum_assignment  │
│    (lapx/lap used when available for      │
│    ByteTrack-style two-stage assignment)  │
│                                           │
│  Appearance model:                        │
│    Primary: 96-dim L1-norm HSV histogram  │
│    (32 hue bins × 3 sat bins)            │
│    EMA update: α=0.7                      │
│    Gallery TTL: 300 frames                │
│                                           │
│  OSNet re-ID (src/tracking/osnet_reid.py)│
│    Omni-scale network, reimplemented in  │
│    PyTorch with depthwise-sep convolutions│
│    256-dim embeddings                     │
│    Inference: TensorRT → torchreid →     │
│    standalone → MobileNetV2 → HSV hist   │
│    NOTE: ships with ImageNet-pretrained  │
│    weights; production appearance model  │
│    is the HSV histogram                  │
│                                           │
│  Team classification (color_reid.py):    │
│    k-means k=2 on player crops           │
│    similar-color mode: appearance weight │
│    raised 0.25 → 0.35 when hue           │
│    centroids within 20°                  │
└─────────────────┬─────────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────────┐
│  STAGE 4 — Ball Tracking                  │
│  src/tracking/ball_detect_track.py        │
│  class BallDetectTrack                    │
│                                           │
│  Three-tier fallback:                     │
│  T1: YOLOv8n ball detector (primary)     │
│  T2: Hough circles + CSRT tracker        │
│  T3: Lucas-Kanade optical flow           │
│  Possession: ball center ∈ player bbox   │
│  Known issue: ball_valid_pct = 0% on     │
│  some games (pipeline now paused)        │
└─────────────────┬─────────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────────┐
│  STAGE 5 — Event Detection                │
│  src/tracking/event_detector.py           │
│  class EventDetector                      │
│                                           │
│  Shot: ball leaves possessor bbox,        │
│    upward trajectory, parabola fit        │
│  Pass: ball displacement > 200px/frame,  │
│    new possessor assigned                 │
│  Dribble: ball y-coord local minimum     │
│    while same possessor holds ball        │
│  Fallback: last-known possessor coords   │
│    when ball_pos = None                   │
└─────────────────┬─────────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────────┐
│  STAGE 6 — Scoreboard + Jersey OCR        │
│  src/tracking/scoreboard_ocr.py           │
│  src/tracking/jersey_ocr.py               │
│                                           │
│  ScoreboardOCR: EasyOCR (PaddleOCR       │
│    preferred), reads every _OCR_INTERVAL  │
│    frames; outputs game_clock_sec,        │
│    shot_clock, home_score, away_score,   │
│    period, timeouts, fouls               │
│                                           │
│  JerseyOCR: dual-pass (normal + inverted │
│    binary crop); JerseyVotingBuffer      │
│    majority-vote over 3 frames;           │
│    jersey# → NBA API roster → player_id  │
└─────────────────┬─────────────────────────┘
                  │
                  ▼
┌───────────────────────────────────────────┐
│  STAGE 7 — Feature Engineering            │
│  src/features/feature_engineering.py     │
│  src/pipeline/tracking_feature_extractor │
│  .py                                     │
│                                           │
│  60+ features per player per frame:      │
│  Spatial: defender_distance, spacing_     │
│    score (convex hull), paint_density,   │
│    shot_angle                            │
│  Temporal: speed, acceleration,          │
│    fatigue_index (vs player baseline)    │
│  Rolling: shots/passes/dribbles over    │
│    5/10/20-frame windows                 │
│  Physical validity caps + phantom-slot   │
│  filtering + ~10 sentinel-leak guards    │
│  (each guard tied to a specific observed │
│  artifact, Bug 30/31/34/...)            │
└─────────────────┬─────────────────────────┘
                  │
                  ▼
           tracking_data.csv + events.json
```

**Output schema:** per-row fields include `player_id`, `track_id`, `x_court`,
`y_court` (feet, 94×50 plane), `vx`, `vy`, plus all 60+ behavioral features.
Data lands in `data/tracking/tracking_data.csv` and `data/nba_ai.db`
(`cv_features` table: 17,254 rows / 241 games / 252 distinct NBA player IDs).

**Hardware invariants:**
- `_VRAM_FLUSH_INTERVAL = 3000` in `unified_pipeline.py` (not 100 — causes OOM)
- Panorama width-to-height ratio: 3–10, wider panoramas are cropped (a check in the private code; an earlier version called it a SIFT ratio)
- Thread caps: in the four-worker setup OpenMP, MKL and OpenBLAS were capped at six threads each ([cv-pipeline](architecture/cv-pipeline.md); an earlier version said `OMP_NUM_THREADS=4` for every run)
- Always headless (`--no-show`), never `cv2.imshow`

---

## Data Flow (Detailed)

The earlier basketball system, as designed.

```mermaid
graph TD
    A["Broadcast Video .mp4"] --> B["unified_pipeline.py"]
    B --> C["advanced_tracker.py: Kalman + Hungarian"]
    B --> D["court_detector.py: SIFT homography"]
    B --> E["osnet_reid.py: Appearance re-ID"]
    B --> F["ball_detect_track.py: Ball position"]
    B --> G["event_detector.py: Shot/pass/dribble"]
    B --> H["scoreboard_ocr.py: Game clock + score"]
    C & D & E & F & G & H --> I["tracking_data.csv + events.json"]
    I --> J["feature_engineering.py: 60+ features"]
    K["NBA Stats API: 3 seasons"] --> J
    L["Live odds: sportsbook feeds"] --> J
    J --> M["prop models: 7 stats"]
    J --> N["win_probability.py: XGBoost NNLS"]
    J --> O["live_engine.py: residual heads"]
    M & N & O --> P["decision_engine.py: gate chain + EV floor"]
    P --> Q["shadow_logger.py: append-only"]
    P --> R["betting_portfolio.py: Kelly + CLV"]
    R --> S["api/main.py: ~99 endpoints"]
    Q --> T["settlement_engine.py: nightly settle"]
```

---

## Module Ownership

| Concern | Owner module |
|---------|-------------|
| Pipeline orchestration | `src/pipeline/unified_pipeline.py` |
| Player tracking | `src/tracking/advanced_tracker.py` — `AdvancedFeetDetector` |
| Ball tracking | `src/tracking/ball_detect_track.py` — `BallDetectTrack` |
| Team color re-ID | `src/tracking/color_reid.py` — `TeamColorTracker` |
| Deep re-ID (OSNet) | `src/tracking/osnet_reid.py` — `DeepAppearanceExtractor` |
| Court homography | `src/tracking/court_detector.py` + `unified_pipeline._build_court()` |
| Scoreboard OCR | `src/tracking/scoreboard_ocr.py` — `ScoreboardOCR` |
| Jersey OCR | `src/tracking/jersey_ocr.py` |
| Feature engineering | `src/features/feature_engineering.py` |
| Prop models | `src/prediction/player_props.py` + `prop_model_stack.py` |
| Win probability | `src/prediction/win_probability.py` |
| In-play engine | `src/prediction/live_engine.py` — `project_from_snapshot()` |
| Conformal intervals | `src/prediction/conformal_props.py` — `ConformalPredictor` |
| De-vig | `src/prediction/devig.py` (Shin bisection solver) |
| Kelly sizing + CLV | `src/prediction/betting_portfolio.py` |
| Decision engine | `src/prediction/decision_engine.py` |
| Shadow logging | `src/prediction/shadow_logger.py` |
| Settlement | `src/prediction/settlement_engine.py` |
| Loop orchestration | `src/loop/orchestrator.py` — `Orchestrator` |
| Ship gate | `src/loop/gate.py` — `gate.evaluate()` |
| API serving | `api/main.py` (12 routers included here) |
| Possession MC | `src/sim/basketball_sim.py` (CPU), `src/sim/fast_sim.py` (GPU); older simulator: `src/prediction/possession_simulator.py` |
| Walk-forward harness | `src/prediction/walk_forward_backtester.py` |

---

## Integration Points

| System | Module | State (historical inventory, June 2026 unless dated; not re-checked) |
|--------|--------|-------|
| NBA Stats API | `src/data/nba_api_collector.py` | 569 active players in season averages, game logs for 622 players over 3 seasons, 221,866 shots ([DATA](DATA.md)) |
| The Odds API | `src/data/odds_collector.py` | Retired 2026-07-22 (the system uses its own odds feeds; per-book status in docs/KNOWN_LIMITATIONS.md) |
| Pinnacle CLV | `src/prediction/betting_portfolio.py` | Scaffolded — no Pinnacle-close reading existed as of 2026-10-23 (docs/KNOWN_LIMITATIONS.md) |
| Injury feeds | `src/data/injury_collector.py` | Live (ESPN + NBA official) |
| RunPod GPU | `scripts/launch_multigpu.sh` | Operational |
| B2 object storage | `scripts/sync_remote.py` | Active |
| PostgreSQL | `database/schema.sql` | Schema ready, migration pending |
| Sentry | `api/main.py` | Wired (SENTRY_DSN env var) |
| WebSocket feeds | `scripts/draftkings_ws.py`, `fanduel_ws.py`, `betrivers_ws.py` | Gated (DK_WS_ENABLED=1) |

---

## Key Invariants

These constraints are load-bearing. Violating them causes silent failures or OOM crashes.

- `_VRAM_FLUSH_INTERVAL` in `unified_pipeline.py` must be **3000** (not 100)
- Panorama width-to-height ratio: **3–10** (wider panoramas are cropped)
- With four workers, cap OpenMP, MKL and OpenBLAS at six threads each
- Never run `run.py` or `loop_processor.py`
- Video processing: always headless (`--no-show`), never `cv2.imshow`
- PostgreSQL and CV clusters run in isolated processes — never mix

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Architecture](../ARCHITECTURE.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
