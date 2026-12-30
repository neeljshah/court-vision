# Models & Calibration

> **Status:** index page, current, checked 2026-12-30. The results these models reached are in [scoreboard.md](../scoreboard.md): no pregame model scored better than the closing price.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

This folder documents the layer between raw signals and priced markets: how each sport's one
calibrated win-probability anchor is built, how player-prop distributions are priced, how
signals are catalogued, and the leak-avoidance/validation discipline every number inherits.

> Everything here is a calibration/sharpness claim (Brier, RMSE, ECE, coverage), never a dollar
> edge. The single numeric truth-source is [../JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md).

---

## Pages in this folder

The first four describe the code in use; the next three are NBA pages written in spring 2026, and their numbers
marked "development figure" are not results.

| Doc | What it covers |
|---|---|
| [calibration-and-validation.md](calibration-and-validation.md) | The sport-blind kernel machinery: proof metrics, the three recalibration methods (Platt / isotonic / temperature) and when each is used, the two leak-avoidance seams (`IngestManifest`, `FeatureSpec`), the parity-matrix gate, walk-forward + truncation-invariance |
| [signal-factory-and-ratings.md](signal-factory-and-ratings.md) | The signal registry (one row per signal *definition*), the signal factory (proposal generator), and the role-aware "2K-style" player/team rating builders |
| [possession-simulators.md](possession-simulators.md) | The cross-sport sequence Monte-Carlo engines (NBA possessions, MLB pitches, soccer Dixon-Coles scorelines, tennis points) and the anchor-coherence pattern they share |
| [pregame-props.md](pregame-props.md) | The cross-sport player-prop pricing chain: rate x exposure -> dispersion -> calibration, per sport |
| [model-registry.md](model-registry.md) | The NBA-specific model-artifact inventory (which `.pkl`/`.json` backs which stat) |
| [feature-inventory.md](feature-inventory.md) | The NBA feature stack and the walk-forward-rejected feature blocks (honest REJECTs recorded) |
| [calibration.md](calibration.md) | NBA-specific calibration detail (Shin devig worked example, per-tier ECE targets) predating the kernel extraction |
| MODEL_UNIVERSE.md *(private repository)* | The NBA-specific model-planning catalog (legacy, pre-kernel-extraction) |

---

## How good are they?

| Question | Short answer | Where |
|---|---|---|
| Better than the closing price? | No. MLB and soccer trail it; the NBA sample is too small to tell | [scoreboard.md](../scoreboard.md) |
| Are the probabilities calibrated? | Average gap of about 0.01 to 0.02 per sport after recalibration | [calibration.md](calibration.md#what-has-been-measured-four-sports) |
| How far off are the NBA player forecasts? | Points 4.83, rebounds 1.92, assists 1.39 per game on average | [JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md) section 3 |
| Did extra signals help? | None of the 60 classes tested | [signal-inventory.md](../signal-inventory.md#the-60-tested-classes-by-sport) |

---

## The one-anchor principle

Every sport produces exactly one calibrated win-probability. Totals, spreads, 1X2, props, and
the in-game reprice are all derived from that single anchor (via a Monte-Carlo engine bisected to
match it, or an analytic joint distribution tilted to match it), so a change to the anchor
reaches every market at once, and two markets agree with each other up to sampling noise. See [possession-simulators.md](possession-simulators.md) for the per-sport mechanics
and [../architecture/system-overview.md](../architecture/system-overview.md) for where this sits
in the funnel.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](../INDEX.md) - [Home](../../README.md) - [Glossary](../GLOSSARY.md)
