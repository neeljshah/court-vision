# System Overview

> **Status:** current overview of the private system, checked 2026-12-30. The results are in [scoreboard.md](../scoreboard.md). The forward paper record has no verdict yet.

**On this page:** [The one-sentence architecture](#the-one-sentence-architecture) - [Layer by layer](#layer-by-layer) - [The kernel / domain split](#the-kernel--domain-split) - [What a public clone holds of each layer](#what-a-public-clone-holds-of-each-layer) - [What replaced the old "5 systems + planned System 6" framing](#what-replaced-the-old-5-systems--planned-system-6-framing)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

*Reference document -- the architecture in one picture, then each piece explained.*

> **Supersedes the earlier "6 Core Systems" framing of this file**, which described a
> single-sport, dollar-denominated betting product with an agentic research layer marked
> "planned." Both are now real and different from that description: the platform is
> multi-sport (`kernel/` + `domains/<sport>/`, four sports built), the discovery loop is
> built and has run (it has not yet found a signal worth using), and every sizing/execution number in this codebase is a
> **unit**, never a dollar amount -- see `../../.claude/rules/no-edge-claims.md` *(private repository)*
> and [`../JOB_EVIDENCE_PACKET.md`](../JOB_EVIDENCE_PACKET.md) for why.

---

## The one-sentence architecture

A sport-blind **kernel** (walk-forward validation, calibration, Monte-Carlo simulation, the
discovery loop, devig/sizing math) is shared by thin per-sport **domain adapters** (NBA, MLB,
soccer, tennis, ...), each of which emits one calibrated win-probability that anchors every
market it prices; predictions flow through a paper-only layer that records and grades them. Closing-line
value is the planned yardstick, and as of 2026-10-23 it had no reading.

```mermaid
flowchart TD
    subgraph DATA["DATA -- per-sport ingestion"]
        D1["ESPN / MLB StatsAPI / Sackmann /\nfootball-data / odds and prop feeds"]
    end

    subgraph SIGNALS["SIGNALS -- leak-safe features"]
        S1["feature_spec.py (train==inference)\nteam ratings, per-player rates, atlases"]
    end

    subgraph MODELS["MODELS -- one calibrated anchor per sport"]
        M1["win-probability model\n(Elo / Poisson / NegBinom / NNLS)"]
        M2["leak-free recalibration\n(Platt / temperature / isotonic)"]
        M1 --> M2
    end

    subgraph ENGINES["ENGINES -- simulation"]
        E1["kernel/sim_framework\nMonte-Carlo paths bisected to the anchor"]
        E2["JointDistribution\n(coherent score matrix, SGP pricing)"]
        E1 --> E2
    end

    subgraph MARKETS["PREDICTIONS -- the market surface"]
        P1["moneyline / totals / spreads /\n1X2 / props / SGP -- all derived\nfrom the one anchor"]
    end

    subgraph LIVE["IN-GAME -- the repricer"]
        L1["predict_live(): re-price the same\nanchor against realized state"]
    end

    subgraph EXEC["EXECUTION -- paper only"]
        X1["devig -> EV -> tier gate ->\nunit sizing (never $) -> shadow log"]
    end

    subgraph GRADE["GRADING -- honesty loop"]
        G1["CLV ledger + greenlight gate\n(fail-closed, red until the record passes)"]
        G2["kernel/loop discovery + ship gate\n(SHIP / VARIANCE_ONLY / DEFER / REJECT)"]
    end

    DATA --> SIGNALS --> MODELS --> ENGINES --> MARKETS
    MARKETS --> LIVE --> EXEC --> GRADE
    G2 -. "reshapes" .-> SIGNALS
    G1 -. "feeds back into" .-> M2
```

---

## Layer by layer

| Layer | What it does | Owning code |
|---|---|---|
| **DATA** | Keyless, as-of-stamped ingestion per sport; every corpus tagged with a leak class (`LEAK_PRE_GAME` / `LEAK_IN_GAME` / `LEAK_POST_GAME` / `LEAK_REFERENCE`) and a freshness SLA | `domains/<sport>/ingest_*.py`, `scripts/platformkit/ingest_manifest_core.py` |
| **SIGNALS** | A frozen `FeatureSpec` per domain declares the base feature matrix as an ordered tuple; one function (`build_base_matrix`) derives it identically at train and inference | `domains/<sport>/feature_spec.py`, `scripts/platformkit/feature_spec_core.py` |
| **MODELS** | A raw rating model (Elo / Poisson / NegBinom / NNLS, sport-specific) is mapped through a leak-free recalibrator to ONE calibrated win-probability -- the anchor | `domains/<sport>/predictor.py`, `domains/<sport>/ratings.py` / `elo*.py` |
| **ENGINES (simulation)** | The Monte-Carlo path framework is bisected so its win-marginal equals the anchor; totals, margins, and props fall out of the same simulated paths, so the markets agree with the moneyline up to sampling noise | `kernel/sim_framework/` (target-state), per-adapter engines today (`domains/<sport>/`, `src/sim/`) |
| **PREDICTIONS (markets)** | `to_jd()` returns one `JointDistribution` covering the whole market surface for that sport; `predict()` / `predict_live()` are the two public entry points every domain exposes | `domains/<sport>/predictor.py`, `scripts/platformkit/predict_matchup.py` (unified CLI) |
| **EXECUTION** | Devig (Shin 1992) -> EV in probability space -> tier gate (A/B/C by EV magnitude, below-floor = no bet) -> unit sizing (flat + capped fractional Kelly, **never dollars**) -> append-only shadow/paper log | `scripts/platformkit/execution/`, `scripts/platformkit/paper/`, `scripts/platformkit/prop_paper*.py` |
| **GRADING** | Every paper position is meant to be settled and joined to a closing snapshot; in the older workflow a result could be recorded without one; CLV is the only money-adjacent yardstick (no reading yet), and a fail-closed **greenlight gate** blocks any "channel is working" claim until fixed criteria pass on out-of-sample halves | `scripts/platformkit/clv_ledger*.py`, `scripts/platformkit/grade_paper*.py`, `scripts/platformkit/eval_gate/`, `scripts/platformkit/econ/` |
| **SELF-IMPROVE** | A discovery loop mines model residuals and enumerates feature transforms; every candidate signal passes a multi-criterion ship gate (walk-forward, null-shuffle, ablation, calibration, CLV, multiple-comparisons-corrected) before it can ship -- all 60 classes tested against the close were rejected | `kernel/loop/` (target-state), `src/loop/` + `scripts/platformkit/autoloop/` today, ledger at `scripts/platformkit/reject_ledger.py` |

---

## The kernel / domain split

The design splits the layers above in two: shared, sport-blind code in `kernel/`, and one
thin adapter per sport in `domains/<sport>/`. This is the core architectural decision of the platform --
full rationale, the three frozen "seams" a new sport must implement, and the fail-closed parity
matrix that keeps every sport honest are documented in **[../PLATFORM.md](../PLATFORM.md)** and,
at the module level, in **[../kernel/README.md](../kernel/README.md)**.

```mermaid
flowchart LR
    subgraph K["kernel/ (sport-blind)"]
        direction TB
        K1[loop]
        K2[sim_framework]
        K3[validation]
        K4[decision]
        K5[config]
        K6[testing / conformance]
    end
    subgraph AD["domains/&lt;sport&gt;/ (adapter)"]
        direction TB
        A1[predictor.py]
        A2[feature_spec.py]
        A3[ingest_manifest.py]
    end
    K -- "consumed by" --> AD
    AD -. "SportContext + 3 seams,\nchecked by kernel/testing/conformance.py" .-> K
```

Four adapters are shipped today: `basketball_nba`, `mlb`, `soccer`, `tennis` (plus a census-only
`soccer_intl`, and `wnba` / `baseball_kbo` / `baseball_npb` / `cross_sport_market` in varying
stages of build-out, plus `baseball_intl` (claims-only) and `nfl` (scaffold) -- see
[../domains/README.md](../domains/README.md)). Adding a sport means writing the adapter; `kernel/`
does not change.

> **Honest status note.** Several `kernel/` subtrees named in the diagram above (`loop`,
> `sim_framework`, `decision`) are today **reserved namespaces** -- the working logic still lives
> per-adapter and in `scripts/platformkit/`. See
> [../kernel/README.md](../kernel/README.md#implementation-status) for the exact
> implemented-vs-stub table rather than assuming the diagram reflects shipped code.

---

## What a public clone holds of each layer

| Layer | In the public repository |
|---|---|
| Data | not public; [data cards](../evidence/CORPUS_DATA_CARDS_2026-09-22.md) describe the main datasets |
| Signals | [the list of tested classes and verdicts](../signal-inventory.md#the-60-tested-classes-by-sport) |
| Models | not public; [how the pregame models work](../papers/PREGAME_VS_CLOSE_2026.md) and [7,558 scored soccer forecasts](../evidence/pregame_vs_close/README.md) |
| Simulation | not public; [description by sport](../models/possession-simulators.md) |
| Validation | public code: [scripts/platformkit/eval_gate/](../../scripts/platformkit/eval_gate/) |
| Execution (paper) | public code for fills and markouts: [scripts/platformkit/execution/](../../scripts/platformkit/execution/) |
| Grading | public code: [clv_ledger.py](../../scripts/platformkit/clv_ledger.py); [nightly records](../evidence/forward/) |
| Tracking | not public; [football write-up](../FOOTBALL_TRACKING.md) and [sample output](../../webapp/public/soccer-tracking/sample_output.csv) |

---

## What replaced the old "5 systems + planned System 6" framing

| Old name | Current equivalent |
|---|---|
| System 1 -- Possession Simulator | per-sport transition/possession logic in `domains/<sport>/` + `src/sim/` (target: `kernel/sim_framework/`) |
| System 2 -- Line Evaluator | The devig + EV step inside `scripts/platformkit/execution/` and `scripts/platformkit/prop_edge*.py` |
| System 3 -- Correlation Engine | `JointDistribution` (per-adapter `to_jd()`), `scripts/platformkit/sgp_pricer.py` |
| System 4 -- Kelly Sizer | The unit-sizing step in `scripts/platformkit/execution/` -- **units, never dollars** |
| System 5 -- Execution Router | `scripts/platformkit/execution/` (paper-only; see [execution-engine.md](execution-engine.md)) |
| System 6 -- Agentic Research (planned) | **Built**: `src/loop/` + `scripts/platformkit/autoloop/` (cross-sport scheduler) |

---

*See [../models/README.md](../models/README.md) for the model/calibration layer, and
[../models/possession-simulators.md](../models/possession-simulators.md) for the cross-sport
simulation engines. See [execution-engine.md](execution-engine.md) for routing detail. See
[../kernel/README.md](../kernel/README.md) for the sport-blind machinery and
[../PLATFORM.md](../PLATFORM.md) for the full adapter contract and build-program status.*

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](../INDEX.md) - [Home](../../README.md) - [Glossary](../GLOSSARY.md)
