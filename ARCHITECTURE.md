# CourtVision — System Architecture

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](REPRODUCE.md).

> End-to-end technical map of the platform. For the recruiter-facing evidence narrative see
> [`docs/JOB_EVIDENCE_PACKET.md`](docs/JOB_EVIDENCE_PACKET.md). For validated metrics see
> [`docs/ML_MODELS.md`](docs/ML_MODELS.md). For the CV pipeline deep-dive see
> [`docs/CV_TRACKING.md`](docs/CV_TRACKING.md). For the API surface see
> [`docs/API.md`](docs/API.md).

---

## In one picture

```mermaid
flowchart LR
    subgraph priv["Private repository"]
        data["Data: results, box scores, market prices"]
        cand["Candidate signals"]
        gate{"Ship gate"}
        models["Models"]
        data --> cand --> gate
        gate -->|pass| models
        data --> models
    end
    subgraph pub["Public repository"]
        score["Scoring code: forecast against market price"]
        files["Evidence files and saved results"]
        site["Website"]
        score --> files --> site
    end
    models -->|forecasts| score
    data -->|market prices| score
    gate -->|fail| files
```

The public repository holds the scoring code and the results. Recomputing most rows still needs the private
data; the soccer row can be recomputed from the public tree ([FAQ](docs/FAQ.md#10-how-do-i-recompute-one-number)).

## Football tracking chain (December 2026)

This is separate from the basketball pipeline below and feeds none of the forecasting models. The code is
private; results and limits are in the [write-up](docs/FOOTBALL_TRACKING.md).

```mermaid
flowchart LR
    frames["TV frames"] --> shots["Wide shots of live play"]
    shots --> finder["People finder"] --> tracker["Tracker"]
    tracker --> teams["Team colours"] --> map["Pitch map"]
    tracker --> numbers["Shirt numbers, names from team sheet"] --> map
    shots --> camera{"Camera fit passes line check?"}
    camera -->|yes| map
    camera -->|no| off["Map off"]
    shots --> ball["Ball finder"] --> map
```

The map is off in most wide shots, and how far a dot is from the player's true spot is not measured.

## The Funnel

The forecasting system is described in six stages: DATA, SIGNALS, MODELS, ENGINES, PREDICTIONS, INTELLIGENCE.

| Stage | What it does | Key modules |
|-------|--------------|-------------|
| **DATA** | Broadcast video → court coords; NBA Stats API; sportsbook lines (per-book status in docs/KNOWN_LIMITATIONS.md) | `src/pipeline/unified_pipeline.py`, `src/data/` |
| **SIGNALS** | 60+ spatial/temporal CV features + 151-file private intelligence layer (counted 2026-09-03; an earlier version said 49, without a list) + discovery loop | `src/features/feature_engineering.py`, `src/loop/` |
| **MODELS** | 7 prop heads, win-prob NNLS stack, in-play residual heads, calibration layers | `src/prediction/` |
| **ENGINES** | Possession simulator, de-vig, Kelly sizing, shadow log, decision engine | `src/prediction/betting_portfolio.py`, `src/prediction/decision_engine.py` |
| **PREDICTIONS** | Projections + EV + sized bets, served over FastAPI (~99 endpoints) | `api/` |
| **INTELLIGENCE** | 690-node knowledge graph, player/team dossiers, agentic improvement loop | `src/loop/`, `data/intelligence/` |

---

## Broadcast-CV Pipeline

**Status: the earlier basketball pipeline has been paused since 2026-09-17; its audit accepted no
game as coordinate-quality evidence. This section is the historical design. Separate, newer work:
the football broadcast tracking sample, December 2026 ([write-up](docs/FOOTBALL_TRACKING.md)).**

The CV pipeline was designed to convert raw
`.mp4` broadcast footage into per-frame player positions, ball location, and
game events using only a consumer GPU (RTX 4060). Cost (estimate, not re-measured): **about $0.48/game**
(about 6 hours at about $0.08 an hour; derivation in [CV_TRACKING](docs/CV_TRACKING.md)).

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
- Thread caps: in the four-worker setup OpenMP, MKL and OpenBLAS were capped at six threads each ([cv-pipeline](docs/architecture/cv-pipeline.md); an earlier version said `OMP_NUM_THREADS=4` for every run)
- Always headless (`--no-show`), never `cv2.imshow`

---

## ML + Prediction Stack

```
tracking_data.csv + NBA API
        │
        ▼
src/features/feature_engineering.py
  ├─ CV spatial features (defender_distance, spacing, fatigue)
  ├─ NBA API features (pace, lineup, ref, altitude, travel)
  └─ Market features (Pinnacle no-vig, line velocity, steam flag)
        │
        ▼
Model Stack  (see docs/ML_MODELS.md for full inventory)
  ├─ Tier 1 — PREGAME
  │    ├─ 7 prop models (median q50 heads for REB/FG3M/STL/BLK/TOV; NNLS blends for PTS/AST)
  │    │   MAE: PTS ~4.83 | REB ~1.92 | AST ~1.39 | FG3M ~0.89 (re-measured 2026-07-20; separate OOF measurement 4.58/1.90/1.34/0.88)
  │    ├─ Win-prob: 5-way NNLS (XGBoost + logistics)
  │    │   0.709 acc / 0.193 Brier (3-fold walk-forward)
  │    └─ Game-level: total, spread, blowout, pace, first-half
  │
  ├─ Tier 2 — IN-PLAY RESIDUAL LAYER
  │    ├─ Period snapshot heads: endQ1 + endQ2 (SHIPPED)
  │    ├─ Foul-change + blowout-flip + heat-check residuals
  │    ├─ Learned Q4 minute trajectory: minute_trajectory.py
  │    └─ Live quantile bands (80% coverage is the target; measured coverage varies)
  │
  └─ Supporting models (xFG Brier 0.226 and DNP AUC 0.979 come from private model files, not checkable here)
        │
        ▼
src/prediction/decision_engine.py
  ├─ Gate chain: projection_sane → min_edge → three_book_consensus
  ├─ EV floor, varies by tier (docs/BETTING.md; the May 0.01→0.12 change was tuned on a retracted proxy backtest)
  ├─ S/A/B/C tier classification by EV magnitude
  └─ → shadow_logger.py (every eval recorded, incl. blocked bets)
        │
        ▼
src/prediction/betting_portfolio.py
  ├─ Shin (1992) de-vig (stable bisection solver)
  ├─ Quarter-Kelly, capped at 4% of bankroll (docs/BETTING.md)
  ├─ Correlation shrinkage is coded, but it is called without the open exposure: selections are treated as independent
  └─ Drawdown circuit breakers + isotonic win-prob override
        │
        ▼
api/main.py  (~99 endpoints, 12 routers)
  ├─ REST: props, predictions, win-prob, devig, CLV, analytics
  ├─ SSE: /sse/live_edges (cross-book arb stream)
  └─ WebSocket: live win-prob feed
```

**Honest market read:** against the devigged close, the NBA moneyline Brier gap is not
resolved (372 games, underpowered), and MLB moneyline and soccer over/under 2.5 trail it
([recompute](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md)). The strongest prop candidate (assists) was
stress-tested then RETRACTED 2026-07-21 as regime-dependent (broke in playoffs);
no ROI/dollar edge is claimed anywhere. The +18.38% ROI figure is likewise
retracted — a market-follow grading artifact (see `docs/JOB_EVIDENCE_PACKET.md §4`).

---

## Possession-Level Monte Carlo Engine

```
src/prediction/possession_simulator.py
src/sim/basketball_sim.py (possession MC)
src/sim/sgp_from_sim.py   (SGP pricing)
```

The simulator runs possession-by-possession Monte Carlo (1,000 paths by default on the CPU engine
`basketball_sim.py`, 10,000 on the GPU engine `fast_sim.py`).
Key design choices:

- **Shared scoring pie:** offensive players compete for a lineup-conditioned
  scoring allocation sampled from real stint minutes. Teammates
  therefore share scoring chances, and a negative teammate correlation comes from the
  mechanics, not a hand-tuned covariance matrix (an early build gave ~−0.10; no receipt
  file carries that number).
- **Defense drives predictions:** defensive team rating adjusts per-possession
  scoring probability.
- **Anchor pinning:** marginal distributions are pinned to box-score pregame
  projections, preventing the simulation from drifting.
- **SGP pricing** (`sgp_from_sim.py`): reads joint samples directly from the
  MC paths, so a same-game parlay uses the simulated joint outcome. A private
  `validate_joint_calibration` harness compares joint outcomes at the simulated median
  lines; no real parlay prices have been captured, so prices are untested.

The codebase explicitly does **not** claim a betting edge from the MC engine.

---

## Two-Arm Self-Improving Loop

The loop was built to propose and test changes to the stages above.

```
src/loop/
  ├─ orchestrator.py   — drives both arms; checkpoint/resume
  ├─ gate.py           — 5-criterion ship gate
  ├─ error_miner.py    — ARM A: mines model residuals → hypotheses
  ├─ discovery.py      — ARM A: LLM-free feature-transform enumerator
  ├─ wiring.py         — ships a signal (GPU retrain + write-back)
  ├─ atlas.py          — ARM B: intelligence atlas section builder
  ├─ intel_validator.py— ARM B: validates atlas sections
  ├─ ledger.py         — append-only audit log
  └─ memory_writer.py  — persists findings to knowledge graph
```

### ARM A — Signal Discovery

```
error_miner.mine()
  └─> Hypothesis queue (FDR-budget-aware, ledger-deduped)
        └─> for each hypothesis:
              Signal.build(as_of_context)   ← leak-safe feature construction
                └─> gate.evaluate(signal)   ← 5-criterion gate (see below)
                      ├─ SHIP        → wiring.ship_signal (GPU retrain + atlas write)
                      ├─ VARIANCE_ONLY → wiring.wire_variance_signal
                      ├─ DEFER       → requeue (≤3 attempts, private code)
                      └─ REJECT       → ledger only
```

### ARM B — Intelligence Atlas

```
discover intel/*.py AtlasSection modules
  └─> section.build(as_of_context)
        └─> intel_validator.validate(section)
              └─> profile_factory_bridge.register_section
                    └─> memory_writer.write_finding
                          └─> ledger.record_atlas
```

### The Ship Gate (`src/loop/gate.py`)

The gate evaluates five per-signal criteria jointly (the first five rows), under two
ledger-wide controls (the last two). The CLV criterion does not block while no close is
captured, and no Pinnacle-close reading existed as of 2026-10-23. Otherwise all must pass for `SHIP`;
a point-fail with interval-pass yields `VARIANCE_ONLY`. `gate.py` is private, so the thresholds
below cannot be checked in the public repository.

| Criterion | Implementation | Threshold |
|-----------|---------------|-----------|
| Walk-forward | Expanding folds; `assert max_train_date < min_test_date` per fold | ALL folds delta_MAE < 0 |
| Null-shuffle | Real delta vs shuffled-label null distribution | z ≥ 3 |
| Ablation vs full | Marginal holdout delta of adding signal to full model | relative eps > 1e-3 |
| Calibration | Reliability/coverage (MAE or Brier per target type) | target-specific |
| CLV | Closing-line value vs Pinnacle | CLV ≥ 0 |
| Multiple comparisons | Benjamini-Hochberg FDR across all tested signals | ledger-wide |
| Held-out budget | One-time test set, spent exactly once per loop lifetime | checkpoint-tracked |

**Most candidates are rejected.**

---

## Multi-Sport Platform Direction

The parts meant to be shared by every sport are the gate logic, the walk-forward harness,
the Kelly/devig engine, the conformal calibrator, the shadow logger and the alerting/daemon
layer. Most of the rest couples to NBA API structures. (An earlier version said that about
38% of the codebase was already sport-agnostic; no module classification backs that figure.)

The planned architecture separates this into:

```
kernel/            ← planned home of the sport-blind code
  ├─ loop/         ← discovery, gate, wiring, ledger
  ├─ calibration/  ← walk_forward, conformal, calibration, Kelly
  ├─ decision/     ← gate chain, EV floor
  ├─ sim_framework/← possession/point-process sim core
  └─ brain, config, data_infra, fusion, model_ops, spatial, testing, validation/

domains/
  └─ nba/          ← today's full NBA system = the reference adapter
  └─ tennis/       ← Phase 0 proof (market-only, no CV)
  └─ <sport>/      ← adding a sport = only the adapter layer
```

### Realized today — `kernel/` + `domains/<sport>/` adapters

The adapter side of the direction above is now built. The `kernel/` package itself is only partly
filled: today it holds the configuration schemas, the conformance and golden-set kit and the proof
metrics, and its other packages (loop, calibration, decision, sim_framework and the rest) are empty
placeholders for code that has not been moved there yet. Four domain adapters are built and scored
against real corpora (`basketball_nba`, `mlb`, `soccer`, `tennis`; see [`docs/PLATFORM.md`](docs/PLATFORM.md));
their code is private, and the public `domains/` folder holds their hypothesis ledgers.
Other packages under `domains/` are thinner, and not all of them have a predictor. The four adapters
expose a `predictor.py` with a pregame surface (`predict` / `to_jd`) and an
in-game repricer (`predict_live`), and one calibrated win-prob per sport anchors
the whole market surface (moneyline / totals / spreads / props / SGP stay mutually
coherent because they are all derived from that one number — see
[`docs/PLATFORM.md`](docs/PLATFORM.md) §"How one win-prob anchors the surface").

A new sport implements only three frozen seams; nothing in `kernel/` changes:

| Seam | Module | Contract |
|------|--------|----------|
| `SportContext` (runtime) | `kernel/config/context.py` + `kernel/testing/conformance.py` | nine required fields; `check_sport_context()` returns violations, empty == conformant |
| `feature_spec.py` (train==inference) | `scripts/platformkit/feature_spec_core.py` (private) | frozen `FeatureSpec`; `build_base_matrix` is the single derivation point |
| `ingest_manifest.py` (provenance/leak) | `scripts/platformkit/ingest_manifest_core.py` (private) | every corpus tagged `LEAK_{PRE,IN,POST}_GAME` / `REFERENCE` + freshness SLA |

One fail-closed grid checks inventory, manifest and feature columns (private tree; it does not
prove byte equality, which needs a separate test per sport),
`scripts/platformkit/parity_matrix.py` (`SPORTS x {census, manifest,
feature_spec}`): a not-yet-built dimension is `n/a` (does not fail), a
present-but-broken dimension is `red` (CLI exit 2). Two AST-only import guards
keep the layering honest — kernel purity (`kernel/` imports no
`src`/`domains`/`api`/`scripts`) and the cross-adapter ban. A private service
(`predict_service` Auto-API on :8099 + a DAG-ordered supervisor) was built to serve one
calibrated envelope per sport; whether it is running now is not checked here.

**Honest read on the platform numbers:** per the README's per-market verdicts (recomputed
2026-09-24), pregame is TRAILS_CLOSE on MLB moneyline and soccer O/U, MATCHES_CLOSE
(underpowered) on NBA, totals and ATP trail by more, and no row scores better than the
close; in-game conditioning lowers Brier against a static pregame prior, while the cleaned
MLB in-game model still trails the live price; neither is a dollar edge. No $ edge / ROI is claimed for any sport — full per-sport detail
and the do-not-claim list live in [`docs/JOB_EVIDENCE_PACKET.md`](docs/JOB_EVIDENCE_PACKET.md)
and [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md).

High-level vision + the full
kernel/adapter contract and 9-step new-sport playbook:
[`docs/PLATFORM.md`](docs/PLATFORM.md). Tooling + supervisor process table +
robustness test matrix: [`docs/PLATFORM_TOOLING.md`](docs/PLATFORM_TOOLING.md).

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
| NBA Stats API | `src/data/nba_api_collector.py` | 569 active players in season averages, game logs for 622 players over 3 seasons, 221,866 shots ([DATA](docs/DATA.md)) |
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

*Related: [`README.md`](README.md) · [`docs/CV_TRACKING.md`](docs/CV_TRACKING.md) · [`docs/ML_MODELS.md`](docs/ML_MODELS.md) · [`docs/API.md`](docs/API.md) · [`docs/JOB_EVIDENCE_PACKET.md`](docs/JOB_EVIDENCE_PACKET.md)*

*Historical technical description last verified: 2026-06-11*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](docs/INDEX.md) - [Home](README.md) - [Glossary](docs/GLOSSARY.md)
