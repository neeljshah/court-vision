# Documentation

[Football tracking](FOOTBALL_TRACKING.md) turns TV wide shots into pitch maps; a player's position
error is not measured yet ([checks and limits](FOOTBALL_TRACKING_QA.md)).

[Forecast evidence](../EVIDENCE.md) links each result to its source. Also start with
[what was retracted](JOB_EVIDENCE_PACKET.md#4-retired-figures-retracted-or-unverifiable-not-claimed-anywhere-in-this-repository),
[a public check you can run](../REPRODUCE.md) or the [full documentation index](INDEX.md).
Files ending in `.previous` or `.superseded_*` are historical copies.

> **Non-negotiable framing.** This is a calibrated predictor, not a betting-edge product. The
> honest, defensible win is "match the devigged close within noise" on efficient pregame markets (measured: NBA moneyline indistinguishable at an underpowered n=372; MLB moneyline and soccer O/U 2.5 TRAIL the close with 95% CIs above zero; corrected 2026-10-06 from DM_RECOMPUTE_2026-09-24),
> plus a measured, calibrated in-game conditioning improvement. No dollar edge, ROI, or "beat the
> close" claim appears anywhere in these docs outside of explicit retraction context. The single
> truth source for any number is [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

---

## By subsystem

| Subsystem | What it covers | Docs |
|---|---|---|
| **Architecture** | System overview, layer-by-layer data flow, directory map, design invariants | [docs/architecture/](architecture/) -- start at [system-overview.md](architecture/system-overview.md) |
| **Kernel** | The sport-blind `kernel/` -- configuration schemas, conformance and golden-set kit, proof metrics; the other packages are empty placeholders | [docs/kernel/](kernel/) -- start at [README.md](kernel/README.md) |
| **Platformkit** | The `scripts/platformkit/` toolkit -- CLIs, gates, ledgers, proof harnesses | [docs/platformkit/](platformkit/) -- start at [README.md](platformkit/README.md) |
| **Domains** | Per-sport hypothesis ledgers are public (`domains/<sport>/`: NBA, MLB, soccer, tennis); the adapters are private | [docs/domains/](domains/) -- start at [README.md](domains/README.md) |
| **Tracking** | Football broadcast tracking work sample, and the basketball record | [FOOTBALL_TRACKING.md](FOOTBALL_TRACKING.md) - [TRACKING.md](TRACKING.md) |
| **Models** | Model registry, calibration methodology, feature inventory, signal factory | [docs/models/](models/) -- start at [README.md](models/README.md) |
| **In-play** | The live/in-game conditioning layer -- the one measured, calibrated gain (against a static prior; behind the live market) | [LIVE_ENGINE_V2.md](LIVE_ENGINE_V2.md) |
| **Execution** | Line-shopping, devig, sizing, paper-trading, CLV grading | [EXECUTION_GUIDE.md](EXECUTION_GUIDE.md) - [BETTING.md](BETTING.md) - [architecture/execution-engine.md](architecture/execution-engine.md) |
| **Ops** | Daemons, supervisor, deployment, runbooks | [PRODUCTION_RUNBOOK.md](PRODUCTION_RUNBOOK.md) |
| **Data** | Ingestion pipelines, corpora, freshness SLAs, the data census | [DATA.md](DATA.md) - [DATA_DEPTH.md](DATA_DEPTH.md) |

---

## The funnel, in one line

```
DATA -> SIGNALS -> MODELS -> ENGINES (simulation) -> PREDICTIONS (markets) -> EXECUTION -> GRADING
```

Every stage feeds the next. One calibrated win-probability per sport anchors every market it
prices, so a change anywhere propagates coherently instead of producing four models that can
disagree. The full layer-by-layer walkthrough with code paths at every arrow is
[docs/architecture/system-overview.md](architecture/system-overview.md).

---

## Orientation documents (read these first)

| Doc | Why |
|---|---|
| [../README.md](../README.md) | The front door -- what this is, headline capabilities, quickstart |
| [INDEX.md](INDEX.md) | The exhaustive, role-based map of every tracked document |
| [../ARCHITECTURE.md](../ARCHITECTURE.md) | Root-level end-to-end technical map (CV pipeline lineage + funnel) |
| [PLATFORM.md](PLATFORM.md) | The `kernel/` + `domains/<sport>/` contract -- the current architecture direction, in depth |
| [GLOSSARY.md](GLOSSARY.md) | Every term defined once (CLV, leak-free, walk-forward, Shin devig, Brier, Kelly, devig, parity) |
| [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) | The single honesty truth-source -- every claim's proof artifact + the do-not-claim list |
| [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) | Open gaps, honestly stated |

## New here? Three ways in

1. **I want the big picture.** [../README.md](../README.md) -> [docs/architecture/system-overview.md](architecture/system-overview.md).
2. **I want to add a sport.** [PLATFORM.md](PLATFORM.md) (the 9-step playbook) -> [docs/kernel/README.md](kernel/README.md) (what you get for free) -> an existing adapter as a template (the adapters are in the private repository; the public `domains/` folder holds only each sport's validation ledger).
3. **I want to run something.** [../REPRODUCE.md](../REPRODUCE.md) has the four commands that work on a public clone. The predictor CLI is in the private repository; [PREDICTOR_QUICKSTART.md](PREDICTOR_QUICKSTART.md) describes it.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
