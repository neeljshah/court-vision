# Forecasts against the closing price -- four sports, and no candidate signal that helped

> **Status:** current, figures checked 2026-12-30. I compared my forecasts with the closing price in 4
> sports, on 6 separate price data sets. None scored better. NBA moneyline cannot be told apart from the
> close on a small sample; every other row trails it. None of the candidate pregame signals was shipped,
> and four that looked useful over a full NBA season changed sign between its two halves. The soccer row is
> provisional: a forecast could use results from earlier the same day. Without them it still trails, and a
> corrected run is pending ([known limitations](KNOWN_LIMITATIONS.md)). It does not show that no signal could work.
>
> **Scope note (2026-09-24).** The MATCH labels in the table below were fixed-threshold rules
> (gap at most 0.005 for MLB, 0.012 for soccer), not intervals. A recomputation with game-clustered
> Diebold-Mariano intervals, run from each harness's own functions and reproducing every row to four
> decimals first, is recorded in [the recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md):
> MLB moneyline and soccer O/U 2.5 TRAIL the close by small, measurable margins (intervals exclude 0);
> NBA moneyline is indistinguishable from the close but underpowered (MDE 0.0150 vs gap 0.0063).
> The honest reading is unchanged in direction (nothing beats the close) and sharper in wording:
> "within noise" holds only for NBA. The reproduce commands below run in the private tree; this page
> is a recorded scoreboard on the public clone.
>
> This is DECISION-SUPPORT, not a picks / profit / +EV / ROI product. Every number below is a
> CALIBRATION / SHARPNESS measurement (Brier, RMSE, BSS) vs the devigged market close.
> `edge_claimed = False` everywhere; no $ figure is produced. The single honesty truth-source
> is [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md); retracted numbers appear only there
> (and in [docs/KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)), never here.

---

## 1. Pregame baselines -- we match or trail the efficient close on team-strength markets

Our leak-free OOS forecaster vs the proportional-devigged closing line, on the SAME real outcomes.
MATCH = the interval of the difference includes zero, so the sample cannot separate the two.
BEHIND = the forecast scored worse than the close. Late information (injuries, lineups, starting
pitcher, park, weather) may explain some of that gap; its contribution was not isolated.
Source: the per-market scripts ([docs/PROOFS.md](PROOFS.md)); the three rows with intervals are also in
[the recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md).
Totals and tennis have no interval.

| Sport | Market | Metric | N | Our model | Close | Gap | Standing |
|---|---|---|---|---|---|---|---|
| NBA | moneyline | Brier | 372 | 0.1735 | 0.1672 | +0.0063 | MATCHES_CLOSE (recompute 2026-09-24: 95% CI [-0.0042, +0.0168] includes 0; underpowered, MDE 0.0150) |
| NBA | total O/U | RMSE | 372 | 19.17 | 18.11 | +1.06 | BEHIND (freshness) |
| MLB | moneyline | Brier | 13,992 | 0.2429 | 0.2390 | +0.0039 | TRAILS_CLOSE on the interval (recompute 2026-09-24: 95% CI [+0.0028, +0.0051], DM p 3.6e-12; the MATCH label was a fixed 0.005 threshold) |
| MLB | total O/U | RMSE | 1,679 | 4.72 | 4.44 | +0.28 | BEHIND (freshness) |
| Soccer | O/U-2.5 | Brier | 7,558 | 0.2465 | 0.2390 | +0.0076 | TRAILS_CLOSE on the interval (recompute 2026-09-24: 95% CI [+0.0059, +0.0092], DM p 1.1e-19; the MATCH label was a fixed 0.012 threshold) |
| Tennis (ATP) | match-win | Brier | 7,374 | 0.2177 | 0.2028 | +0.0149 | BEHIND (freshness) |

