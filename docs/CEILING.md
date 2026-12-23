# CourtVision — Prediction Ceiling

> What the system can realistically achieve — by phase, by market, by model.
> Honest numbers. No inflated projections.
> The betting "Now" read is **break-even-minus-vig** vs efficient closing lines; the ceiling is
> **funnel depth + basketball understanding**, not a printed ROI.
> Cross-links: [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) · [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

---

## The Headline

**The model is at the data/feature ceiling.** Against efficient closing lines, break-even-minus-vig
is not a failure — it is the correct output of a rigorous validation framework applied to an
efficient market. The headroom lives in **data freshness, richer information substrate, and joint
structure** — not a smarter model on existing features.

| Tier | What unlocks it | Betting read | Intelligence read |
|------|-----------------|--------------|-------------------|
| **Now** (MEASURED) | Leak-free prop MAE · 151-file intel · agentic loop | **Break-even-minus-vig** vs real closes; AST edge RETRACTED 2026-07-21 (regime-dependent; no ROI edge claimed) | Funnel live end-to-end; CV features wired (SHAP ≈ 0 today) |
| +Pinnacle Gate 1 (planned for Oct 2026; no reading as of 2026-10-19) | First real sharp-close CLV archive | First *true* edge measurement vs sharp closes | — |
| +80 CV games live | Spatial features actually move the model | CV plumbing → measured lift (unproven) | Per-player behavioral signal at scale |
| +Possession sim + real SGP capture | Joint pricing on live markets | Same-game-parlay edge (if any) becomes measurable | Full-distribution game understanding |
| +Agentic loop at scale (500+ signals) | Larger validated signal universe | More durable selections survive the refute-gate | Deepest tier of automated understanding |

**Important caveats — read before quoting any number:**

- Basketball tracking has been paused since 2026-09-17, so the CV tiers above are not in progress.
- The honest **Now** read: vs real DK/FD/MGM closing lines the market is efficient —
  break-even-minus-vig overall. The strongest candidate (assists) was stress-tested then
  **RETRACTED (2026-07-21) as regime-dependent** (broke in playoffs); no ROI/dollar edge is
  claimed anywhere. Honest rejects are the result.
- The **+18.38% / +8.94pp CLV** figures are retracted as market-follow grading artifacts.
  See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) and [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).
- The forward tiers are **directional headroom, not forecasts.** Real sharp-close CLV has not
  been measured (no reading as of 2026-10-19); zero real money placed by design.

---

## Why the model is at the feature ceiling

Six independent experiments reached the same conclusion: adding more point features does not
beat the line. The ceiling is structural, not an implementation gap.

| Experiment | Result |
|---|---|
| 6 model architectures (LGB/XGB/MLP/Ridge/NN/Blend) | All converge to the same OOS MAE range |
| 4 signal levers (CV defender, lineup, scheme, vacated load) | All reject at the honest gate; individual lifts are single-fold artifacts |
| Full-season WF backtest, truncation-invariance proven | Season Brier pair withdrawn 2026-09-14 (no artifact); CLV ≈ 0; corr-with-outcome = 0.001 |
| PBP Finals replay (G1–G3) | Win-prob Brier 0.34–0.40 in-series (worse than coin flip) |
| CV SHAP audit | Every CV feature SHAP = 0.0 in production |
| Agentic loop (101,770-row gate) | Point-feature candidates correctly REJECT; loop idle on point-feature frontier |

**Remaining ceiling-raisers that the feature ceiling does NOT bind:**

1. **FRESHNESS / CLV** — betting openers before news moves lines;
   the model captures none of this (it needs a live feed). No value figure is claimed.
2. **JOINT / SGP correlation pricing** — whether same-game parlay correlation is priced well by the
   market is unmeasured here; it requires real SGP price capture to grade.
3. **IN-GAME live re-pricing** — per-player projector validated as ship baseline (foul-out only);
   win-prob Brier Q1–Q3 needs improvement before the live betting layer is worth running.
4. **RICHER DATA SUBSTRATE** — shot-zone / on-court-5 / defender / assist-net, validated
   cross-season via `cluster_lab`; the V2 data frontier.

---

## Current Model State (2026-06-11)

### Player Prop Models -- Leak-Free Production-Holdout MAE

20,354-row chronological holdout (last 20% by date), production inference path.
Source: `scripts/verify_production_mae.py`, re-measured 2026-07-20.

