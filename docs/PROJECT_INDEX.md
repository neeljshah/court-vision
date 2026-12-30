# Project Index -- Navigation Hub

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

The product is a converged **calibrated prediction platform spanning 8 sport
surfaces** (NBA / MLB / Soccer / Soccer-international / Tennis / WNBA / NPB /
KBO, see `_SPORTS` in `scripts/platformkit/predict_matchup.py`) behind one
unified CLI: one win-probability per sport anchors a coherent pregame surface
plus an in-game repricer. The rigorously scoreboard-measured core is the
original 4 (NBA / MLB / Soccer / Tennis) -- the other four are wired through
the same predictor factory with narrower (moneyline-only) surfaces; see
[SPORTS_COVERAGE.md](SPORTS_COVERAGE.md) for the per-sport coverage matrix.
The selling point is RIGOR (leak-free / walk-forward / OOS discipline, with
self-caught retractions), the measured IN-GAME conditioning gain over a static prior, and honest
CALIBRATION -- never a fabricated dollar edge.

**Single honesty truth-source for every number:** [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).
Cite it; this repo does not restate retracted figures outside of it and
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

---

## Start here -- the honest product

| Document | What it is |
|----------|------------|
| **[JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)** | **TRUTH-SOURCE.** Every claim's proof artifact, adversarially audited, plus the explicit do-not-claim / retraction list. Read this first. |
| **[PREDICTOR_PLATFORM.md](PREDICTOR_PLATFORM.md)** | The product, in full: the thesis, the two scorecards (against the close, and in-game), the kernel/adapter architecture, why the rigor is the sell. |
| **[PREDICTOR_QUICKSTART.md](PREDICTOR_QUICKSTART.md)** | How one calibrated prediction is run in the private repository: slim install, one matchup (pregame + in-game), the scoreboards on test fixtures. |
| **[PRODUCT_ONE_PAGER.md](PRODUCT_ONE_PAGER.md)** | The one-page pitch: what it predicts, how good vs the market, why trust it, how to run it. |
| **[PROOFS.md](PROOFS.md)** | The provability index: every prediction claim mapped to its leak-free, out-of-sample proof module and its command (most need private inputs). |
| **[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)** | Explicit validation gaps, unvalidated claims, and the retraction context. |

### Run commands (private repository only)

```
# slim install (predictor only; no CV / web / daemon stack)
pip install -r requirements-predictor.txt        # or: pip install -e .  -> cv-matchup / cv-predict / cv-live

# one matchup, pregame + in-game, unified CLI
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL \
    --elapsed 0 --home-score 0 --away-score 0

# reproduce the leak-free scoreboards on fixtures (private tree only)
python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof
python -m scripts.platformkit.ingame_scoreboard         --corpus tests/fixtures/proof
```

All numbers these emit are calibration / sharpness (Brier / RMSE / ECE), never a
dollar edge. The canonical full-corpus numbers live in `vault/_Edge_Maps/_Beat_The_Close.md`
and `vault/_Edge_Maps/_Ingame_Scoreboard.md` (local, gitignored); the fixture
commands run the SAME code on a small committed slice.

---

## Architecture

One sport-blind kernel + per-sport adapters. Adding a sport is an adapter, not a
kernel rewrite.

| Document | Description |
|----------|-------------|
| [PLATFORM.md](PLATFORM.md) | The kernel/adapter split: `kernel/` (planned home of the shared code) + `domains/<sport>/` adapters. |
| [PLATFORM_TOOLING.md](PLATFORM_TOOLING.md) | The platformkit CLI surface and proof-module tooling. |
| [architecture/system-overview.md](architecture/system-overview.md) | The core systems and how they interconnect. |
| [architecture/possession-simulator.md](architecture/possession-simulator.md) | Possession Monte Carlo engine design -- why distributions beat point estimates. |

| Path | Contents |
|------|----------|
| `domains/<sport>/predictor.py` | Per-sport adapter: one calibrated win-prob anchors `predict()` / `to_jd()` (pregame) and `predict_live()` (in-game). Full `to_jd()` pregame+in-game adapters for `basketball_nba`, `mlb`, `soccer`, `soccer_intl`, `tennis`; moneyline-only adapters (no `to_jd()` yet) for `basketball_wnba`, `baseball_npb`, `baseball_kbo`. |
| `scripts/platformkit/cohesive_read.py` (`cv-predict`) | The coherent pregame surface off the anchor: moneyline, totals, margin. |
| `scripts/platformkit/live_read.py` (`cv-live`) | The in-game repricer: conditions the same prior on the realized state. |
| `scripts/platformkit/predict_matchup.py` (`cv-matchup`) | The unified CLI: pregame surface + in-game reprice in one JSON read, `edge_claimed: false` baked in. |
| `scripts/platformkit/proof_*` | Leak-free / OOS proof modules (`proof_nba`, `proof_mlb`, `proof_soccer`, `proof_tennis`, shared `proof_common`) behind the scorecards; the scorecard numbers come from the private corpora. |
| `kernel/` | Sport-blind configuration schemas, conformance and golden-set kit, proof metrics; the other packages are empty placeholders. |

---