NBA moneyline is within sampling noise of the close (underpowered); MLB moneyline and soccer O/U trail it by small margins whose intervals exclude 0 (recompute 2026-09-24).
None of the tested forecasts scored better than the pregame close. Late information may explain some of
the totals and tennis gaps (the word "freshness" in the table); its contribution was not isolated.

---

## 2. The rejected candidates, and the ones that fooled the full sample

None of 60 candidate signal classes was shipped: 16 in NBA, 14 in MLB, 15 in soccer and 15 in tennis
([memo](evidence/MULTIPLICITY_MEMO_2026-09-22.md)). Only the verdicts were saved, not each test's statistic, so
the 60 cannot be tested together as one family. A separate list of 86 registry signals has no comparison with a
market price.

The table shows the tests with saved numbers. BSS is the skill score against the close: above zero means better.
A row had to have BSS above 0, a p-value under 0.05 and at least 200 games. The NBA rows compare two halves of
one season, which is weaker than two separate data sets. The right-hand column is the useful one: four NBA
results that were positive over the full season changed sign between its halves. To print
the recorded table in the private tree, use
`python -m scripts.platformkit.edge_hunt_scoreboard` (`--live` re-runs on the real corpus).

| Candidate | Corpora | BSS vs close | DM p | N | Verdict | Overfit signature |
|---|---|---|---|---|---|---|
| NBA b2b_diff | 2026 H1/H2 | +0.0006 | 0.657 | 1103 | REJECT | sign flips H1<->H2 |
| NBA three_in_four_diff | 2026 H1/H2 | +0.0003 | 0.795 | 1156 | REJECT | sign flips H1<->H2 |
| NBA rest_diff | 2026 H1/H2 | +0.0007 | 0.508 | 1103 | REJECT | sign flips H1<->H2 |
| NBA home_court (HCA probe) | 2026 H1/H2 | 0.0000 | 0.173 | 1156 | REJECT | HCA fully in devig |
| NBA altitude_home | 2026 H1/H2 | -0.0014 | 0.162 | 1156 | REJECT | consistently worse |
| NBA travel_diff | 2026 H1/H2 | +0.0011 | 0.759 | 1103 | REJECT | sign flips H1<->H2 |
| MLB rest/streak/h2h x3 | NL + AL | <=0 | n/s | 14k ea | REJECT | reject on BOTH leagues |
| Soccer rest/totals/h2h x3 | by div | <=0 | n/s | 7.5k | REJECT | fail null-shuffle / BH-FDR |
| Tennis fatigue/surface/h2h x3 | 2 corpora | <=0 | n/s | 7.4k | REJECT | fail null-shuffle / BH-FDR |
| MLB totals slice (NL ALL) | NL | -0.0141 | 0.0092 | 1594 | REJECT | close BEATS us |
| MLB totals slice (AL ALL) | AL | -0.0185 | 0.0002 | 1610 | REJECT | close BEATS us |
| MLB open->close CLV capture | NL + AL | n/a | CI~0 | 25.5k | REJECT | NL/AL sign disagree |

The NBA schedule signals are the cleanest self-audit: the schedule is a deterministic fact
known LONG before any line moves, so the entire scored sample is confirmed-before by
construction. A signal that looks positive on the full season but changes sign between the two
calendar halves is most likely noise, and none reached p < 0.05. The result fits a market that already
prices the calendar (back-to-backs, rest, travel, altitude, home court).

---

## 3. The price moves toward the result, but my model did not predict the move

Line-movement closing-line value (CLV) is real as a MARKET phenomenon: the close is sharper
than the open (MLB Diebold-Mariano on log-loss p=0.0010, N=27,975; Brier-skill of close over
open +0.43%). But it is not something a retrospective model captures:

- A leak-free open-time model has ~0 correlation with the realized open->close move:
  corr(model_p - opener, close - open) = +0.0038, CI95 [-0.046, +0.055] = zero.
