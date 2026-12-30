# CourtVision — Prediction Ceiling

> **Status:** planning note of 2026-06-11, checked and reworded 2026-12-30. The measured figures are current; the "what could raise it" parts are untested ideas, not forecasts. "Ceiling" means the best I have reached with the inputs I have, not a proven limit.
> Sources: [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) · [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

**On this page:** [The headline](#the-headline) - [Why more point features stopped helping](#why-the-model-is-at-the-feature-ceiling) - [Current model state](#current-model-state-2026-06-11) - [The research loop](#what-changes-with-the-agentic-research-system) - [Model by model](#model-by-model-ceiling-with-unlocks) - [What this is not](#what-this-is-not) - [What the tests support](#the-realistic-ceiling-argument-stated-formally) - [Open steps](#the-path-from-here-to-ceiling)

---

## The Headline

**None of my tested forecasts beat the pregame closing price**, and adding more features of the kind I
already had stopped helping. The close is better on MLB moneyline (gap +0.0039 Brier over 13,992 games)
and on soccer over/under 2.5 (+0.0076 over 7,558 matches); on NBA moneyline 372 games are too few to tell
([recompute](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)). Fresher data, richer inputs and joint pricing
are the directions I would test next. Whether any of them helps is unknown.

The soccer row is provisional: a forecast in that run could use results of matches played earlier the same day. A private diagnostic that removes this still trails the close, and the corrected run is not published yet ([known limitations](KNOWN_LIMITATIONS.md)).

| Stage | What it needs | Market comparison | What it would add |
|------|-----------------|--------------|-------------------|
| **Now** (MEASURED) | Leak-free prop MAE · 151-file intel · agentic loop | No forecast beats the close; the assists claim was withdrawn 2026-07-21 (it reversed in the playoffs) | Pipeline runs end to end; no forecast gain from basketball tracking was shown |
| +Pinnacle closing prices (planned for Oct 2026; no reading as of 2026-10-23) | An archive of prices recorded before and at the close | First closing-line-value reading, in either direction | — |
| +80 tracked games (the target of June 2026) | Clean games and a retrain; the retrain never ran | Unknown | Per-player movement features, if positions hold up |
| +Possession sim + real SGP capture | Joint pricing on live markets | Simulated parlay prices could be compared with quoted ones | Full score distributions |
| +More candidate signals | New inputs, not more transforms of old ones | Unknown; 0 of 60 classes tested so far was used | More recorded verdicts |

**Important caveats — read before quoting any number:**

- The earlier basketball tracking pipeline has been paused since 2026-09-17, so the 80-game stage above is
  not in progress. A new pipeline is in development ([checks so far](BASKETBALL_TRACKING.md)) and feeds no
  forecast.
- The strongest player-prop candidate (assists) reversed in the playoffs and was **withdrawn on
  2026-07-21**. No return or dollar edge is claimed anywhere.
- The **+18.38% / +8.94pp CLV** figures are retracted as market-follow grading artifacts.
  See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) and [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).
- The later stages are **untested directions, not forecasts.** Closing-line value has not been
  measured (no reading as of 2026-10-23); zero real money placed by design.

---

## Why the model is at the feature ceiling

Six experiments pointed the same way: more features of the same kind did not beat the price. They
are results on particular samples, and three of them made no price comparison (the model
comparison, the Finals replay and the tracking audit). They do not prove a hard limit.

| Experiment | Result |
|---|---|
| 6 model architectures (LGB/XGB/MLP/Ridge/NN/Blend) | All converge to the same OOS MAE range |
| 4 signal levers (CV defender, lineup, scheme, vacated load) | All reject at the honest gate; individual lifts are single-fold artifacts |
| Full-season WF backtest, truncation-invariance tested | Season Brier pair withdrawn 2026-09-14 (no artifact); CLV ≈ 0; corr-with-outcome = 0.001 (private June 2026 run) |
| PBP Finals replay (G1–G3) | Win-prob Brier 0.34–0.40 in-series (worse than coin flip); three games, no price comparison |
| CV feature audit | No reading. Earlier text said "SHAP = 0.0" for every feature; the lift file it cites has `has_cv_data: false`, so nothing was measured |
| Agentic loop (101,770-row gate) | Point-feature candidates correctly REJECT; loop idle on point-feature frontier |

**Directions these experiments did not test:**

1. **FRESHNESS** — a faster news feed. This is a hypothesis: in the NBA and MLB markets tested, entering
   earlier showed no advantage over the price available at the time ([packet](JOB_EVIDENCE_PACKET.md), section 2G).
2. **JOINT / SGP correlation pricing** — whether same-game parlay correlation is priced well by the
   market is unmeasured here; it requires real SGP price capture to grade.
3. **IN-GAME re-pricing** — knowing the score sharpens my own pregame forecast, but the live market is
   closer still: on 177 cleaned MLB games the model trailed the live price by 0.0170 Brier
   (95% interval 0.0083 to 0.0254, [test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).
4. **RICHER INPUTS** — shot zones, the five players on court, defender and assist links.

---

## Current Model State (2026-06-11)

### Player Prop Models -- Leak-Free Production-Holdout MAE

20,354-row chronological holdout (last 20% by date), production inference path.
Source: `scripts/verify_production_mae.py`, re-measured 2026-07-20.

| Stat | MAE | Notes |
|------|-----|-------|
| PTS  | **4.83** | Effect of tracking features unknown |
| REB  | **1.92** | |
| AST  | **1.39** | The assists prop claim was withdrawn 2026-07-21 |
| FG3M | **0.89** | |
| TOV  | 0.89 | |
| STL  | 0.71 | A rare event: a small error here is not skill |
| BLK  | 0.44 | A rare event: a small error here is not skill |

> These are average errors against what happened. They were not compared with the sportsbook lines or a
> published prop model, so they say nothing about a return on any stat. The separate walk-forward OOF measurement (~51K rows/stat,
> `data/cache/pregame_oof.parquet`) reads PTS 4.58 / BLK 0.515 and carries the ~-0.45
> PTS under-bias; quote it only under that OOF label. Do not quote the stale 4.62/1.36
> figures from earlier runs.

### Win-Probability Model (5-way NNLS stack)

The walk-forward column is optimistic: the blend weights were fitted on the scored games ([model card](evidence/model_cards/nba_winprob_nnls_stack.md)).

| Metric | Walk-forward | Season backtest | In-series (Finals G1–G3) |
|--------|-------------|-----------------|--------------------------|
| Accuracy | **0.709** | — | — |
| Brier | **0.193** | withdrawn 2026-09-14 (no artifact, did not reproduce) | 0.34–0.40 (worse than coin flip) |

The in-series PBP replay is an honest negative about the model: three games, no market comparison.
The comparison with the close that does reproduce is a separate MOV-Elo held-out test: Brier 0.1735
vs 0.1666 for the Shin-devigged close (n=372, CI includes 0, underpowered).

### xFG Model (Shot Quality)

| Metric | Current |
|--------|---------|
| Brier | 0.226 (221K shots) |

---

## What Changes With the Agentic Research System

A supervised research loop proposes candidate signals and tests them. Its schedule is not a measured
throughput: the desk machine was off or asleep for long stretches in October 2026
([packet](JOB_EVIDENCE_PACKET.md), section 5). So far it has rejected every candidate class.

| Research dimension | Current | Target of June 2026 (not measured) |
|-------------------|---------|------------------------------|
| Hypotheses tested per week | not verified (50–100 was the plan) | 500+ (broader frontier coverage) |
| Signal retirement | Systematic (IR threshold) | Faster (continuous monitoring) |
| Signal universe | 60 candidate classes tested, 0 shipped; point-feature ceiling hit | 500+ signals at open frontiers |
| Edge decay detection | IR monitor + held-out flag | Same monitor, more signals |

The LLM-free proposer (`src/loop/discovery.py`) enumerates feature transforms automatically;
the gate (expanding walk-forward, null-shuffle z≥3, false-discovery control) decides. It can always
propose another transform; new inputs are what it lacks.

---

## Model-by-Model Ceiling With Unlocks

### Prop targets from June 2026 (guesses, never tested)

The two right-hand number columns are guesses I wrote down in June 2026. No experiment supports them, the
retrain they waited for never ran, and the pipeline they needed is paused. Future error reductions are
unknown.

Current MAE = the 20,354-row production-holdout table above
(`scripts/verify_production_mae.py`, 2026-07-20).

| Stat | Current MAE (measured) | Guessed change | Guessed MAE | Input it would have needed |
|------|-------------|---------------|-------------|------------------|
| PTS  | 4.83 | -0.15 to -0.25 | 4.58-4.68 | defender distance, minutes model |
| REB  | 1.92 | -0.08 to -0.12 | 1.80-1.84 | CV positioning, box-out detection |
| AST  | 1.39 | -0.06 to -0.10 | 1.29-1.33 | CV spacing, drive kickout rate |
| FG3M | 0.89 | -0.05 to -0.08 | 0.81-0.84 | closeout speed, catch-vs-pull-up |
| BLK  | 0.44 | -0.02 to -0.04 | 0.40-0.42 | rim protection positioning |
| TOV  | 0.89 | -0.04 to -0.07 | 0.82-0.85 | CV pressure at handoff |
| STL  | 0.71 | -0.03 to -0.05 | 0.66-0.68 | passing lane activity |


---

## What This Is NOT

- Not a win-rate claim. No win rate is projected at any stage.
- Not a claim about closing-line value. No reading exists as of 2026-10-23 (the first was planned
  for Oct 2026).
- Not a claim that the research loop has produced a usable signal. It has not.
- Not a claim of any real-money edge. Zero real money placed, by design.

**Where it stands:** 7 prop models with production-holdout errors measured
(PTS 4.83 / REB 1.92 / AST 1.39 / FG3M 0.89; 20,354-row chronological holdout,
`scripts/verify_production_mae.py`, re-measured 2026-07-20), win-prob at 0.709 acc /
0.193 Brier (walk-forward, optimistic because the blend weights were fitted on the scored games; no market baseline in that file), no prop claim standing, and no
closing-line-value reading as of 2026-10-23.

---

## The realistic-ceiling argument, stated formally

This is what the tests support, step by step, and where they stop.

1. **The pregame close was never beaten here.** Across 4 sports / 6 corpora
   our leak-free OOS forecaster TRAILS the devigged close by small, interval-resolved margins on
   MLB moneyline and soccer O/U 2.5, is indistinguishable from it on NBA moneyline at an
   underpowered n=372, and also trails on totals/ATP. No
   candidate signal cleared the gate (BSS>0 AND DM p<0.05 AND N>=200 AND >=2-corpora AND FDR).
   See [MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md).
2. **More of the same features has not closed the gap.** Different model types gave similar errors, and
   the gate rejected every added signal. That is evidence about these inputs, not a proof that no model
   could do better.
3. **Why the gap exists is not established.** Late information such as injuries and line-ups may explain
   some of the totals and tennis gaps; its share was never isolated. Three directions remain untested
   or partly tested:

| Direction | What is known | Status |
|---|---|---|
| **In-game conditioning** | Adding the score and clock lowers the error of my own pregame forecast: Brier 0.219 to 0.163 on 1,313 NBA games and 0.249 to 0.128 on 23,279 MLB games ([re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)). A live book also sees the score. | Measured on private data; behind the live MLB price |
| **Freshness / same-day speed** | Earlier entry showed no advantage over the price available at the time. A model built from opening-time data had about zero correlation with the later line move. A faster feed is untested. | Hypothesis |
| **Joint / SGP correlation structure** | The possession simulator prices parlays from joint samples; its prices were never compared with quoted ones. | Not measured |

4. **What is claimed.** Forecast error and calibration only, no return. The inflated +18.38% / +8.94pp CLV figures
   are RETRACTED market-follow artifacts and appear only in their retraction context in
   [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) / [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

**Conclusion:** with the inputs I have, the pregame forecasts trail the close or cannot be told apart from
it. In-game state, fresher data and joint pricing are where I would look next, with no promise that any
of them helps.

---

## The Path From Here to Ceiling

```
NOW                                          CEILING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
No CLV reading (2026-10-23) ─────────────► First CLV reading against a real close
Tracking feeds no forecast ──────────────► Clean games + retrain, effect measured
Earlier entry: no advantage ─────────────► Faster feed tested
Point-feature ceiling hit ───────────────► V2 substrate (shot-zone/on-court-5/defender)
No real SGP price capture ───────────────► Joint prices compared with quotes
Behind the live MLB price ───────────────► In-game model re-tested on clean games
Polarity bug unpatched ──────────────────► Polarity fix + retrain cascade (effect not measured)
kelly_corr matrix empty ─────────────────► Full correlation matrix live
```

None of these steps is promised to work; each is listed because it is untested. The hardest part
(validation framework) is already running — and it already correctly caught the inflated numbers.

---

*The full signal-architecture write-up and the Gate-1 step-by-step live in the local vault archive (not in the public clone).*

*Written 2026-06-11; claims checked against the evidence packet 2026-12-30.*

---

**Sibling docs:** [MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md) (the efficiency result) -
[PROOFS](PROOFS.md) (claim -> proof index) - [CALIBRATION_RECORD](CALIBRATION_RECORD.md) -
[quant-methodology](quant-methodology.md) - [backtest-methodology](backtest-methodology.md) -
[KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) - [JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md) -
[full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