| Stat | MAE | Notes |
|------|-----|-------|
| PTS  | **4.83** | CV lift unproven (SHAP=0) |
| REB  | **1.92** | Solid on role players |
| AST  | **1.39** | Strong MAE; candidate edge RETRACTED 2026-07-21 (regime-dependent; no ROI edge claimed) |
| FG3M | **0.89** | Needs spatial closeout speed to break ceiling |
| TOV  | 0.89 | Marginal -- use selectively |
| STL  | 0.71 | Near break-even -- filter hard |
| BLK  | 0.44 | High variance |

> Not compared here with a published prop-model benchmark. **This is the honest core accuracy
> claim -- lead with it.** The separate walk-forward OOF measurement (~51K rows/stat,
> `data/cache/pregame_oof.parquet`) reads PTS 4.58 / BLK 0.515 and carries the ~-0.45
> PTS under-bias; quote it only under that OOF label. Do not quote the stale 4.62/1.36
> figures from earlier runs.

### Win-Probability Model (5-way NNLS stack)

| Metric | Walk-forward | Season backtest | In-series (Finals G1–G3) |
|--------|-------------|-----------------|--------------------------|
| Accuracy | **0.709** | — | — |
| Brier | **0.193** | withdrawn 2026-09-14 (no artifact, did not reproduce) | 0.34–0.40 (worse than coin flip) |

The in-series PBP replay is an honest negative about the model: three games, no market comparison.
The comparison with the close that does reproduce is a separate MOV-Elo held-out test: Brier 0.1735
vs 0.1666 for the Shin-devigged close (n=372, CI includes 0, underpowered). "The model does not beat
the market" is the correct and honest output of the validation framework.

### xFG Model (Shot Quality)

| Metric | Current |
|--------|---------|
| Brier | 0.226 (221K shots) |

---

## What Changes With the Agentic Research System

The self-improving loop runs 24/7, but **the feature ceiling means it correctly rejects point
features**. The loop's real value is at the three open frontiers (joint, in-game, freshness).

| Research dimension | Current | With agentic system at scale |
|-------------------|---------|------------------------------|
| Hypotheses tested per week | 50–100 (LLM-free proposer running) | 500+ (broader frontier coverage) |
| Signal retirement | Systematic (IR threshold) | Faster (continuous monitoring) |
| Signal universe | 60 candidate classes tested, 0 shipped; point-feature ceiling hit | 500+ signals at open frontiers |
| Edge decay detection | IR monitor + held-out flag | Caught by IR monitor before live |

The LLM-free proposer (`src/loop/discovery.py`) enumerates feature transforms automatically;
the existing honest gate (expanding WF + null-shuffle z≥3 + BH-FDR) decides. Discovery is now
inexhaustible — the ceiling just needs to be attacked at the right frontier.

---

## Model-by-Model Ceiling With Unlocks

### Prop Ceilings (with full signal architecture)

Current MAE = the 20,354-row production-holdout table above
(`scripts/verify_production_mae.py`, 2026-07-20).

| Stat | Current MAE | CV lift (est) | Ceiling MAE | Key signal unlock |
|------|-------------|---------------|-------------|------------------|
| PTS  | 4.83 | -0.15 to -0.25 | 4.58-4.68 | defender_distance, minutes model (requires 80 CV games + retrain) |
| REB  | 1.92 | -0.08 to -0.12 | 1.80-1.84 | CV positioning, box-out detection |
| AST  | 1.39 | -0.06 to -0.10 | 1.29-1.33 | CV spacing, drive kickout rate |
| FG3M | 0.89 | -0.05 to -0.08 | 0.81-0.84 | closeout speed, catch-vs-pull-up |
| BLK  | 0.44 | -0.02 to -0.04 | 0.40-0.42 | rim protection positioning |
| TOV  | 0.89 | -0.04 to -0.07 | 0.82-0.85 | CV pressure at handoff |
| STL  | 0.71 | -0.03 to -0.05 | 0.66-0.68 | passing lane activity |

*CV lift estimates are conditional on 80-game gate clearing AND SHAP confirming non-zero lift
in retrain. Current SHAP = 0 — these are the ceiling, not the current state.*

---

## What This Is NOT

- Not a win-rate claim. No win rate is projected at any tier; the realistic ceiling on existing
  features and pregame mainlines is to match the close.
- Not a claim that CLV has been validated. Gate 1 has not been run. No reading exists as
  of 2026-10-19 (the first was planned for Oct 2026).
- Not a claim that the agentic loop has produced positive results on point features. It
  correctly REJECTS on the current frontier — that is the correct behavior.
- Not a claim of any real-money edge. Zero real money placed, by design.

