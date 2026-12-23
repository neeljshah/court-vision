# CourtVision — Start Here

> **STALE / ORIGIN DOC (2026-06).** This page describes the original NBA
> computer-vision + betting system, which is now the *Origin lineage*, not the
> headline product. The current product is the converged 4-sport calibrated
> predictor, and no $ edge is claimed. Start with the buyer docs instead:
> - [PREDICTOR_PLATFORM.md](PREDICTOR_PLATFORM.md) — the product
> - [PREDICTOR_QUICKSTART.md](PREDICTOR_QUICKSTART.md) — run a prediction in minutes (needs the private repository)
> - [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) — the honesty truth-source

New to this project? Read this first.

> **Canonical references:**
> - [README.md](../README.md) — github landing + headline results
> - [CLAUDE.md](../CLAUDE.md) — AI-agent runbook
> - [PROJECT_INDEX.md](PROJECT_INDEX.md) — navigation map

---

## What This Is

CourtVision is an end-to-end NBA analytics pipeline that:

1. **Processed broadcast video** (earlier basketball pipeline, paused since 2026-09-17) into estimated court positions; coordinate accuracy was never validated
2. **Extracted spatial metrics** (defender distance, spacing, drive frequency) from those positions
3. **Trains models** that predict game outcomes and player stats; the video-derived features carry about zero measured weight (SHAP ~0) in the prop models today
4. **Runs 10,000 Monte Carlo simulations** per game to turn those predictions into probabilities (no market edge is claimed)

The original goal was to approximate commercial spatial tracking on a single consumer GPU. That goal was not met for basketball: the frozen audit accepted no game as coordinate-quality evidence (see [HIRE_PACKAGE.md](HIRE_PACKAGE.md) and [TRACKING.md](TRACKING.md)).

---

## Current Stage (Important)

CourtVision is in **post-Gate-1 validation** — the pre-game models were scored against real closing lines and none beats the close (NBA moneyline is indistinguishable at an underpowered n=372; MLB moneyline and soccer O/U 2.5 trail it); the in-play models are walk-forward-validated for calibration and trail the live market price where that was measured (MLB and soccer); the forward paper series has run since 2026-10-06 and has no verdict and no closing-line-value reading as of 2026-10-19 ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 5).

Where to skip the funnel:

- **Just want the numbers + how to verify?** → [PUBLIC_EVIDENCE.md](PUBLIC_EVIDENCE.md) (60-second scan, all reproducible)
- **Want to read the dense version?** → [README.md](../README.md)
- **Want the intelligence layer manifest (151 artifact files)?** → [INTELLIGENCE.md](INTELLIGENCE.md)

The focus when this page was written (June 2026) was intentionally narrow:

- maximize NBA prediction quality (games + props),
- prove reliability with leakage/calibration/drift gates,
- prove execution quality with CLV and risk controls.

Not the focus at that time:

- multi-sport expansion,
- heavy frontend polish,
- broad commercialization beyond validation milestones.

If you are contributing, prioritize tasks that improve prediction quality or evidence quality first.

---

## How It Works (Plain English)

```
NBA broadcast video (.mp4)
    │
    ▼
CV Tracker (YOLOv8 + Kalman filter + SIFT homography)
    │   Detects players frame-by-frame (reliable 10-player tracking is not demonstrated)
    │   Maps pixel positions → estimated court coordinates (feet; accuracy not validated)
    │   Identifies players via jersey OCR + deep re-ID
    ▼
Spatial Features (defender_distance, spacing_index, drive_freq, fatigue_proxy)
    │
    ▼
NBA API Enrichment (shot charts, play-by-play, hustle stats, 3 seasons)
    │
    ▼
60+ ML Features → Trained Models (XGBoost, Ridge, PyTorch)
    │   Win probability, 7 player props, xFG, DNP predictor, matchups
    ▼
10,000 Monte Carlo Simulations per game
    │
    ▼
Probabilities compared with sportsbook lines (paper only; no edge claimed)
```

---

## Setup

This page used to list setup and prediction commands for the full system. They need the engine,
the requirements files and the data, which are in the private repository, so they do not run on a
public clone. What does run here:

```bash
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
pip install "numpy>=1.24" "pandas>=2.0" "matplotlib>=3.8"
python scripts/platformkit/analytics_showcase/check_all.py
```

Details and scope limits: [REPRODUCE.md](../REPRODUCE.md).

---

## Key Numbers (honest / leak-free — see [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md))

> The funnel: **DATA → SIGNALS → MODELS → ENGINES → PREDICTIONS → INTELLIGENCE.** Earlier
> headline ROI/Brier figures were retracted as measurement artifacts (listed at the bottom).

