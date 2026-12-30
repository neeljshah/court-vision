# Architecture Decisions

> **Status:** decision log. DEC-001 to DEC-013 date from March 2026, DEC-014 to DEC-017 from June 2026; checked 2026-12-30. The tracking decisions (DEC-001 to DEC-006) describe the basketball pipeline paused since 2026-09-17, not the [football work](FOOTBALL_TRACKING.md).

**On this page:** [Tracking Architecture](#tracking-architecture) - [Data Architecture](#data-architecture) - [Model Design](#model-design) - [Product Decisions](#product-decisions) - [Execution Decision Logic](#execution-decision-logic) - [Rejected Approaches](#rejected-approaches)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

This document records key architectural decisions, the alternatives considered, and the reasoning behind each choice. The goal is to make it clear why the system works the way it does — so future contributors (and future me) don't re-debate solved problems.

---

## Tracking Architecture

### DEC-001: YOLOv8n for person detection (not Detectron2)

**Decision:** Use YOLOv8n (ultralytics) for player detection.

**Alternatives considered:**
- Detectron2 (Mask R-CNN) — original implementation
- YOLOv8x — higher accuracy but slower

**Why YOLOv8n:**
- Detectron2 is not installable on Python 3.10 + PyTorch 2.1. No workaround available.
- YOLOv8n runs at 5.7 fps on RTX 4060: slower than a 30 fps broadcast, so recorded games only
- Judged good enough for tracking at the time; detection accuracy was never measured against labels
- `ultralytics` API is clean: `model(frame, classes=[0], conf=0.35)`

**Tradeoffs:**
- YOLOv8x was expected to be more accurate but drops to ~3.5 fps. **Later finding (2026-09-04):** one AI model marked 143
  foot positions on 15 frames of one women's basketball shot. Within 100 pixels, YOLOv8n found 25 of them at input size 640 and 73 at 1920; YOLOv8x
  found 65 at 1920. Input size mattered more than model size there; one shot cannot settle it for other footage
  ([record](evidence/tracking/g298_detector_capacity_and_input_resolution_2026-09-04.md))
- YOLOv8n misses some detections (mostly partial occlusions) — handled by Kalman prediction

---

### DEC-002: Kalman + Hungarian for tracking (not SORT/DeepSORT/ByteTrack)

**Decision:** Custom Kalman filter (6D state) + Hungarian assignment.

**Alternatives considered:**
- SORT — simple but high ID switch rate
- DeepSORT — adds appearance embedding but slow
- ByteTrack — a strong published tracker at the time (the planned Phase 2.5 upgrade)

**Why custom Kalman+Hungarian:**
- Full control over cost matrix weights — can tune IoU vs appearance contribution
- Basketball-specific tuning: appearance weight increases when team uniforms are similar
- Judged good enough for the 17 short clips of the time; identity errors were never measured against labels
- ByteTrack upgrade planned for Phase 2.5 — it's a direct drop-in for this phase

**State vector:** `[cx, cy, vx, vy, w, h]` — center position + velocity + bounding box size.

---

### DEC-003: HSV histogram for appearance re-ID (not deep embeddings only)

**Decision:** Primary re-ID uses 96-dim HSV histogram (L1-normalized). Deep CBAM re-ID model exists but is secondary.

**Why HSV first:**
- Fast to compute — no GPU needed for re-ID decision
- 96 bins (32 per channel) captures team color well
- EMA update (α=0.7) smooths appearance over time
- NBA uniforms are highly team-specific (color is the primary distinguisher)

**Problem:** Similar team colors (e.g., both teams wearing light-colored uniforms).

**Solution (DEC-003a):** `TeamColorTracker` in `color_reid.py` — KMeans k=2 per detection, builds per-team EMA color signature. When hue centroids within 20°: appearance weight raised +0.10, jersey OCR tiebreaker widened.

**Deep re-ID (CBAM):** Available in `src/re_id/` but not deployed in main pipeline yet. Will activate in Phase 2.5 when processing full games where appearance matters over longer re-appearances.

---

### DEC-004: SIFT panorama stitching for court homography

**Decision:** Pre-compute a court panorama template with SIFT matching per frame.

**Why SIFT:**
- Robust to lighting changes (scale-invariant)
- Works with partial court views (broadcast crops vary by camera position)
- Well documented, with a ready implementation in OpenCV

**3-tier acceptance (DEC-004a), as decided in March 2026.** The current code rejects below 5 inliers, not 8, and
checks drift every 60 frames, not 30 ([tracking_pipeline.md](tracking_pipeline.md#tracker-parameters)):
- `<8 inliers` → reject, use previous homography (EMA)
- `8-39 inliers` → EMA blend with previous (α=0.3 for new)
- `≥40 inliers` → hard-reset with new homography

**Why 3 tiers:** Hard-resetting on 8 inliers caused jitter. EMA smooths it but can drift. A hard reset only at 40 or more was meant to give both stability and correction.

**Drift check:** Every 30 frames, project court boundary lines and count white pixels aligned. If <35% aligned → force hard-reset. It was meant to catch the slow drift that EMA builds up.

**Later finding (2026-09-04):** a court map set up by hand worked on one clip and did not carry over: 0 of 300 college frames were
usable, and none from five amateur sources. A small fitting error does not show that a map is right
([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 4).

---

### DEC-005: EasyOCR dual-pass for jersey numbers (not single-pass)

**Decision:** Run EasyOCR twice per crop: normal image + inverted binary.

**Why dual-pass:**
- Light-on-dark jerseys (e.g., dark home uniform) fail normal-pass OCR
- Dark-on-light jerseys (e.g., white away uniform) fail inverted-pass OCR
- Dual-pass covers both cases; take highest-confidence result

**JerseyVotingBuffer:** `deque(maxlen=3)` — only accept a jersey number when same value appears in 2+ of last 3 frames. It drops single-frame misreads. How often the accepted number was right was never measured against labels.

---

## Data Architecture

### DEC-006: File-based CSV output (not direct PostgreSQL writes) for tracking

**Decision:** CV pipeline writes to CSV files. PostgreSQL ingestion is a separate step.

**Why CSV first:**
- Pipeline can run without database connection (important for development)
- Easy to inspect/debug tracking output directly
- Phase 6 adds PostgreSQL writes once data volume justifies it

**Problem:** Every run overwrites `tracking_data.csv` (ISSUE-010).

**Solution (Phase 6):** Write to `data/games/{game_id}/tracking_data.csv` (per-game isolation) + INSERT into `tracking_frames` table in PostgreSQL.

---

### DEC-007: Smart TTL caching for all external API calls

**Decision:** All NBA API and external source data is cached to disk with TTL.

**TTL strategy:**
- Completed seasons (2022-23, 2023-24): `ttl=None` (infinite) — data never changes
- Active season (2024-25) stats: 24h TTL
- Injury reports: 6h (NBA official) / 30min (Rotowire)
- Prop lines: 15min (DraftKings/FanDuel)
- Historical odds: 7d
- BBRef data: 48h

**Why:** NBA API rate limits (0.8s minimum between calls). Without caching, even checking a model's features would trigger 20+ API calls, taking 16+ seconds. With caching, inference is instant.

---

### DEC-008: XGBoost for all ML models (not deep learning)

**Decision:** Use XGBoost as the primary framework across the trained model set (now grown well beyond the original 18 -- 31 prop model files plus 21+ LightGBM quantile models and hundreds of total artifacts in `data/models/`; `prop_model_stack.py` supports XGBoost, LightGBM, and CatBoost).

**Why XGBoost:**
- Tabular data with 27-52 features: XGBoost was chosen over neural nets (a separate comparison of six architectures reached the same MAE range, [CEILING.md](CEILING.md))
- Fast training: full model trains in <60 seconds on CPU
- Interpretable: `feature_importances_` + SHAP values available
- Robust to missing values (handles NaN natively)
- Sufficient data (3,685 games, 622 players, 221K shots)

**Why not neural networks yet:**
- Not enough CV game data (17 short clips) to justify deep learning on spatial features
- Phase 7+ (20+ full games): gradient boosting still likely wins on tabular features
- Phase 16 (200+ games): LSTM for possession sequence modeling — that's where deep learning earns its place

---

### DEC-009: Walk-forward validation for prop models (not random split)

**Decision:** Use walk-forward cross-validation for all prop models.

**Why walk-forward:**
- NBA stats have temporal structure: using future data to predict the past can make a score look better than it is
- Walk-forward: train on games 1-200, predict game 201; train 1-201, predict 202; etc.
- This is the validation method that matches actual deployment (predict today's game, trained on yesterday's history)

**Why not k-fold:**
- k-fold allows training on future games to predict past games — leakage
- MAE measured with k-fold would look better than it is (an estimate of 15-20% was written here; it was not measured)

---

## Model Design

### DEC-010: 7-layer feature hierarchy for prediction

**Decision:** Structure the master prediction formula as 7 layers, stacked from most-stable to most-volatile.

```
Layer 1: Season context (win%, home/away, rest)          — stable
Layer 2: Player history (gamelogs, rolling form)          — stable
Layer 3: Behavioral profile (CV: drives, spacing)         — medium
Layer 4: Matchup context (defender zone, synergy)         — medium
Layer 5: Game environment (refs, injuries, travel)        — volatile
Layer 6: Market signals (line movement, CLV)              — very volatile
Layer 7: Live state (current score, fatigue, momentum)    — real-time
```

**Why this matters:** When layers are added incrementally (Phase 4.6 → 6 → 7), each layer's contribution is measurable. You can attribute accuracy gains to specific data sources.

---

### DEC-011: 10K Monte Carlo simulations per game

**Decision:** Run 10,000 simulations of each game to produce stat distributions.

**Why 10K:**
- 1,000 sims: too much variance in distribution tails (P90/P10 unreliable)
- 10,000 sims: P10/P25/P75/P90 stable within ~0.5% run-to-run
- 100,000 sims: diminishing returns, takes ~20s (vs ~2s for 10K)

**Why Monte Carlo (not closed-form):**
- Possession dependencies (fatigue builds across possessions, foul trouble changes lineup)
- These dependencies are not analytically tractable
- Monte Carlo naturally handles them — each sim is a full possession-by-possession game

---

## Product Decisions

### DEC-012: Claude API for AI chat (not GPT-4 or custom LLM)

**Decision:** Use Claude API (currently `claude-sonnet-4-6`, see `src/analytics/chat.py`) for the AI chat interface.

**Why Claude:**
- Tool calls came back as clean JSON in my trials
- `render_chart` tool: Claude is reliable about calling it when data is available
- Long context window: can hold entire game analysis in context
- No model can be trusted not to invent a line, so every number in an answer has to come from a tool call

**Why not GPT-4:**
- Tool calling worked on both; I preferred Claude's multi-step answers. That was a judgment, not a recorded comparison

---

### DEC-013: Look at role player props first (original hypothesis; no edge found)

**Decision:** Focus edge detection on role player props (6-15 pts, 2-5 reb/ast range).

**Why role players:**
- I expected star prices to be the harder ones, because more informed money bets on them
- I expected role player prices to have wider spreads and to move more slowly. That was not measured
- I expected them to adjust slowly after news of a star's injury (blowout risk, usage shifts). The tests established no advantage
- The original thesis was that spatial CV data would help most for role players. That has not been shown: no gain from CV features has been measured in the prop models, and every candidate prop edge was rejected or retracted ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 4)

---

## Execution Decision Logic

DEC-014 to DEC-017: compare with the market price, tier floors with a no-bet default, two gates before sizing, and units-only paper sizing. Moved to [decisions-execution.md](decisions-execution.md#execution-decision-logic).

---

## Rejected Approaches

| Approach | Why Rejected |
|----------|-------------|
| Detectron2 for detection | Could not be installed in the project environment (DEC-001) |
| REST API polling during live games | WebSocket is more efficient for real-time win prob |
| SQLite as the only database | One writer at a time; the multi-process pipeline needs PostgreSQL. SQLite was later added as the fallback |
| Storing video frames in DB | 30fps x 48min = 86,400 frames per game -- disk prohibitive, CVs read from file |
| Neural net for props at current data scale | Gradient boosting is quick to train and a strong default on tables of this size; six model types, two of them neural networks, reached the same error range ([CEILING.md](CEILING.md)) |
| Using only box-score features | Spatial CV features were the original thesis; no gain from them has been measured |

---

See also: [BETTING](BETTING.md) (edge/EV/CLV math, line-shopping, paper loop)  - 
[EXECUTION_GUIDE](EXECUTION_GUIDE.md) (sized-bet pipeline)  - 
[risk-framework](risk-framework.md) (sizing caps, circuit breakers, live gate)  - 
[architecture/execution-engine](architecture/execution-engine.md) (venue routing)  - 
[label_strategy](label_strategy.md) (prop tiering).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