**The honest current position:** 7 prop models with production-holdout MAE locked in
(PTS 4.83 / REB 1.92 / AST 1.39 / FG3M 0.89; 20,354-row chronological holdout,
`scripts/verify_production_mae.py`, re-measured 2026-07-20), win-prob at 0.709 acc /
0.193 Brier (WF), market efficient on closing-line props (AST edge RETRACTED 2026-07-21
as regime-dependent; no ROI edge claimed), Gate 1 pending (no reading as of 2026-10-19).

---

## The realistic-ceiling argument, stated formally

The ceiling is not "the model could be smarter." It is an information-theoretic bound set by
what the public + box-score substrate can know versus what the sharp close already prices.

1. **The pregame close is (approximately) the efficient price.** Across 4 sports / 6 corpora
   our leak-free OOS forecaster TRAILS the devigged close by small, interval-resolved margins on
   MLB moneyline and soccer O/U 2.5, is indistinguishable from it on NBA moneyline at an
   underpowered n=372, and also trails on totals/ATP. No
   candidate signal cleared the gate (BSS>0 AND DM p<0.05 AND N>=200 AND >=2-corpora AND FDR).
   See [MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md).
2. **Therefore a better model on the SAME features cannot beat the close** -- it can only
   converge to it. Six independent experiments (architectures, signal levers, full-season WF,
   PBP replay, CV SHAP, the agentic loop) reached the same boundary. Adding point features is
   correctly REJECTED by the gate; that is the framework working, not failing.
3. **The remaining headroom is OUTSIDE the model's current information set**, in three places
   the feature ceiling does NOT bind:

| Frontier | Why the ceiling does not bind it | Status |
|---|---|---|
| **In-game conditioning** | Conditioning the pregame prior on the realized mid-game state is NEW information the static pregame line never had; it is the one measured calibration win (4/4 sports). It is forecaster QUALITY, not a $ edge -- a live book also sees the score. | MEASURED (real-corpus OOS; NBA VALIDATION_PENDING on a fresh clone) |
| **Freshness / same-day speed** | Betting an opener before a roster move shifts the line is a speed edge on information the market has not yet absorbed, not a cleverer closing-line feature. A retrospective open-time model has ~0 corr with the open->close move. | UNCAPTURED (needs a live feed; not ours to harvest retrospectively) |
| **Joint / SGP correlation structure** | Same-game-parlay correlation is a market that may be mispriced even when each leg's mainline is efficient; the possession sim prices it off joint samples. | UNMEASURED (needs real SGP price capture; edge_claimed=False) |

4. **Honesty bound.** Every number on this page is calibration / sharpness or
   break-even-minus-vig vs efficient closes. The strongest candidate edge (assists) was
   stress-tested then RETRACTED 2026-07-21 as regime-dependent (broke in playoffs); no
   ROI/dollar edge is claimed anywhere. The inflated +18.38% / +8.94pp CLV figures
   are RETRACTED market-follow artifacts and appear only in their retraction context in
   [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) / [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

**Conclusion:** the realistic ceiling on existing features and pregame mainlines is at best to match the
efficient close (calibration win) -- not beat it. The only directions that raise the ceiling
are in-game state, same-day freshness, and joint pricing. An efficient market proven efficient
is the honest result, recorded as a success.

---

## The Path From Here to Ceiling

```
NOW                                          CEILING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Gate 1 not run (2026-10-19) ─────────────► Gate 1 passed (CLV validated vs Pinnacle)
241 CV games (252 player IDs), SHAP=0 ───► 80 CLEAN games + retrain, SHAP > 0
Season backtest: CLV ≈ 0 ────────────────► Freshness edge captured (live feed)
Point-feature ceiling hit ───────────────► V2 substrate (shot-zone/on-court-5/defender)
No real SGP price capture ───────────────► Joint/SGP correlation edge measurable
Win-prob Brier 0.34–0.40 in-series ──────► In-game live re-pricing validated
Polarity bug unpatched ──────────────────► Polarity fix + retrain cascade (effect not measured)
kelly_corr matrix empty ─────────────────► Full correlation matrix live
```

None of these steps is promised to work; each is listed because it is untested. The hardest part
(validation framework) is already running — and it already correctly caught the inflated numbers.

---

*The full signal-architecture write-up and the Gate-1 step-by-step live in the local vault archive (not in the public clone).*

*Last verified: 2026-06-11*

---

**Sibling docs:** [MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md) (the efficiency result) -
[PROOFS](PROOFS.md) (claim -> proof index) - [CALIBRATION_RECORD](CALIBRATION_RECORD.md) -
[quant-methodology](quant-methodology.md) - [backtest-methodology](backtest-methodology.md) -
[KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) - [JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md) -
[full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
