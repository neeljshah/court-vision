# 00 - Overview: What This System Is

> **Status (2026-12-30): current as an introduction.** What the system is, in one page. It describes the private build of
> mid-2026; results were updated on this date. For how the code is laid out today see [architecture.md](../architecture.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

> Calibrated sports prediction across four sports, NBA, MLB, soccer and tennis (ATP/WTA), with a supervised
> serving stack and a **paper-only** decision layer (units, never dollars; no real order has been placed).
>
> Every number in this guide should trace back to
> [docs/JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md) and follow
> .claude/rules/no-edge-claims.md *(private repository)*.

---

## The one-sentence version

It turns sports data into **probabilities meant to be well calibrated** (events given 60% should happen about 60% of
the time) and compares them with the sharp closing line. On the team markets measured, the forecasts **trail that line
or cannot be separated from it**. The product is forecast quality and decision support, not picks.

## The honest north star (read this before any number)

The goal is the **best calibrated predictions per sport**, claimed honestly. Three rules
hold everywhere in this guide:

1. **Calibration, not edge.** I measure Brier / RMSE / BSS against the devigged market close. The model trails it on
   MLB moneyline (+0.0039 Brier) and soccer O/U 2.5 (+0.0076; provisional, see the [known limitations](../KNOWN_LIMITATIONS.md)).
   On NBA moneyline 372 games are too few to tell (recomputed 2026-09-24).
2. **No pregame signal shipped.** 0 of 60 candidate classes survived a search across 4 sports and 6
   corpora. Some looked positive on the full sample and *changed sign* out of sample. That fits an efficient market; it
   does not prove one. See
   [docs/MARKET_EFFICIENCY_PROOF.md](../MARKET_EFFICIENCY_PROOF.md).
3. **In-game conditioning improves a static forecast.** Adding the score so far lowers Brier in the [stricter re-run](../evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA
   0.2188 -> 0.1632, MLB 0.2490 -> 0.1280. Most of that is the score itself. The first published values
   (NBA Brier 0.209 -> 0.159, MLB 0.241 -> 0.126) did not reproduce. Against the live MLB price the model is behind:
   0.1691 vs 0.1522 on 177 games ([cleaned MLB comparison](../evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).

Everything is **paper / units only**. No real money has been placed; the execution layer
ships with a drawdown-triggered kill-switch and a default-DENY real-money gate.

---

## The funnel: DATA -> SIGNALS -> MODELS -> ENGINES -> PREDICTIONS -> INTELLIGENCE

Every proposed change goes through a gate that refuses by default.

```
   DATA            SIGNALS           MODELS            ENGINES           PREDICTIONS        INTELLIGENCE
 broadcast CV  ->  signal       ->  prop XGB (7)  ->  possession   ->  calibrated      ->  concept graph
 NBA/odds APIs     factory          win-prob          Monte Carlo      markets +           (playstyles,
 multi-book        (60 tested)      MOV-Elo           sim ->           Shin/Platt          schemes,
 scrapers          + 151-file       (per sport)       coherent         calibrated          dossiers)
 4-sport corpora   intel layer                        markets          probabilities
        \__________________________ agentic discover / validate / SHIP-or-REJECT loop __________________________/
```

- **DATA** -- a from-scratch computer-vision pipeline (the earlier basketball pipeline, paused since
  2026-09-17) turned NBA broadcast video into player court coordinates and behavioral features (`src/pipeline/unified_pipeline.py`,
  `src/tracking/advanced_tracker.py`), plus keyless odds/box-score feeds and reverse-
  engineered multi-book scrapers, across four sports' historical corpora.
- **SIGNALS** -- a signal factory and a 151-file intelligence layer produce hundreds of
  candidate features per player/team. Features from video reach the model input table, but no forecast
  lift from them has been measured.
- **MODELS** -- seven per-stat prop models (XGBoost), a stacked win-probability model, and a
  margin-of-victory Elo, scored with walk-forward or chronological holdouts.
- **ENGINES** -- a player-level **possession Monte Carlo** simulator
  (`src/sim/basketball_sim.py`) where teammates compete for a shared scoring pie, so a
  *negative* teammate correlation comes from the mechanics instead of a hand-tuned
  matrix. One simulation prices many markets off one anchor, so they agree with each other.
- **PREDICTIONS** -- raw outputs pass through **Shin (1992)** de-vig
  (`src/prediction/devig.py`) and **Platt / isotonic** calibration. Measured results are in
  [CALIBRATION_RECORD.md](../CALIBRATION_RECORD.md).
- **INTELLIGENCE** -- a person-free Obsidian concept graph of playstyles, schemes, and
  ~1,249 per-player dossiers, fully reachable from one index. Scouting context, explicitly
  *not* a betting edge.

## Architecture: a sport-blind kernel + per-sport adapters

The shared machinery is meant to live in a sport-agnostic `kernel/` (calibration, validation, sim
framework, decision, loop, brain, fusion, model_ops). Each sport is a thin adapter under
`domains/<sport>/` (`basketball_nba`, `mlb`, `soccer`, `tennis`, ...). Adding a sport means
writing an adapter, not re-deriving the math (in the public tree several of these kernel packages,
including `sim_framework`, `decision`, `loop` and `calibration`, are reserved names with no code yet). See [docs/PLATFORM.md](../PLATFORM.md).

## The live stack and the recalibration loop

- **Supervised serving.** A fleet of long-running daemons (in-play projection, auto-
  place/settle on paper, CLV tracking, bankroll monitor, middle-finder, multi-book scraper,
  lineup ingest) sits behind a watchdog/registry supervisor
  (`scripts/daemon_watchdog.py`, `scripts/daemon_registry.json`) that restarts crashed
  services. The recorded October nights show outages all the same ([paper desk record](../PAPER_DESK_RECORD.md)). A FastAPI layer of ~99 endpoints across 12 routers (`api/main.py`) serves the
  live page; it reads the canonical store and never recomputes.
- **Recalibration loop.** An autonomous two-arm daemon (`scripts/loop/run_loop.py`,
  `src/loop/`) mines residuals into hypotheses and validates each behind a fail-closed gate
  (`src/loop/gate.py`): expanding walk-forward (all folds must improve) + null-shuffle
  permutation (z >= 3) + ablation-vs-full-model + Benjamini-Hochberg FDR. **Most candidates
  are rejected.** The gate exists to refute, not confirm.

---

## A map of the rest of this guide

| Page | Topic |
|---|---|
| [01 Architecture](01_ARCHITECTURE.md) | the layers, from data to screen |
| [02 What the AI does](02_WHAT_THE_AI_DOES.md) | one game from raw data to a probability |
| [03 Predictions](03_PREDICTIONS.md) | the pages, APIs and command line that show numbers |
| [04 Paper trading](04_PAPER_TRADING.md) | the two paper records, and how picks are graded |
| [05 Execution and lines](05_EXECUTION_AND_LINES.md) | comparing prices across books, sizing, risk limits |
| [06 How it gets better](06_HOW_IT_GETS_BETTER.md) | the recalibration loop and its gates |
| [07 Run and monitor](07_RUN_AND_MONITOR.md) | the operator runbook (private repository) |
| [08 Live stack](08_LIVE_STACK_INDEPENDENCE.md) | the supervised processes |
| [09 Data and signals](09_DATA_AND_SIGNALS.md) | what goes in, and how signals are judged |
| [10 Honest limits](10_HONEST_LIMITS.md) | what may and may not be claimed |

For the authoritative claim-by-claim ledger, always defer to
[docs/JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md).

---

## Where to look in the repo

- `docs/JOB_EVIDENCE_PACKET.md` -- truth source for every claim + the do-not-claim list.
- `docs/MARKET_EFFICIENCY_PROOF.md` -- the pregame results and the REJECT table.
- `.claude/rules/no-edge-claims.md` -- the calibration-not-edge honesty rule.
- `src/pipeline/unified_pipeline.py`, `src/tracking/advanced_tracker.py` -- CV/tracking pipeline.
- `src/prediction/player_props.py`, `src/prediction/win_probability.py` -- prop + win-prob models.
- `src/sim/basketball_sim.py`, `src/sim/fast_sim.py` -- possession Monte Carlo engine.
- `src/prediction/devig.py` -- Shin (1992) and three other de-vig methods.
- `kernel/` + `domains/<sport>/` -- sport-blind machinery + per-sport adapters.
- `scripts/loop/run_loop.py`, `src/loop/gate.py`, `src/loop/discovery.py` -- self-improve loop + ship gate.
- `scripts/daemon_watchdog.py`, `scripts/daemon_registry.json`, `api/main.py` -- the supervised stack and the API.
- `scripts/platformkit/ingame_scoreboard.py`, `scripts/platformkit/proof_nba/ingame_accuracy.py` -- the first in-game measurements.