- CLV-capture from disagreement straddles zero AND disagrees in sign across the two
  independent corpora: NL +0.108 pp, AL -0.017 pp -- the overfit signature again. REJECT.

Earlier entry showed no advantage over the price available at the time. A faster news feed remains
a hypothesis; none has been tested. Closing-line value is therefore measured forward, on prices recorded
at the time, and never claimed from old data.

---

## 4. The short version

No candidate passed the test on any pregame market measured, and no forecast scored better than the
closing price. I count that as a result, not a failure.

During a game the comparison is different. Against my own fixed pregame forecast, in-game Brier fell from
0.219 to 0.163 in 1,313 NBA games and from 0.249 to 0.128 in 23,279 MLB games
([stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)). Most of that is the score itself: beyond the score
alone, my ratings reduced Brier by 0.0091 in NBA and 0.00023 in MLB. The first published values (NBA 0.209 to
0.159, MLB 0.241 to 0.126) did not reproduce. A live market also sees the score, and against its price the
in-game MLB model is behind, by 0.0170 Brier on 177 games (95% interval 0.0083 to 0.0254,
[cleaned comparison](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)). See [docs/CALIBRATION_RECORD.md](CALIBRATION_RECORD.md)
and [docs/PREDICTOR_PLATFORM.md](PREDICTOR_PLATFORM.md) section 4.

---

## 4a. How a candidate is tested

A candidate has to clear every step below to ship, and none did. The rows above did not all go through
an identical chain: the closing-line row, for example, rests on an interval. The saved record holds the
verdicts, so I cannot show which step stopped each older candidate.

1. **Leak-free walk-forward (expanding window).** Sort states by timestamp; train only on
   strictly-earlier states. Purge same-team games within 48h and embargo the same matchup
   within 3 days of the boundary; assert every feature is vintage-valid (available before the
   prediction time) or FAIL. Code: `scripts/platformkit/eval_gate/walkforward.py`, `src/loop/gate.py`.
2. **Feature selection / slope fit INSIDE the training window.** A candidate that selects on
   full history (`select_inside=False`) is surfaced and the run FAILS -- this is exactly the
   over-fit channel that inflates full-sample lifts.
3. **Ablation vs the FULL model, not in isolation.** The signal column is added to the full
   production matrix; only its MARGINAL holdout delta counts (`ablation_vs_full`). A signal
   the market already prices adds nothing on top of the base features.
4. **Permutation null-shuffle + noise control.** The real delta must beat a shuffled-signal
   null cloud by `z >= 3.0`; the shuffled column is also the noise/p0 control that would
   expose a broken harness (`null_shuffle_control`).
5. **Cluster-robust Diebold-Mariano vs the close.** `d_t = loss_close - loss_model` clustered
   by `game_id` (rows of one game are not independent, and treating them so makes intervals too narrow).
   The public test uses Student's t with degrees of freedom equal to the game count minus one.
   SHIP requires `BSS>0` AND DM `p<0.05` AND `N>=200`. Code: `scripts/platformkit/eval_gate/dm_test.py`.
6. **>=2 independent corpora + Benjamini-Hochberg FDR.** A single-corpus / single-fold lift
   is an artifact; the lift must replicate (`multifold_guard.replicated`) and survive
   multiple-comparisons correction (`benjamini_hochberg`).

| Self-audit signature | What it means | Where it shows |
|---|---|---|
| **Sign-flip H1<->H2** | A positive full-season NBA schedule lift reverses sign on the held-out calendar half -> over-fit, not edge. Schedule facts are deterministic and known LONG before any line move, so the whole sample is confirmed-before by construction -- a clean test bed. | NBA b2b / 3-in-4 / rest / travel rows |
| **Sign disagreement NL vs AL** | A CLV-capture signal that is +0.108pp on NL but -0.017pp on AL did not replicate -> REJECT. | MLB open->close CLV row |
| **Close BEATS us (DM significant)** | On the MLB totals slice the close is significantly sharper (BSS negative, DM p<0.01). The market may know more about park, weather and starting pitcher; that was not isolated. | MLB totals (NL/AL) rows |
| **Fails null-shuffle / BH-FDR** | A soccer/tennis form/h2h candidate cannot beat its own permuted null or survive FDR -> coincidental, not predictive. | soccer + tennis form/h2h rows |