| Metric | Value | Source |
|--------|-------|--------|
| Prop MAE @ q50 (leak-free, 20,354-row production-model chronological holdout) | PTS ~4.83 / REB ~1.92 / AST ~1.39 / FG3M ~0.89 | `scripts/verify_production_mae.py` (re-measured 2026-07-20) |
| Win-prob accuracy / Brier (3-fold WF) | 0.709 / 0.193 | `data/models/win_prob_metrics.json` |
| In-play endQ3 MAE lift vs pregame | ~46% pooled (~26% over naive carry-forward, WF) | leak-clean residual heads |
| In-play endQ3 Brier (leak-free) | ~0.141 | after removing a Q4 feature leak (caught in self-audit) |
| Betting vs **real** closing lines | break-even-minus-vig; AST edge RETRACTED 2026-07-21 (regime-dependent; no ROI edge claimed) — see JOB_EVIDENCE_PACKET | `scripts/run_gate1_full_analysis.py` → −2.00% unfiltered |
| CV pipeline | 17,254 cv_features rows / 241 games / 252 players · ~$0.10–0.13/game (earlier estimate, not re-measured) | `data/nba_ai.db` |
| DNP predictor AUC | 0.979 | committed metrics |
| In-play L5-proxy backtest (n=55,073) | RETRACTED as a result (JOB_EVIDENCE_PACKET section 4): graded against an L5 line proxy, a model-quality ceiling only; no figure is quoted here | ⚠️ L5 proxy; no closing-line-value reading exists as of 2026-10-19 |
| Shots in training data | 221,866 | |

**Retracted (artifacts the harness caught):** +18.38% ROI (market-follow grading bug → real break-even-minus-vig), endQ3 0.119 (Q4 leak → ~0.141), +54% in-play (L5 proxy). Full account: [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

---

## Project Status (2026-05-28)

| Phase | Description | Status |
|-------|-------------|--------|
| 1–13.5 | Data infra, CV tracker, NBA data, ML models, possession simulator, betting infra, FastAPI | ✅ Done |
| G | Full-game CV data collection (target 80 CLEAN) | 🟡 85 tracked / 7 full-feature — blocked behind ISSUE-022 `defender_distance=200.0` sentinel-vs-NULL |
| **Gate 1** | Real-Vegas re-grade vs DK/FD/MGM/BetRivers closes (8,360 bets) | ✅ **RUN** — market efficient: **break-even-minus-vig** (−2.00% unfiltered); the earlier "+18.38% filtered" was a market-follow grading artifact, retracted |
| In-play stack | endQ1/endQ2/endQ3 LGB + iter-68 v6_hp + iter-71 meta_blend | ✅ Shipped 2026-05-27 (CHANGELOG 0.17.0) |
| Intelligence layer | 151 artifact files (player/scheme/lineup/quality/calibration) | ✅ Shipped — manifest at [INTELLIGENCE.md](INTELLIGENCE.md) |
| Shadow-logged execution | Settlement engine + filter calibrator + decision-engine gates | ✅ Shipped 2026-05-27 |
| Sharp-book closing-line CLV | First reading on real closes | ⏳ none as of 2026-10-19; the forward paper series (since 2026-10-06) computes no CLV, and every markout cell is INSUFFICIENT ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 5) |
| Live trading desk UI | `/scan` + `/clv` + `/parlays` + `/live/{game_id}` + SSE arbs | ✅ Shipped 2026-05-27 |

For the full phase log see [ROADMAP.md](ROADMAP.md); for the forward strategic roadmap see ../ROADMAP.md *(private repository)*.

---

## Documentation Index

| Doc | What's In It |
|-----|--------------|
| **[PUBLIC_EVIDENCE.md](PUBLIC_EVIDENCE.md)** | **60-second scan: headline numbers + 30-sec verification commands** |
| **[INTELLIGENCE.md](INTELLIGENCE.md)** | **151-file intelligence-layer manifest (signals between CV + models)** |
| [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) | Explicit validation gaps + caveats |
| [architecture.md](architecture.md) | System design, module dependencies, data flow |
| [CV_TRACKING.md](CV_TRACKING.md) | Tracking pipeline deep-dive: homography, re-ID, OCR |
| [ML_MODELS.md](ML_MODELS.md) | Trained models: features, training, accuracy |
| [data_schema.md](data_schema.md) | PostgreSQL schema, CSV formats, API cache |
| [API.md](API.md) | FastAPI endpoints, request/response examples |
| [EXECUTION_GUIDE.md](EXECUTION_GUIDE.md) | Running batch jobs, training, deployment |
| [ROADMAP.md](ROADMAP.md) | Full phase-by-phase build plan |
| [PROJECT_INDEX.md](PROJECT_INDEX.md) | Canonical repository navigation map |
| ../MASTER_PLAN.md *(private repository)* | Full strategic plan + canonical facts table |

---

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md) for code style, PR workflow, and no-touch zones.

---
*Last verified: 2026-06-18 (last commit touching this file: f40809b9, doc-tree connection).*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
