# Architecture Guide

> **Status (2026-12-30): partly current.** How the private system was laid out in mid-2026. Results were updated on this
> date; process counts and routes were not recounted. The current short version is [architecture.md](../architecture.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

This document describes the system's structural layout: how data flows in,
how it is transformed into calibrated predictions, and what runs in production.
The public tree holds only part of it: `kernel/`, the gate code and the evidence files. The last table says where each piece lives.

**Results in one paragraph.** This is a calibrated prediction platform, not a
betting product. Pregame, the model TRAILS the devigged close on MLB moneyline and soccer O/U 2.5 (soccer provisional, [known limitations](../KNOWN_LIMITATIONS.md)),
and 372 NBA games are too few to tell (recomputed 2026-09-24). In-game conditioning improves a
static pregame prior and is behind the live MLB price. No dollar edge, ROI, or
profit is claimed anywhere in this document. See
`docs/JOB_EVIDENCE_PACKET.md` for the full truth source.

---

## The Core Thesis

The NBA engine came first. Building it showed that much of the work was not about
basketball:

- Walk-forward validation with assertion-level leak guards
- Multi-corpus calibration acceptance gates
- Monte Carlo simulation parameterized by sport-specific transition matrices
- Self-improving signal discovery loop

That part belongs in the shared layer.
The sport-specific pieces (data connectors, event taxonomy, stat definitions)
are thin adapters.

**Where that stands:** four sports follow one adapter contract, checked by a parity matrix that fails on any broken cell.
Much of the shared code still lives in `src/` and `scripts/platformkit/`; see section 2.

---

## System Diagram

```
RAW INPUTS
  Broadcast video (NBA)          ESPN / OddsAPI / BBRef box scores
  Sports-reference / Stathead     Closing-line snapshots
        |                                   |
        v                                   v
+------------------+           +--------------------------+
|  CV PIPELINE     |           |  DATA INGEST LAYER       |
|  (NBA only)      |           |  domains/<sport>/        |
|  YOLOv8n detect  |           |  ingest_manifest.py      |
|  SIFT homography |           |  (leak_class: PRE/IN/    |
|  Kalman+Hungarian|           |  POST/REF per source)    |
|  OSNet re-ID     |           +-----------+--------------+
|  EasyOCR scores  |                       |
+--------+---------+                       |
         |                                 |
         v                                 v
+--------+---------------------------------+
|           KERNEL/  (sport-blind)         |
|  [reserved] = a name with no code yet    |
|  kernel/validation/   scoring metrics    |
|                        (Brier, ECE,      |
|                        calibration)      |
|                                          |
|  kernel/sim_framework/ [reserved]        |
|                        MC path runner    |
|                                          |
|  kernel/decision/      [reserved]        |
|                        devig, shadow log |
|                        calibration gate  |
|                                          |
|  kernel/loop/          [reserved]        |
|                        proposer + gate   |
|                                          |
|  kernel/brain/         [reserved]        |
+------------------+-----------------------+
                   |
                   | consumes via SportContext
    +--------------+-----------+-----------+-----------+
    v              v           v           v           v
+--------+  +----------+  +-------+  +--------+  +-----+
|bball   |  |mlb/      |  |soccer/|  |tennis/ |  |nfl/ |
|_nba/   |  |predictor |  |pred.  |  |pred.   |  |(stub)|
|pred.py |  +----------+  +-------+  +--------+  +-----+
+---+----+
    |
    |  cohesive_read.predict()  ->  one calibrated p(win) per game
    |  live_read.predict_live() ->  in-game repricer on realized state
    |
    v
+---------------------------------------------+
|  predict_service/  (the canonical store)    |
|  scheduler.py  ->  SnapshotEnvelope/sport   |
|  store.py      ->  atomic latest.json write |
|  contracts.py  ->  schema v1.2.0 (frozen)   |
+-------+--------------------+----------------+
        |                    |
        v                    v
+---------------+    +------------------+
|  Auto-API     |    |  Boards API      |
|  :8099        |    |  :8098           |
|  predict_serv |    |  platformkit/    |
|  ice.app      |    |  frontend/serve  |
+-------+-------+    +---------+--------+
        |                      |
        v                      v
+-----------------------------------------+
|  Next.js / React dashboard  :3000       |
|  webapp/   (live predictions, CLV,      |
|  paper trail, ops health)              |
+-----------------------------------------+
```

---

## Layer-by-Layer Walkthrough

### 1. Data Ingest

Every data source is tagged with a `leak_class` in the domain's
`ingest_manifest.py` before it reaches any feature builder:

| Class | Meaning | Example |
|---|---|---|
| `LEAK_PRE_GAME` | Known before tip; safe as pregame feature | Rest days, Elo rating |
| `LEAK_IN_GAME` | Accrues during play | Current score, quarter |
| `LEAK_POST_GAME` | Only known after final whistle | Box-score totals (as targets) |
| `LEAK_REFERENCE` | Static reference | Court dimensions, surfaces |

As-of features built from post-game box scores are `LEAK_PRE_GAME` by
construction because `scripts/platformkit/asof_common` snapshots **before**
updating the current game. This is the primary leak-prevention contract.

### 2. The Sport-Blind Kernel

`kernel/` is the planned home of the shared machinery; in the public tree several of its
packages are still empty placeholders. An AST-level import guard
(`scripts/platformkit/check_import_contract.py`) enforces two rules at
static-analysis time:

1. **Kernel purity:** `kernel/` may not import `src.*`, `domains.*`,
   `api.*`, or `scripts.*`.
2. **Cross-adapter ban:** `domains/<a>/` may not import `domains/<b>/`.

These rules mean the kernel can be unit-tested without any sport adapter
loaded, and adding sport B cannot silently depend on sport A's data.

Key kernel modules (`sim_framework`, `decision`, `loop` and `calibration` are reserved package names
with no code in the public tree; that logic still lives in the sport adapters, `src/` and `scripts/platformkit/`):

- `kernel/validation/proof_metrics.py` -- Brier, ECE, reliability slope, isotonic
  calibration and two-sided devig, with no sport named; this one has code
- `kernel/sim_framework/` -- planned: Monte Carlo path runner; sports provide
  transition matrices; the kernel runs the simulation paths and returns
  a `JointDistribution`
- `kernel/decision/` -- planned: Shin (1992) de-vig (stable bisection solver),
  shadow logging, calibration tracker
- `kernel/loop/` -- planned: signal discovery: LLM-free proposer -> cheap screen
  -> walk-forward gate -> ship/reject verdict
- `kernel/testing/conformance.py` -- `check_sport_context()` validates a
  domain's `SportContext` mechanically; returns human-readable violations

### 3. Domain Adapters

Each adapter lives at `domains/<sport>/` and exposes exactly two surfaces:

- `cohesive_read.predict(home, away, ...)` -- pregame surface; returns a
  calibrated probability envelope
- `live_read.predict_live(...)` -- in-game repricer; fuses the pregame
  prior with realized score state

The five adapters (four sports; soccer has a club one and an international one):

| Domain | Path | Model |
|---|---|---|
| NBA | `domains/basketball_nba/predictor.py` | NNLS stack + possession MC sim |
| MLB | `domains/mlb/predictor.py` | pitcher-blind Elo |
| Soccer | `domains/soccer/predictor.py` | Poisson totals |
| Soccer (Intl) | `domains/soccer_intl/predictor.py` | Dixon-Coles bivariate-Poisson (1X2 + O/U-2.5), neutral-site aware |
| Tennis | `domains/tennis/predictor.py` | Elo + Platt calibration |

`domains/nfl/` is a stub (`feature_spec.py` + `ingest_manifest.py` only, no
`predictor.py` -- scaffolded but not validated). The parity matrix marks it
accordingly.

**One win-prob anchors the whole surface.** Each domain's rating model
emits a raw probability. A per-sport leak-free recalibrator (Platt /
temperature / isotonic) maps it to a single calibrated `p(win)`. The
Monte Carlo engine is then bisected so its match-win marginal equals
that anchor. Totals, spreads, and props fall out of the same MC paths
and therefore cannot disagree with the moneyline. So there is one
place to look first when a probability is wrong.

### 4. The Possession Monte Carlo Sim (NBA)

`src/sim/basketball_sim.py` is a data-driven player-level Monte Carlo:

- On-court lineups are sampled from real stint minutes
  (`data/cache/team_system/player_rates.parquet`)
- Each possession is consumed by exactly one of the five on-court players
  (the "shared scoring pie")
- Teammate scoring correlations **emerge** from the mechanics rather than
  being hand-tuned. An early build printed a teammate correlation of about -0.10,
  against +0.65 for a simpler earlier version; no output file for either is published
- Defense is parameterized by per-player interior/perimeter ratings;
  make-probability is suppressed against strong defenses via calibrated
  slope constants
- `simulate_game(home, away, n_sims=1000, seed=0)` returns a
  `GameSimResult`; `src/sim/sgp_from_sim.py` prices same-game parlays
  off the joint samples from the same simulation paths

The plan is for `kernel/sim_framework/` to hold the sport-blind path runner
and `JointDistribution` type. In the public tree it is a reserved name with no
code, and the basketball sim runs on its own.

## Layers 5 to 8: serving

The prediction store, the APIs, the 45 supervised processes and the parity matrix are on their own page:
[01b Serving and the supervised stack](01b_SERVING_AND_STACK.md).

---

## Key numbers

The following numbers are from
`docs/JOB_EVIDENCE_PACKET.md` and the two saved records linked below. These are calibration/sharpness metrics
(lower Brier = sharper forecast). They are not edge or profit claims.

**Pregame -- beat-the-close (leak-free OOS, held-out 2nd half):**

| Sport / market | Model | Devigged close | Verdict |
|---|---|---|---|
| NBA moneyline (Brier) | 0.1735 | 0.1672 | cannot tell: MATCHES_CLOSE (underpowered, n=372) |
| MLB moneyline (Brier) | 0.2429 | 0.2390 | TRAILS_CLOSE (95% CI [+0.0028, +0.0051]; recompute 2026-09-24) |
| Soccer O/U-2.5 (Brier) | 0.2465 | 0.2390 | TRAILS_CLOSE (95% CI [+0.0059, +0.0092]; recompute 2026-09-24); provisional, see below |
| Tennis ATP ml (Brier) | 0.2177 | 0.2028 | BEHIND |

The soccer row is provisional: the league goal average could include results from earlier the same day, and one average served six divisions ([known limitations](../KNOWN_LIMITATIONS.md)). A private diagnostic removed the same-day part; the gap stayed near +0.0074 and the model still trails.

**In-game conditioning (Brier, lower is better), from the [stricter re-run](../evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md):**

| Sport | Games | Static prior | Score only | Ratings and score |
|---|---|---|---|---|
| NBA | 1,313 | 0.2188 | 0.1724 | 0.1632 |
| MLB | 23,279 | 0.2490 | 0.1282 | 0.1280 |

**First published values, kept as history.** The NBA and MLB rows did not reproduce; soccer and tennis have not been re-run.

| Sport | Result | Where the direction was checked |
|---|---|---|
| NBA (end Q1/Q2/Q3) | 0.209 -> 0.159 | private games; not on the fixture |
| MLB (inning 3/5/7) | 0.241 -> 0.126 | also on the fixture |
| Soccer 1X2 (half-time) | 0.626 -> 0.502 | also on the fixture |
| Tennis (after set 1) | 0.219 -> 0.151 | also on the fixture |

In short: pregame, the model trails the close or cannot be separated from it. In-game, adding the realized score improves
a static prior, mostly because of the score itself. Against the live MLB price the model is behind: 0.1691 vs 0.1522 on
177 games ([cleaned MLB comparison](../evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).

Retracted numbers (+18.38% pregame ROI, endQ3 Brier 0.119, +54% in-play)
are documented measurement artifacts. They appear only inside explicit
retraction context in `docs/JOB_EVIDENCE_PACKET.md` and
`docs/KNOWN_LIMITATIONS.md`. They are never current.

---

## Where to Look in the Repo

| What you want to see | Where |
|---|---|
| Sport-blind kernel | `kernel/` (public; code in `config`, `testing` and `validation`, the rest are reserved names: [kernel page](../kernel/README.md)) |
| NBA basketball sim | `src/sim/basketball_sim.py` |
| Kernel sim framework | `kernel/sim_framework/` (reserved name, no code) |
| Domain adapters (all 4 sports) | `domains/{basketball_nba,mlb,soccer,tennis}/predictor.py` |
| Adapter conformance contract | `kernel/testing/conformance.py` + `kernel/config/context.py` |
| Feature train==inference seam | `scripts/platformkit/feature_spec_core.py` |
| Leak-class tagging per source | `domains/<sport>/ingest_manifest.py` |
| Parity matrix (fail-closed) | `scripts/platformkit/parity_matrix.py` |
| Import direction guard | `scripts/platformkit/check_import_contract.py` |
| Canonical predict store | `predict_service/{contracts,store,scheduler,app}.py` |
| Auto-API (:8099) | `predict_service/app.py` |
| Boards API (:8098) | `scripts/platformkit/frontend/serve.py` |
| Legacy full FastAPI surface | `api/main.py` (~99 routes, 16 tag groups) |
| Supervisor process manifest | `supervisor/manifest.py` |
| Full boot sequence | `boot.ps1` |
| Calibration / honesty numbers | `docs/JOB_EVIDENCE_PACKET.md` (truth source) |
| Beat-the-close scoreboard | `scripts/platformkit/beat_the_close_scoreboard.py` |
| In-game scoreboard | `scripts/platformkit/ingame_scoreboard.py` |
| Walk-forward backtester | `src/prediction/walk_forward_backtester.py` |
| Shin de-vig implementation | `src/prediction/devig.py` |


---
<!-- nav-footer -->
**Navigate:** [Up: guide index](README.md) - [Home](../../README.md)
