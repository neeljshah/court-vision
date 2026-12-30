# CourtVision: where this is going

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](REPRODUCE.md).

> This page holds the aims. What is measured is in the [evidence packet](docs/JOB_EVIDENCE_PACKET.md), the order of work is in the [roadmap](docs/ROADMAP.md), and the technical design is in [ARCHITECTURE.md](ARCHITECTURE.md).

---

## What this is, and what it isn't

CourtVision forecasts NBA, MLB, soccer and tennis games as probabilities and scores them against the market's own prices. A second program turns TV footage into player positions. I built both alone, directing AI coding agents.

**Where the forecasts stand.** No model here scored better than the closing price. The NBA moneyline gap is not resolved (372 games, underpowered). MLB moneyline and soccer over/under 2.5 trail the close ([recompute](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md)).

**What survived my own audit:**

- Player-stat error on a chronological holdout of 20,354 rows, re-measured 2026-07-20: PTS ~4.83 / REB ~1.92 / AST ~1.39 / FG3M ~0.89. A separate walk-forward out-of-fold measurement reads 4.58/1.90/1.34/0.88.
- Winner model on three-fold walk-forward: 70.9% correct, Brier 0.193. Neither figure is compared with a published benchmark.
- An earlier claim of a durable ~+4-5% signal on assists is RETRACTED (2026-07-21): it depended on the period and broke in the playoffs.

**What it is not:** a betting operation, a return record, or a system with an edge on closing prices. No real money has been placed, by design. The published window of the forward paper series is 2026-10-06 to 2026-10-22; as of 2026-10-23 it had no verdict and no closing-line-value reading ([packet section 5](docs/JOB_EVIDENCE_PACKET.md)).

---

## Aim 1: positions from ordinary TV footage

The data that describes play, such as who stood where when a shot was taken, usually comes from dedicated cameras in the arena. A broadcast shows part of the same movement. The aim is to turn that footage into positions good enough to use.

**Football, a working sample.** Seven full broadcasts went through; one failed the camera check and is left out. On the other six the map is on for 99.2 of their 587 minutes (17%), with at least one person placed; five have ball marks, shirt numbers and names. How far a dot is from the player's true spot is not measured ([write-up](docs/FOOTBALL_TRACKING.md)).

**Basketball, in development.** The earlier pipeline is paused since 2026-09-17: identities drifted, and the frozen audit accepted no game for coordinates. I estimated its cost at about $0.48 per game on a consumer GPU (about 6 hours at an assumed $0.08 an hour; not re-measured). The new one is built only on my own models and has no full-game result.

**What would show the aim is met:** an error in metres against points a person marked, on a match I never used, with the map on for most of the wide shots.

**A second aim, not shown:** that such positions help a forecast. I have found no measured forecast lift from them. An earlier version gave this as SHAP importance ≈ 0; the recorded lift file is private and holds no CV data. The test is the same walk-forward gate every other signal has to pass.

(An earlier version put commercial tracking at six to seven figures a season and drew a saving from it. I have no source for the price; both statements are withdrawn.)

---

## Aim 2: forecasts that can be questioned

A number alone does not say why. The private tree holds a layer meant to explain a forecast: 1,249 player dossiers (up to 28 statistical categories), 30 team scheme cards, a 690-node knowledge graph, and a 291,625-pair player-against-player matchup matrix built from 2,214 raw tracking files across three seasons. These are counts of what was built, not evidence that it improves a forecast.

The aim is that every answer comes from a stored fact with its source, and that a question without one is refused.

**What would show the aim is met:** sampled answers whose figures all recompute from the file they cite, and a forecast error that falls when the layer is added. The second has not been shown.

---

## Aim 3: a research loop that rejects more than it ships

The loop (`src/loop/`, private) has two arms. One turns model errors into candidate signals and tests each: an expanding walk-forward in which every fold must improve, a shuffled control (z ≥ 3), the added value over the full model, and a false-discovery correction across the family. The other writes derived findings back into the player dossiers and marks what is unknown.

None of the 60 candidate signal classes shipped. My audits withdrew the inflated headline figures, assists among them. I kept only the verdicts of those 60, not each signal's statistics, so they cannot yet be tested as one family; that is on the [roadmap](docs/ROADMAP.md).

**What would show the aim is met:** a signal that passes the family test and then holds on games played after it was written down. A loop that never finds one is an acceptable answer.

---

## Aim 4: one core, many sports

The aim is a core that knows nothing about any sport, with a thin adapter for each one:

```
kernel/      shared code: test gate, calibration, removing the margin, simulation, records
domains/     one adapter per sport: basketball_nba/, mlb/, soccer/, tennis/
```

**Today:** the four adapters run on one contract in the private tree. Each supplies a runtime context with nine required fields, a feature specification and an ingest manifest. The kernel holds configuration, testing and proof metrics; its other planned packages are stubs, and most shared code still runs outside it ([platform page](docs/PLATFORM.md)). (A June 2026 estimate that about 38% of the 430-module codebase was independent of the sport is withdrawn: no module classification backs it.)

**What would show the aim is met:** a fifth sport added without changing the kernel, with the same leak checks and the same comparison with the close as the first four.

---

## What has to happen next

These are open, and none is guaranteed.

1. **A forward record large enough to read.** Each cell needs at least 30 games; none had them in the published window.
2. **Tracking checked by a person, in metres.** Every tracking check so far was made by AI readers or by code.
3. **The shared code moved into the kernel,** so that a new sport cannot skip the test gate.
4. **An outside user.** Someone who needs positions from footage and tries mine on their own question. There is none so far. (An earlier version quoted six-figure contracts for such data, without a source; withdrawn.)

---

## How I work

- I build the check that could disprove a claim along with the claim.
- I write down negative results.
- Nothing ships until the gate passes it.

The best example is my own +18.38% return figure, which I retracted. The grader followed the market's own lean and never read the model. I traced it to the lines of code and published the cause ([packet section 4](docs/JOB_EVIDENCE_PACKET.md)). What is still wrong or missing is in the [known limitations](docs/KNOWN_LIMITATIONS.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](docs/INDEX.md) - [Home](README.md) - [Glossary](docs/GLOSSARY.md)
