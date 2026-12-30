# Demo Guide -- CourtVision

> **Status:** guide to the private application, checked 2026-12-30 for wording; the commands were not re-run that day. On a public clone, use the three checks in the first section.
> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

A deterministic walkthrough for evaluating the system. The headline product is
the converged 4-sport (NBA / MLB / Soccer / Tennis) calibrated prediction
platform; start with "The Predictor Platform" below. The FastAPI app, the NBA
prediction CLIs, and the CV pipeline are the NBA computer-vision lineage and are
covered on [a second page](DEMO_NBA_LINEAGE.md) as engineering evidence.

All numbers here are calibration / sharpness (Brier / RMSE / ECE), never a dollar
edge. The source for every figure is [the evidence packet](JOB_EVIDENCE_PACKET.md).

---

## What you can run on a public clone

```bash
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
pip install "numpy>=1.24" "pandas>=2.0" "matplotlib>=3.8" pytest
python -m scripts.platformkit.eval_gate.verify_public
python scripts/platformkit/analytics_showcase/check_all.py
python -m pytest scripts/platformkit/eval_gate/test_shin.py -q
```

| Command | What it shows |
|---|---|
| `verify_public` | recomputes the soccer over/under 2.5 row (7,558 matches) from published forecasts and prices: the model trails the close. The row is provisional ([known limitations](KNOWN_LIMITATIONS.md)) |
| `check_all.py` | runs the self-check of the saved analytics results; the bar is 0 failed ([REPRODUCE.md](../REPRODUCE.md) explains the totals) |
| `test_shin.py` | tests the code that takes the bookmaker's margin out of a price |

Nothing to install: [the site](https://neeljshah.github.io/court-vision/), the
[football tracking page](https://neeljshah.github.io/court-vision/soccer-tracking/) and the
[basketball checks](https://neeljshah.github.io/court-vision/tracking/basketball/).

---

## Prerequisites

| Requirement | Version |
|---|---|
| Python | 3.10 |
| Environment manager | conda (recommended) |
| GPU | RTX 4060 or equivalent recommended for CV; CPU fallback exists |
| OS | Linux or Windows (Windows tested, macOS untested) |

---

## Setup

The steps after the clone need the private tree. On a public clone, follow
[REPRODUCE.md](../REPRODUCE.md) instead.

```bash
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
conda create -n basketball_ai python=3.10 -y
conda activate basketball_ai
cp .env.example .env
```

For the predictor platform (the product) a slim install is enough -- it skips the
heavy CV / web / daemon stack:

```bash
pip install -r requirements-predictor.txt    # or: pip install -e .  -> cv-matchup / cv-predict / cv-live
```

For the full NBA computer-vision lineage (CV pipeline + FastAPI app), install the
full requirements instead:

```bash
pip install -r requirements.txt
```

Large data files are gitignored. To regenerate the NBA statistical data layer:

```bash
python scripts/ingest_fetch.py --count 80
python -m src.features.feature_engineering
```

To retrain the NBA models (optional -- pre-trained weights are in `data/models/`):

```bash
python -m src.prediction.player_props --retrain
python -m src.prediction.win_probability --retrain
```

---

## The Predictor Platform (the product)

One converged predictor per sport: a single calibrated win-probability anchors a
coherent pregame surface plus an in-game repricer, behind one unified CLI. These
commands need the private tree.

### One matchup -- pregame + in-game

```bash
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL \
    --elapsed 0 --home-score 0 --away-score 0
```

Returns one JSON object: a calibrated pregame block (`p_home_win`, `total_mean`,
`margin_home`) and an in-game block that reprices off the realized state -- with
`edge_claimed: false` baked into the response. Swap `--sport` for `mlb`,
`soccer`, or `tennis`.

### Run the scoreboards on committed fixtures (under 60s, private tree)

```bash
python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof
python -m scripts.platformkit.ingame_scoreboard         --corpus tests/fixtures/proof
```

Both print a per-sport verdict table directly. The `--corpus tests/fixtures/proof`
path runs the SAME code on a small committed slice (print-only; it never
overwrites the canonical reports), so a clone of the private tree can exercise the method
without the private corpora. A fixture run tests the code; it is not a result. The
full-data numbers are in [CALIBRATION_RECORD.md](CALIBRATION_RECORD.md) and
[INGAME_PROOF.md](INGAME_PROOF.md).

Full step-by-step is in `docs/PREDICTOR_QUICKSTART.md`; the proof-module map is in
`docs/PROOFS.md`.

---

## Validating the Environment

Tests are run per file (the full-suite collection freezes on a local box -- never
run `pytest tests/` unscoped). Run the predictor proof tests one file at a time,
for example:

```bash
python -m pytest tests/test_ingame_leak_free.py -q
python -m pytest tests/test_devig.py -q
```

Note: the suite has a documented tail of DB / GPU / optional-dependency failures
on a fresh clone; the betting-math core (devig / CLV / calibration) and the
predictor proof modules pass clean. See `docs/KNOWN_LIMITATIONS.md` for the
tracked failures and `docs/JOB_EVIDENCE_PACKET.md` for the honest test-pass
accounting (cite the per-file predictor tests, not an aggregate suite figure).

---

## The older NBA application and video pipeline

The FastAPI app, the NBA prediction commands and the paused basketball video pipeline have their own
page: [DEMO_NBA_LINEAGE.md](DEMO_NBA_LINEAGE.md). All of it needs the private tree.

---

## After the Demo

- `docs/JOB_EVIDENCE_PACKET.md` -- the honesty truth-source: every claim's proof artifact and the do-not-claim list
- `docs/PREDICTOR_PLATFORM.md` -- the product, in full (thesis, scorecards, architecture)
- `docs/PREDICTOR_QUICKSTART.md` -- run a calibrated prediction in minutes
- `docs/PROOFS.md` -- the proof-module index (which number has which record, and what needs private data)
- `docs/KNOWN_LIMITATIONS.md` -- current gaps, unchecked claims, and tracked failures
- `docs/PROJECT_INDEX.md` -- the full navigation hub

---

See also: [docs/PREDICTOR_PLATFORM.md](PREDICTOR_PLATFORM.md) |
[docs/PROOFS.md](PROOFS.md) | [docs/PROJECT_INDEX.md](PROJECT_INDEX.md)


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