So the result is a joint one: nothing cleared all the conditions on any pregame market in 6 data sets. A pass
on one of these tests would still need an independent repeat before I believed it. See [docs/quant-methodology.md](quant-methodology.md) for the full
toolkit table and [docs/PROOFS.md](PROOFS.md) for the per-module index.

---

## 4b. 2026-07 live-run verification + what would falsify this

The section-1 table was re-run live on 2026-07-07 with
`python -m scripts.platformkit.beat_the_close_scoreboard` against the real corpora (NBA 2025-26
odds, MLB 2010-2021, soccer 2019-2026, ATP). Every row reproduced the recorded numbers to 4
decimal places (NBA ML Brier 0.1735/0.1672 n=372, MLB ML 0.2429/0.2390 n=13,992, Soccer O/U-2.5
0.2465/0.2390 n=7,558, ATP 0.2177/0.2028 n=7,374; NBA/MLB totals RMSE unchanged). No drift since
last verification at that date.

**What would falsify the efficiency conclusion.** This is a condition stated in advance, not a
formal pre-registration: if a freshness feed (injury/lineup wire, starting-pitcher confirmation, live
odds-panel scrape) moved our model's Brier or RMSE below the close's on a BEHIND row — measured
leak-free, OOS, on the same real outcomes, with the feed timestamped strictly before the close —
that would be evidence the market has NOT already priced that information, and the
view that the market already knows more would be wrong for that row. The natural candidates are the
BEHIND rows in section 1 (NBA totals, MLB totals, ATP match-win), because those are the rows
where we already know the direction of the gap; a MATCH row turning into a beat would be the
stronger and more surprising result. No such feed has been built or tested yet — this is the
falsification condition to watch, written down here so a future positive result cannot be
read as inevitable in hindsight.

---

## 5. Reproduce

On a public clone, one row can be scored again from published forecasts, the soccer one:

```
python -m scripts.platformkit.eval_gate.verify_public
# VERIFY: 1 recomputed and equal, 5 not recomputable, 0 different
```

The commands below need the private tree and its data:

```
# consolidated REJECT scoreboard (recorded canonical table; <60s)
python -m scripts.platformkit.edge_hunt_scoreboard

# re-run the REAL NBA schedule harness verbatim on the present corpus
python -m scripts.platformkit.edge_hunt_scoreboard --live
python -m scripts.platformkit.edge_hunt_schedule

# the line-movement / CLV REJECT harness (real MLB + soccer corpora)
python -m scripts.platformkit.hunt_line_movement

# the pregame MATCH baselines (fixture path proves the pipeline end-to-end)
python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof
```

The recorded tables are the live harness output measured on the real local corpora
(NBA 2025-26 odds, MLB 2010-2021, soccer 2019-2026, ATP/WTA). In the private tree without
those corpora, the live re-run prints VALIDATION_PENDING and falls back to the recorded
canonical table -- the standard fixture / real-corpus convention used across this package; it
never fabricates a number.

---

*edge_claimed = False. All numbers here are calibration / sharpness / BSS vs the devigged
close, never a $ edge. Honesty truth-source: [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).
The retracted measurement artifacts listed there appear nowhere on this page.*

---

**Sibling docs:** [quant-methodology](quant-methodology.md) (validation toolkit + gate logic) -
[backtest-methodology](backtest-methodology.md) - [PROOFS](PROOFS.md) (claim -> proof index) -
[CALIBRATION_RECORD](CALIBRATION_RECORD.md) - [CEILING](CEILING.md) -
[KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) - [full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