## Methodology and validation (the rigor that is the sell)

| Document | Description |
|----------|-------------|
| [research/validation-methodology.md](research/validation-methodology.md) | CLV-over-ROI doctrine, null-hypothesis discipline, no K-fold on time series. |
| [quant-methodology.md](quant-methodology.md) | Walk-forward CV, leak guards, multi-corpus calibration acceptance gate. |
| [backtest-methodology.md](backtest-methodology.md) | Leak-free backtest construction and the market-efficiency findings. |
| [models/calibration.md](models/calibration.md) | Probability calibration -- Platt / isotonic / temperature, ECE, Shin devig. |
| [risk-framework.md](risk-framework.md) | Decision-layer guardrails (kill-switch, drawdown) as an engineering demonstration. |

---

## Demo and contribution

| Document | Description |
|----------|-------------|
| [DEMO.md](DEMO.md) | Deterministic walkthrough: environment, prediction CLIs, FastAPI app, CV pipeline. |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Setup, branch/PR workflow, the ML/prediction ship-gate, repo hygiene. |
| [../README.md](../README.md) | GitHub entry point -- funnel narrative with honest numbers. |
| [../CLAUDE.md](../CLAUDE.md) | AI-agent runbook (truth-source routing). |

---

## Tracking: current football work and the earlier basketball pipeline

Current tracking work is the football broadcast sample (first two rows of the table) and a new basketball pipeline in development ([tracking plan by sport](https://neeljshah.github.io/court-vision/tracking/)).

The platform grew out of **CourtVision**, an earlier NBA broadcast-video computer-vision
pipeline, paused since 2026-09-17. This is real, substantial engineering and the origin of the validation
machinery -- but it is **lineage, not the headline**. I have found no
measured forecast lift from the CV-derived features. Earlier text gave this as SHAP ~0, but the recorded lift
file holds no CV data, so it is not a reading of their importance; there is NO CV moat / edge claim. The product is the converged predictor platform above. The older
docs below document that CV pipeline as engineering evidence:

| Document | Description |
|----------|-------------|
| [FOOTBALL_TRACKING.md](FOOTBALL_TRACKING.md) | Football broadcast tracking work sample: how it works, spot checks, limits (text updated 2026-12-29). |
| [FOOTBALL_TRACKING_QA.md](FOOTBALL_TRACKING_QA.md) | Football tracking questions and answers: checks, failures, what carries to a new match (text updated 2026-12-29). |
| [BASKETBALL_TRACKING.md](BASKETBALL_TRACKING.md) | The new basketball tracker, in development: each check, what passed, came close and failed (2026-12-30). |
| [BASKETBALL_TRACKING_QA.md](BASKETBALL_TRACKING_QA.md) | Questions a reviewer asks about those checks (2026-12-30). |
| [BASKETBALL_TRACKING_CHECKS.md](BASKETBALL_TRACKING_CHECKS.md) | The basketball checks one by one: what I tried, the result, the pass mark, the games (2026-12-30). |
| [TRACKING.md](TRACKING.md) | Where each sport stands (first table, 2026-12-30), then the frozen September 2026 audit. |
| [CV_TRACKING.md](CV_TRACKING.md) | The earlier basketball CV pipeline, paused since 2026-09-17: YOLOv8n -> SIFT homography -> Kalman + Hungarian -> OSNet re-ID. |
| [architecture/cv-pipeline.md](architecture/cv-pipeline.md) | Full CV layer design. |
| [ML_MODELS.md](ML_MODELS.md) | The NBA prop / win-prob model stack. |
| [INTELLIGENCE.md](INTELLIGENCE.md) | The 151-file NBA intelligence-layer manifest. |
| [PLAYER_INTELLIGENCE.md](PLAYER_INTELLIGENCE.md) | Per-player statistical dossiers (showcase + honest scope). |
| [DATA.md](DATA.md) | Data sources and ingest pipeline. |
| [API.md](API.md) | FastAPI reference. |
| [BETTING.md](BETTING.md) | Decision-layer engineering (de-vig, Kelly, CLV) -- an engineering demonstration, not a claimed edge. |

---

## Source code map

| Path | Contents |
|------|----------|
| `domains/` | Per-sport predictor adapters (the product). |
| `scripts/platformkit/` | Unified CLI + proof modules. |
| `kernel/` | Sport-blind configuration schemas, conformance and golden-set kit, proof metrics; the other packages are empty placeholders. |
| `src/tracking/` | CV: YOLOv8 detection, re-ID (OSNet, color), homography, Kalman/Hungarian. |
| `src/features/` | Feature engineering -- CV spatial + API-derived features. |
| `src/prediction/` | NBA prop / win-prob models, calibration, devig, backtester (large research surface; small load-bearing graph). |
| `src/sim/` | Possession Monte Carlo simulator. |
| `src/loop/` | LLM-free signal-discovery loop + the honest ship gate. |
| `api/` | FastAPI serving layer (NBA lineage demonstration). |
| `tests/` | Per-file test suite; `tests/fixtures/proof/` holds the committed proof fixtures. |

---

*Numbers are calibration / sharpness only, never a dollar edge. The single honesty
truth-source is [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
