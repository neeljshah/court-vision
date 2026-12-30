# Calibration Record

> **Status:** current record, checked 2026-12-30. Real results are in sections 3, 3a and 3b. Sections 1 and 2 are small committed test fixtures that exercise the code; they are not results.

**On this page:** [Headline](#headline-state) - [1. Test anchor](#1-eval-gate-golden-anchor-reliability) - [2. Test ledger](#2-track-record-ledger-brier--ece-vs-devigged-close) - [3. In-game](#3-in-game-conditioning----the-one-measured-calibration-win-model-in-corpus-real-corpus) - [3a. Per sport against the close](#3a-per-sport-calibration-record-consolidated-vs-the-devigged-close) - [3b. One rating object](#3b-2026-07-state--cross-sport-rating-object-live-run) - [4. Commands](#4-reproduce-offline--60s-each) - [5. What is private](#5-validation_pending-human-run)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

> DECISION-SUPPORT, NOT a picks / profit / +EV / ROI product. Every number is a CALIBRATION measurement (predicted vs observed), badged by SOURCE. 'MARKET-EFFICIENT HERE' is a label from the generator: it means no forecast here beat the close, not that the forecast equals it. edge_claimed=False everywhere; no $ figure is produced. The real-data comparison with the close is published ([DM_RECOMPUTE_2026-09-24.md](evidence/pregame/DM_RECOMPUTE_2026-09-24.md), section 3a); repeating most of it needs private data.

Source badges: [model-in-corpus] our calibrated forecaster in its own corpus; [devigged-market] the Shin-devigged closing line; [score-only-anchor] the synthetic golden regression anchor (not a real calibration claim).

## Headline state

**MARKET-EFFICIENT HERE** on team-strength markets: the calibrated forecast TRAILS the devigged close on MLB moneyline (+0.0039 Brier, 95% CI [+0.0028, +0.0051], n=13,992) and on soccer O/U 2.5 (+0.0076 Brier, 95% CI [+0.0059, +0.0092], n=7,558), and is indistinguishable from it on NBA moneyline at an underpowered n=372 (corrected 2026-10-06 from DM_RECOMPUTE_2026-09-24; this line earlier said the forecast matched the close within noise where we have power). It never beats the close. Where a slice trails the close it is stated as BEHIND; where rows are thin it ABSTAINS. The decisive measured/calibrated value is in-game state conditioning (see section 3 and the predictor's `--state` path), not a pregame result against the close.

The soccer row is provisional: a forecast in that run could use results of matches played earlier the same day. A private diagnostic that removes this still trails the close, and the corrected run is not published yet ([known limitations](KNOWN_LIMITATIONS.md)).

## 1. Eval-gate golden anchor (reliability)

Synthetic regression anchor scored leak-free / walk-forward. BSS<=0 / MATCHES is the HONEST result vs a near-oracle close.

### nba_2023_24  --  BEHIND (model trails close here -- stated honestly)

brier_model=0.2298 [model-in-corpus]  vs  brier_close=0.1851 [devigged-market]  bss=-0.2411  dm_p=0.0453  (golden anchor [score-only-anchor]: synthetic, not a real claim)

| bin | n | predicted | observed | flag | source |
|-----|---|-----------|----------|------|--------|
| 0.1-0.2 | 1 | 0.186 | 0.000 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.3-0.4 | 4 | 0.356 | 0.750 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.4-0.5 | 4 | 0.458 | 0.250 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.5-0.6 | 8 | 0.535 | 0.625 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.6-0.7 | 16 | 0.654 | 0.625 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.7-0.8 | 10 | 0.762 | 0.700 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.8-0.9 | 6 | 0.826 | 0.667 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.9-1.0 | 2 | 0.924 | 1.000 | SPARSE (n<30, unreliable) | [score-only-anchor] |

### nba_2024_25  --  MARKET-EFFICIENT HERE (MATCHES_CLOSE)

The label says only that the interval includes zero on a tiny synthetic sample. The model's score is the worse one.

brier_model=0.1827 [model-in-corpus]  vs  brier_close=0.1538 [devigged-market]  bss=-0.1884  dm_p=0.3172  (golden anchor [score-only-anchor]: synthetic, not a real claim)

| bin | n | predicted | observed | flag | source |
|-----|---|-----------|----------|------|--------|
| 0.0-0.1 | 6 | 0.066 | 0.000 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.1-0.2 | 8 | 0.137 | 0.125 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.2-0.3 | 18 | 0.236 | 0.333 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.3-0.4 | 9 | 0.330 | 0.333 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.4-0.5 | 2 | 0.450 | 0.500 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.5-0.6 | 5 | 0.535 | 0.800 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.6-0.7 | 2 | 0.640 | 0.000 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.7-0.8 | 1 | 0.733 | 1.000 | SPARSE (n<30, unreliable) | [score-only-anchor] |
| 0.8-0.9 | 1 | 0.873 | 1.000 | SPARSE (n<30, unreliable) | [score-only-anchor] |

## 2. Track-record ledger (Brier / ECE vs devigged close)

Committed fixture ledger; per-sport calibration vs the Shin-devigged close. Each slice has n=30 < the n>=50 report threshold, so the honest verdict is ABSTAIN (too few rows to claim a result) -- surfaced, never buried. The real-data comparison is in section 3a.

Fixture rows (graded): 120 [model-in-corpus]

| sport | market | n | brier (model) | ece | brier (close) | dm_p | verdict |
|-------|--------|---|---------------|-----|---------------|------|---------|
| mlb | ml | 30 | 0.2275 [model-in-corpus] | 0.0832 | 0.2274 [devigged-market] | 0.9473 | ABSTAIN (insufficient_data, n<50) |
| nba | ml | 30 | 0.2491 [model-in-corpus] | 0.0764 | 0.2515 [devigged-market] | 0.4778 | ABSTAIN (insufficient_data, n<50) |
| soccer | over_2.5 | 30 | 0.2055 [model-in-corpus] | 0.1643 | 0.2030 [devigged-market] | 0.4228 | ABSTAIN (insufficient_data, n<50) |
| tennis | p1_match_win | 30 | 0.1970 [model-in-corpus] | 0.1302 | 0.1957 [devigged-market] | 0.6765 | ABSTAIN (insufficient_data, n<50) |

## 3. In-game conditioning -- the one measured CALIBRATION win [model in-corpus, real-corpus]

Conditioning the SAME pregame intelligence prior on the realized mid-game state sharpens the win-prob forecaster (lower Brier = sharper). FORECASTER QUALITY / calibration, NOT a $ edge -- a live book also sees the score, and where the in-game models were scored against the live market price on the same ticks they were BEHIND it (MLB Brier 0.2377 vs 0.2067 over 227 games, [Gate A-0](evidence/ingame/GATE_A0_2026-09-14.md); on a cleaned corpus of 177 games the gap is +0.0170, 95% CI [0.0083, 0.0254], [S541](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)). edge_claimed stays False. SCOPING: real-PRIVATE-corpus OOS numbers; on the committed SYNTHETIC fixture the NBA row prints no-improvement (a synthetic-anchor artifact, not a refutation). Reproduced by scripts/platformkit/proof_<sport>/ingame_accuracy.py, rolled up in scripts/platformkit/ingame_scoreboard.py.

**Current values: the stricter re-run of 2026-09-04** ([record](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)). Lower is better; these compare my own forecasts with each other, not with a market.

| Sport | Games | Pregame forecast only | Score only | Score plus ratings | What the ratings add beyond the score |
|---|---|---|---|---|---|
| NBA | 1,313 | 0.219 | 0.172 | 0.163 | 0.0091 |
| MLB | 23,279 | 0.249 | 0.128 | 0.128 | 0.00023 |

The score alone accounts for about 84% of the NBA gain and nearly all of the MLB gain.

**Historical: the first published values, which did not reproduce.**

| sport | checkpoint | static Brier | score-only Brier (rating-blind) | conditional Brier | gain (model-prior share) | source | corpus scope |
|-------|-----------|--------------|--------------------------------|-------------------|--------------------------|--------|--------------|
| NBA | end Q1/Q2/Q3 | 0.209 | 0.172 | 0.159 | -0.050 (prior adds -0.014, ~27%) | [model in-corpus, real-corpus] | real-corpus OOS = the win; committed fixture prints no-improvement (synthetic-anchor) |
| MLB | after inning 3/5/7 | 0.241 | 0.128 | 0.126 | -0.115 (prior adds -0.001, ~1%) | [model in-corpus, real-corpus] | real-corpus OOS; direction reproduces on the fixture |

The NBA and MLB values above are the first published ones; they did not reproduce in the [stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA 0.219 -> 0.163, MLB 0.249 -> 0.128. For the MLB/Soccer/Tennis in-game wins the direction reproduces on the fixture; the NBA win is real-corpus-only (VALIDATION_PENDING on a fresh clone). The first run credited the ratings with -0.014 Brier beyond the score in NBA and -0.001 in MLB; the re-run gives 0.0091 and 0.00023. Full three-arm table: docs/INGAME_PROOF.md section 2a. No $ edge; edge_claimed = False.

## 3a. Per-sport calibration record (consolidated, vs the devigged close)

Pregame calibration/sharpness per sport+market, leak-free OOS, vs the devigged close (the NBA and MLB
moneyline and soccer O/U 2.5 rows use proportional devig; with Shin devig the NBA close is 0.1666)
(lower Brier/RMSE = sharper). MATCHES_CLOSE = within sampling noise of the close (the honest
best case); TRAILS_CLOSE = the 95% CI of the gap lies above 0 (recompute 2026-09-24,
[DM_RECOMPUTE_2026-09-24.md](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)); BEHIND = the model's error is larger than the close's; no interval is given for those rows. Source: the
`proof_<sport>/` harnesses (private repository). Calibration
only; edge_claimed=False.

| Sport | Market | Metric | model | close | verdict | note (possible causes were not isolated) |
|-------|--------|--------|-------|-------|---------|---------------------------|
| NBA | moneyline | Brier | 0.1735 | 0.1672 | MATCHES_CLOSE (underpowered, n=372) | MOV-aware Elo; the 95% CI of the gap includes 0 |
| NBA | total O/U | RMSE | 19.17 | 18.11 | BEHIND | may reflect injuries and line-ups the model does not see |
| MLB | moneyline | Brier | 0.2429 | 0.2390 | TRAILS_CLOSE (95% CI [+0.0028, +0.0051]) | small deficit |
| MLB | total O/U | RMSE | 4.72 | 4.44 | BEHIND | may reflect park, weather and late pitcher news |
| Soccer | O/U-2.5 | Brier | 0.2465 | 0.2390 | TRAILS_CLOSE (95% CI [+0.0059, +0.0092]) | pooled Platt recalibration; provisional (same-day fault above) |
| Tennis (ATP) | match-win | Brier | 0.2177 | 0.2028 | BEHIND | cause not isolated |

### In-game conditioning gain, per sport (first published values)

Static pregame -> conditional-on-state Brier (lower = more accurate). FORECASTER QUALITY, not a $
edge. For MLB/Soccer/Tennis the direction reproduces on the fixture; NBA is real-corpus OOS
(VALIDATION_PENDING on a fresh clone -- the fixture prints no-improvement, a synthetic-anchor
artifact). Source: `proof_<sport>/ingame_accuracy.py` rolled up in `ingame_scoreboard.py`.

| Sport | Checkpoint | static -> conditional | gain | corpus scope |
|-------|-----------|------------------------|------|--------------|
| NBA | end Q1/Q2/Q3 | 0.209 -> 0.159 | -0.050 | real-corpus OOS; fixture = no-improvement (synthetic-anchor) |
| MLB | after inning 3/5/7 | 0.241 -> 0.126 | -0.115 | direction reproduces on the fixture |
| Soccer 1X2 | half-time | 0.626 -> 0.502 | -0.124 | direction reproduces on the fixture |
| Soccer O/U-2.5 | half-time | 0.264 -> 0.176 | -0.088 | direction reproduces on the fixture |
| Tennis | after set 1 | 0.219 -> 0.151 | -0.068 | direction reproduces on the fixture |

The NBA and MLB values above are the first published ones; they did not reproduce in the [stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA 0.219 -> 0.163, MLB 0.249 -> 0.128.

### How each verdict is computed (the labels are not editorial)

| Verdict | Rule | Code |
|---|---|---|
| **BEATS_CLOSE** | `BSS > 0`, raw DM `p < 0.05`, at least 200 rows and 200 separate games, and it must still pass after the multiple-testing correction. No row here has earned it | [run_gate.py](../scripts/platformkit/eval_gate/run_gate.py) `_verdict` and the correction step |
| **MATCHES_CLOSE** | the 95% interval of `(loss_close - loss_model)` includes 0, or a better score that missed one of the bars above. It does not show equality | `_verdict` + [dm_test.py](../scripts/platformkit/eval_gate/dm_test.py) |
| **BEHIND** | the whole interval is below 0: the model is worse. Recorded, and it does not block | `_verdict` |
| **Gate fails** | a leak, a selection step outside the training window, or nothing measured at all | `gate_exit_code` |
| **ABSTAIN (insufficient_data)** | `n < 50` -> too few rows to claim a result; surfaced, never buried | the n=30 fixture rows in section 2 |
| **VARIANCE_ONLY** | point estimate fails but interval/coverage improves | `src/loop/gate.py::evaluate` |
| **DEFER** | no leak-safe matrix / no evaluable fold (INSUFFICIENT_DATA, fails closed) | `src/loop/gate.py::evaluate` |

DM is clustered by `game_id` and uses Student's t with one degree of freedom fewer than the number of games; BSS is the Brier
skill score of model over close. See [docs/quant-methodology.md](quant-methodology.md) for the
full toolkit and [docs/MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md) for the REJECT
self-audit.

---

## 3b. 2026-07 state — cross-sport rating object, live run

`python -m scripts.platformkit.platform_scoreboard --json` validates the ONE sport-blind
`GenericRatingModel` object (`scripts/platformkit/generic_rating.py`) OOS leak-free per sport
against each sport's own hand-tuned baseline (binary sports) or a naive mean (soccer expected-
score). This is a DIFFERENT comparison than section 3a: not vs the devigged close, but whether
the generic cross-sport abstraction holds up against the sport-specific tuned model. Live run,
2026-07-07:

| Sport | n (OOS) | Metric | Generic rating | Reference (tuned baseline / naive mean) | Beats reference? |
|-------|---------|--------|-----------------|------------------------------------------|-------------------|
| NBA | 4,646 | Brier | 0.21699 | 0.21806 (tuned baseline) | yes |
| MLB | 27,783 | Brier | 0.24760 | 0.24398 (tuned baseline) | no |
| Tennis | 30,416 | Brier | 0.22055 | 0.21845 (tuned baseline) | no |
| Soccer | 25,634 | expected-score RMSE | 0.40059 | 0.42674 (naive mean) | yes |

`validated=true/false` per sport is a beats-baseline flag, not a market-edge claim — see the
binding note in the script: "a baseline match / beats-naive is a validated abstraction, NOT a
market edge." NBA and soccer beat their reference; MLB and tennis trail their tuned baseline
(the generic object gives up sport-specific structure — pitcher identity for MLB, surface for
tennis — for cross-sport simplicity). This is the honest cost of the one-object abstraction,
not hidden.

**WTA calibration:** the live temperature recalibrator
(`proof_tennis/wta_temp_live.py`, T=1.36, holdout ECE 0.045 -> 0.019) is a calibration fix, not
a market-vs-close row — it does not appear in section 3a because WTA has no comparable closing-
line corpus wired yet.

**Latency-audit verdict for in-game claims: NOT_ESTABLISHED.** The 2026-07-07 audit found our
GUMBO live-state capture ran a median 54s poll (gaps up to ~102 minutes) against Kalshi's own
~7s quote cadence, and a depth-of-book join for the leading moments failed to resolve (0/135) on
a ticker-format mismatch — a measurement-power problem, not a proven absence of lead. Capture was
upgraded same-day to a ~10s window (verified 11-18s across 11 concurrent live games); the
lead/lag verdict stays NOT_ESTABLISHED until the audit re-runs on the fine-grained captures. No
in-game latency edge is claimed here or anywhere until that re-measurement lands
(`docs/DATA_DEPTH.md` latency section is the full audit).

---

## 4. Reproduce (offline, < 60s each)

On a public clone, this recomputes the soccer row from the published per-match forecasts:

```
python -m scripts.platformkit.eval_gate.verify_public
```

These four need the private repository (missing packages, fixtures or tools):

```
python -m scripts.platformkit.eval_gate.run_gate --golden
python -m scripts.platformkit.ledger.replay_proof
python -m scripts.platformkit.calibration_record --write
python -m scripts.platformkit.ingame_scoreboard --corpus tests/fixtures/proof
```

## 5. VALIDATION_PENDING (human-run)

The four private commands reproduce sections 1 and 2 only. The real-data results in sections 3 and 3a are published with their records, but apart from the soccer row a full rerun needs private data. No win over the close is claimed. See docs/SELL-READINESS.md and docs/JOB_EVIDENCE_PACKET.md.

---

**Sibling docs:** [PROOFS](PROOFS.md) (claim -> proof index) -
[MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md) - [CEILING](CEILING.md) -
[quant-methodology](quant-methodology.md) - [backtest-methodology](backtest-methodology.md) -
[KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) - [full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
