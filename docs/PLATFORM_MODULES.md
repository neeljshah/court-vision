# The platform's modules, build program and data census

> **Status (2026-12-30):** a companion to [PLATFORM.md](PLATFORM.md), split off to keep that page short. The module map
> describes the design in mid-2026. The build counts are a snapshot of 2026-07-07 and were not refreshed.
>
> **Repository layout note.** Apart from `kernel/`, the files named here are private.

## Module Map (path -> responsibility)

| Layer | Module(s) | Responsibility |
|---|---|---|
| kernel / config | `kernel/config/{context,stats,clock,roster,game_state,entities,pbp,roster,court,speed}.py` | The nine typed sub-configs of `SportContext` -- the runtime contract |
| kernel / conformance | `kernel/testing/conformance.py` | `check_sport_context()` -- mechanical adapter validation |
| kernel / sim | `kernel/sim_framework/` (+ `joint/`) | Reserved namespace (stub); the Monte-Carlo and `JointDistribution` code runs per adapter today |
| kernel / validation | `kernel/validation/proof_metrics.py` | Brier / RMSE / ECE proof metrics, sport-blind |
| feature seam | `scripts/platformkit/feature_spec_core.py` | `FeatureSpec` / `FeatureField` / `build_base_matrix` (train==inference) |
| provenance seam | `scripts/platformkit/ingest_manifest_core.py` | `IngestManifest` / leak-class constants / freshness SLA |
| parity gate | `scripts/platformkit/parity_matrix.py` | Fail-closed census x manifest x feature_spec grid |
| import guards | `scripts/platformkit/check_import_contract.py` | Kernel-purity + cross-adapter-ban (AST-only) |
| new-sport codegen | `scripts/platformkit/new_sport_scaffold.py` | Stamp the three decl seams; the 9-step playbook |
| train/infer parity | `improve/parity_check.py` | `parity_ok()` -- catch silent zero-read feature wiring bugs |
| per-sport adapter | `domains/<sport>/{predictor,feature_spec,ingest_manifest,adapter}.py` | The only new code per sport |
| always-on stack | `supervisor/manifest.py`, `boot.ps1` | Process inventory + DAG-ordered boot (see [PLATFORM_TOOLING](PLATFORM_TOOLING.md)) |
| serving | `predict_service/{app,produce,assemble,scheduler,store,contracts}.py` | Auto-API (:8099) + producer; one calibrated envelope per sport |

For the tooling CLIs, proof-module surface, supervisor process table, and the
robustness test matrix see **[PLATFORM_TOOLING.md](PLATFORM_TOOLING.md)**. For the
end-to-end CV-origin map see **[../ARCHITECTURE.md](../ARCHITECTURE.md)**; for the six
core decision systems see **[architecture/system-overview.md](architecture/system-overview.md)**.

---

## The Build Program -- kernel extraction, dated snapshot

The `kernel/` + `domains/<sport>/` split is worked on by
an automated build harness (`scripts/platform_harness/`) working a task backlog under the same
gates as everything else in this repo. Status as recorded on 2026-07-07 by the harness's own
status probe (the harness is private; this snapshot is not refreshed here):

```
python scripts/platform_harness/build_status.py
program=platform_v1  phase_cursor=0
tasks  total=83  done=53  in_progress=0  review=0  blocked=0  rejected=0  todo/ready=30
percent_done=63.9%
```

53/83 tasks were done (63.9%) on that date. Full loop mechanics -- probe / adjudicate / plan-wave / spec / spawn /
review / gate / merge, the `HOT_FILES` serialization rules, the game-day landing filter -- are
documented in **[PLATFORM_HARNESS.md](PLATFORM_HARNESS.md)**; the always-on runtime fleet this
harness is separate from (it builds code, the daemons run it) is documented in
**[DAEMONS.md](DAEMONS.md)**.

One concrete extraction artifact worth naming: the ten `CV_CFG_*` dual-path config flags
(`CV_CFG_STATS`, `CV_CFG_PBP`, `CV_CFG_COURT`, `CV_CFG_CLOCK`, `CV_CFG_LEAGUE_CLIENT`,
`CV_CFG_ROSTER`, `CV_CFG_SPEED`, `CV_CFG_GAMESTATE`, `CV_CFG_ENTITIES`, `CV_CFG_ATLAS`) are
registered in `src/brain/flags.py`, every one **default-OFF** with `flag_allowed_on=False` until
its own recorded gate verdict (byte-identical fixture slate ON==OFF, pytest green, loop dry-run
green). Registering a flag is not the same as flipping it -- per the human-gated-paths and
no-edge-claims invariants, this program never flips a flag ON unattended.

`domains/basketball_nba` is carrying real ingest work as part of this deepening, not just
scaffolding: `ingest_espn_player_box.py` backfills the 2025-26 per-player box gap (stats.nba.com is
blocked from this route; ESPN's site.api is the documented working substitute) directly into the
existing `quarter_box` cache shape, so the pre-existing pure transform in `ingest_boxscores.py`
needs zero changes to consume it.

### The census -- the domain-expansion queue

`data/frontend/ops/data_census.json` is the machine-readable answer to "what's on disk, what's
derivable from it, and what's actually built" per sport -- CENSUS -> DIFF -> FACTORY (walk every
source, list what claim families are derivable and their BUILT/PARTIAL/UNBUILT status, then feed
UNBUILT-with-`leverage_rank` families into the standing priority queue). This is the same census
step 2 of the [new-sport playbook](PLATFORM.md#the-kerneladapter-contract-what-a-new-sport-must-implement) runs (`python -m data_registry.inventory scan`) -- one
mechanism serves both "what should this existing sport build next" and "is a new sport's corpus
non-empty enough to onboard." Full per-sport inventory and the priority queue itself:
**[DATA_DEPTH.md](DATA_DEPTH.md)**.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
