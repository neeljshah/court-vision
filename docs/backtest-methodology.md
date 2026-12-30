# Backtest Methodology

> **Status:** design document of 2026-04-23 with later corrections, checked 2026-12-30. The engine code, scripts and data files it names are in the private repository; what runs on a public clone is in [REPRODUCE.md](../REPRODUCE.md). No closing-line value against a Pinnacle close had been measured as of 2026-10-23.

**On this page:** [Walk-Forward Harness](#walk-forward-harness) - [CLV Labeling](#clv-labeling) - [Shin Devig on Closing Lines](#shin-devig-on-closing-lines) - [What Counts as a Settled Bet](#what-counts-as-a-settled-bet) - [Paper Trading vs Historical Backtest](#paper-trading-vs-historical-backtest) - [Reproducibility Hashing (planned, never built)](#reproducibility-hashing-planned-never-built) - [Leak-free construction -- the four guarantees, enforced in code](#leak-free-construction----the-four-guarantees-enforced-in-code) - [CLV over ROI -- why, and how the gate treats unmeasurable CLV](#clv-over-roi----why-and-how-the-gate-treats-unmeasurable-clv) - [Full-System Backtester (Phase 18.5)](#full-system-backtester-phase-185)

This document describes how CourtVision backtests prop models and CLV. It covers the
walk-forward harness, bet labeling, closing-line sourcing, and the distinction between
historical backtest and live paper trading. "Phase" numbers refer to the build plan of
spring 2026; a phase named here is not proof that the step was built.

---

## Walk-Forward Harness

**File:** src/prediction/prop_backtester.py *(private repository)*

The backtester replays each test-set game using only the features that would have been
known at tip-off. This requires three guarantees:

1. **No future box scores.** The feature store is queried with a `cutoff_timestamp`
   equal to tip-off time. Any box score or stat update from the same game date but
   after tip-off is excluded.

2. **No look-ahead in rolling features.** Rolling windows (e.g., `pts_L10`) are
   computed on a per-game basis sorted by `game_date` ascending. A game at position N
   in a player's game log uses only games 0 through N−1. This is enforced by the
   `add_rolling_features` function in
   src/features/feature_engineering.py *(private repository)*.

3. **Purge window.** Any game from the same team within 48 hours of the test game is
   dropped from the training window. This prevents same-series autocorrelation leakage
   (see [docs/quant-methodology.md](quant-methodology.md)).

The harness runs over each game in the test period sequentially, appending predictions
and updating the running P&L and CLV ledger.

---

## CLV Labeling

**What CLV measures.** Closing-line value (CLV) is the difference between the
probability implied by the bet's take price (devigged at placement time) and the
probability implied by Pinnacle's closing line (devigged at game start). Positive CLV
means the book moved toward the bet after placement — the signal that the bet was on
the sharp side of the market.

$$\text{CLV}_i = p_{\text{devig, close}} - p_{\text{devig, open}}$$

For over/under prop bets, "toward the bet" means the line moved in the direction that
benefits the bettor after the bet was placed.

**Why CLV over ROI.** At -110 prices the return on one bet has a standard deviation of about
0.95 units, so on 312 settled bets realized ROI has a standard error of about 5.4% -- it cannot
tell a return of a few percent from noise. CLV moves far less from bet to bet, so it settles
sooner. It rests on one assumption: that the sharp close is a fair estimate of the true
probability. An earlier version said CLV converges "5x faster"; no saved measurement backs that figure.

**Source:** Closing lines are fetched from Pinnacle by `src/data/line_monitor.py`
and recorded with a `recorded_at` timestamp. By design only lines recorded within 5 minutes of
tip-off count for CLV. As of 2026-10-23 no such reading existed ([KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)).

---

## Shin Devig on Closing Lines

Both the opening price (at bet placement) and the closing price are Shin-devigged
before CLV is computed. This prevents the CLV estimate from absorbing artifacts when
the vig level changes between open and close.

On illiquid alt-line markets, books sometimes widen the vig closer to game time as
uncertainty increases. Symmetric devig would register this as positive CLV even with
no true edge. Shin devig is less susceptible because it fits the insider-fraction
parameter *z* per market, which partially absorbs the vig-level change.

Implementation: src/prediction/betting_edge.py *(private repository)*.
See [docs/quant-methodology.md](quant-methodology.md) for the mathematical derivation.

---

## What Counts as a Settled Bet

A bet in the ledger is marked `settled=true` when all three conditions hold:

1. **Game completed.** The final box score is available and recorded in the database.

2. **Closing line recorded.** Pinnacle's closing line for this market was fetched
   before tip-off and stored with a valid timestamp. A bet without a recorded closing
   line is excluded from CLV calculations (counted in ROI only, marked `clv=null`).

3. **Player participated.** The player was not a late-reported DNP. A player who is
   listed as Active but does not play due to a late scratch is treated as a DNP if
   he logged 0 minutes. Such bets are voided and removed from both CLV and ROI tallies.

Bets that are settled but flagged `data_quality: degraded` (because a fallback data
source was active, Phase 38) are included in the tally but reported separately.

---

## Paper Trading vs Historical Backtest

| Dimension | Historical backtest | Paper trading (Phase 19) |
|-----------|--------------------|-----------------------------|
| Feature source | Reconstructed from `game_date` cutoff | Live daily stack output |
| Closing line | Post-hoc fetch from historical odds store | Fetched during live daily run |
| Lineup data | Scraped retroactively | Real-time from official injury reports |
| Edge cases | Not modeled (API timeouts, stale lines) | Captured in live run logs |
| Kelly sizing | Computed from historical bankroll | Computed from live bankroll tracker |
| Primary purpose | Validate strategy; tune thresholds | Validate live execution; catch bugs |

The paper-trading gate (Phase 19) requires ≥50 settled paper bets before flipping
`LIVE_BETTING=1`. That count is necessary, not sufficient: the six pre-registered gates in
[GO_LIVE_GATES.md](GO_LIVE_GATES.md) (2026-09-17) must also pass. Paper trading is the step
that validates the full system under realistic operating conditions — including API latency, partial lineup data, and the timing
decisions that the backtest cannot replicate.

---

## Reproducibility Hashing (planned, never built)

**Correction, 2026-12-30:** this section describes a release (v0.14.0-80g) that does not exist. Neither the
folder `data/release/` nor `scripts/reproduce.py` is in the private repository, so there is nothing to
reproduce here. What can be recomputed today is in [REPRODUCE.md](../REPRODUCE.md). The plan was:
- `data/release/v0.14/game_list.json` — ordered list of 80 game IDs used in the holdout
- `data/release/v0.14/seeds.json` — random seeds for Monte Carlo and model training
- `data/release/v0.14/pod_config.json` — RunPod instance spec used for the CV run
- `data/release/v0.14/output_hashes.txt` — SHA256 of every tracking JSON and model file

A reviewer with the source video files would then have run:

```bash
python scripts/reproduce.py --seed 42 --games data/release/v0.14/game_list.json
sha256sum -c data/release/v0.14/output_hashes.txt
```

and compared the hashes. Neither command works today.

---

## Leak-free construction -- the four guarantees, enforced in code

The harness does not *assume* leak-freeness; it ASSERTS it. The reference walk-forward
(`scripts/platformkit/eval_gate/walkforward.py`) enforces four guarantees below; the gate's
per-fold builder (`src/loop/gate.py`) enforces the expanding-window and imputation discipline
through its own mechanism (see below), and a failing assertion is a hard FAIL, not a warning.

| Guarantee | Failure it prevents | Enforced by |
|---|---|---|
| **Expanding window** | training on states later than the test state | sort by `state_ts`; train only on strictly-earlier states (tie-safe `>=` skip) |
| **Purge (48h)** | same-team back-to-back autocorrelation crossing the boundary | drop same-team games within `PURGE_HOURS=48` of the test game |
| **Embargo (3d)** | rolling-window spillover from the same matchup near the split | drop the same matchup within `EMBARGO_DAYS=3` |
| **Vintage assertion** | a feature secretly available only after the prediction time | `assert_vintage` in `walkforward.py`: every feature availability `< state_ts`, else `AssertionError("LEAK: ...")` |

The gate does not carry an `assert_vintage` check of its own. In the gate the discipline appears
as expanding `_fold_bounds`, per-column TRAIN-median imputation (`_impute`, no leakage), and
feature selection that must happen INSIDE the window (`select_inside`); a caller that selects on
full history (`select_inside=False`) is surfaced so the gate FAILS the run. Point forecasts are
graded RMSE + signed bias, never MAE (MAE rewards shrink-to-median). See
[docs/quant-methodology.md](quant-methodology.md) for the full validation-toolkit table and the
SHIP/REJECT/DEFER verdict policy.

---

## CLV over ROI -- why, and how the gate treats unmeasurable CLV

ROI on 250 to 600 settled bets at -110 has a standard error of about 4 to 6%; it cannot tell a
small real effect from noise. CLV against the Shin-devigged sharp close varies far less per bet. Two
binding rules follow:

1. **CLV is measured FORWARD, never claimed retrospectively.** A retrospective open-time
   model has ~0 correlation with the realized open->close move (corr +0.0038, CI95
   [-0.046, +0.055] = zero); the move is the market's own sharpening, not ours to harvest
   (see [docs/MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md) section 3).
2. **Unmeasurable CLV is NON-BLOCKING, never a false fail.** When no captured closing line
   exists yet (still the case as of 2026-10-23) `clv_check` returns `(None, True)` so the
   ledger records CLV as pending rather than failing the gate on absent data
   (`src/loop/gate.py::clv_check`).

The full-season walk-forward of June 2026 showed CLV ~ 0 (corr-with-outcome 0.001; a private run with no public row-level file); its season Brier pair was
withdrawn 2026-09-14 (no artifact). The separate MOV-Elo held-out test gives Brier 0.1735 vs 0.1666
for the Shin-devigged close (n=372, CI includes 0, underpowered). "Well-calibrated
but does not beat the close" is the correct, honest output of the framework -- not a defect.
No $ ROI is fabricated; the retracted +18.38% / +8.94pp figures appear ONLY in their
retraction context in [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) and
[docs/KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

---

## Full-System Backtester (Phase 18.5)

The historical backtest in `src/prediction/prop_backtester.py` operates at the model
level — it tests how close the model predictions are, not whether the full
daily stack (lineup refresh → bet_selector → portfolio optimizer → simulated fill)
behaves correctly end-to-end.

Phase 18.5 added a replay script (`scripts/backtest_system.py`, private repository). Its design
covers the complete daily flow. I publish no result from it. The design includes:

- Simulated slippage and fill-price friction (modeled from historical spread data)
- Book repricing after large bets (adverse market impact)
- Limit simulation (book restricts positions after N consecutive winning bets)
- P&L output metrics: total ROI, CLV beat rate, max drawdown, Sharpe, bet count,
  per-book and per-stat breakdown

The intended use is a regression test after each model change. Any profit figure such a replay
prints is simulated and is not a result of this project.

---

**Sibling docs:** [quant-methodology](quant-methodology.md) (validation toolkit + gate logic) -
[PROOFS](PROOFS.md) (every claim -> runnable proof) -
[MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md) (the efficiency result) -
[CALIBRATION_RECORD](CALIBRATION_RECORD.md) - [CEILING](CEILING.md) -
[KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) - [full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
