# System Overview — CourtVision

> **Status (2026-12-30): superseded by [ARCHITECTURE.md](../ARCHITECTURE.md).** This page stays as a one-screen
> orientation. It describes the private tree; what runs on a public clone is in [REPRODUCE.md](../REPRODUCE.md).

---

## One-screen orientation

The project forecasts NBA, MLB, soccer and tennis games and scores the forecasts against the closing price. Four sport
adapters (`domains/<sport>/`, private) share one way of being tested. `kernel/` is the planned home of the shared code:
today it holds the configuration, the conformance checks and the scoring metrics, and its other packages are empty names.

- **One win probability per game.** The other markets are derived from it. The simulated scores give that probability
  back up to the random variation of the simulation.
- **What a new sport has to supply:** a configuration (`SportContext`), a list of input columns (`feature_spec.py`) and a
  list of its data sources with what was known when (`ingest_manifest.py`). A grid checks all three for every sport.
  International soccer has all three as well as its own forecaster; it has no comparison with a pregame closing price.
- **Serving.** A supervisor starts the forecast producer, the read-only API and the capture jobs in order. Capture had
  outages, and coverage differs by source. Every job is paper only; no live order path exists.
- **Tracking players from TV footage** is a separate work sample. It feeds none of the forecasts ([TRACKING.md](TRACKING.md)).

**What was measured.** No model here scored better than the closing price. NBA winner: the 372-game sample cannot tell the
two apart. MLB winner and soccer over/under 2.5: behind, with intervals that exclude zero ([recompute](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)). Totals and
ATP tennis: behind, without an interval. During a game, knowing the score improves on my own fixed pregame forecast, but on
177 cleaned MLB games the model was behind the live price ([paired test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).

**The soccer row is provisional.** The published run let a forecast use results of matches played earlier on the
same day. A private diagnostic that removes this still trails the close by about 0.0074. A corrected public run is
pending ([known limitations](KNOWN_LIMITATIONS.md)).

### Where to go next

| You want | Read |
|---|---|
| End-to-end technical map (CV origin -> ML -> serving) | [ARCHITECTURE.md](../ARCHITECTURE.md) |
| Kernel/adapter contract + 9-step new-sport playbook + parity mechanism | [PLATFORM.md](PLATFORM.md) |
| Tooling CLIs, supervisor process table, robustness test matrix | [PLATFORM_TOOLING.md](PLATFORM_TOOLING.md) |
| The architecture layer by layer | [architecture/system-overview.md](architecture/system-overview.md) |
| Honest, adversarially-audited numbers + do-not-claim list | [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) |
| Known limitations | [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) |
| Full doc map | [INDEX.md](INDEX.md) |


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
