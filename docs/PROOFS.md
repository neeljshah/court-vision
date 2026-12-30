# The private proof modules: which program is behind each claim

> **Status (2026-12-30):** current as an index; the module list is from mid-2026 and the results text is corrected. The
> modules are private, so their commands do not run on a public clone.
>
> **What you can run:** `python -m scripts.platformkit.eval_gate.verify_public` rescores the published soccer forecasts,
> and [REPRODUCE.md](../REPRODUCE.md) lists the rest. The real-data comparison itself is public in the
> [recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md) and in [EVIDENCE.md](../EVIDENCE.md), section B. Making the forecasts again needs the private data.

Each row below names a claim, the program behind it, how that program keeps later information out, and its command. All
figures are scores of probabilities or errors of predicted totals. None is a return, and no model here scored better than
the closing price. The source for every figure is [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

**On this page:** [running them](#how-to-reproduce-private-tree) - [results](#headline-results) - [claim by claim](#the-provability-index) -
[module by module](#the-proof-modules) - [how later information is kept out](#how-later-information-is-kept-out) - [how to read the verdicts](#how-to-read-the-verdicts)

---

## How to reproduce (private tree)

The scoreboards also run on small sample files. There they print demo numbers, not the results below (MLB in-game prints
0.256 -> 0.128, see [PREDICTOR_QUICKSTART.md](PREDICTOR_QUICKSTART.md), section 3). On the samples, MLB, soccer and tennis
improve during the game, as on the real data. NBA shows no improvement there, because its made-up pregame ratings already
sit close to the results.

```
# slim install
pip install -r requirements-predictor.txt        # or: pip install -e .  -> cv-matchup/cv-predict/cv-live

# pregame quality vs the market close (fixture path, prints the scoreboard table)
python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof

# in-game quality, conditional vs static (fixture path)
python -m scripts.platformkit.ingame_scoreboard --corpus tests/fixtures/proof

# one matchup, pregame + in-game, via the unified CLI
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL \
    --elapsed 0 --home-score 0 --away-score 0
```

The sample run shows that the programs work from end to end. The results below come from the same programs on the full
private data. Their private reports are summarised in the public memos linked beside each table.

Runtime classes: **fast** = seconds on the committed fixture (`--corpus tests/fixtures/proof`).
**heavy** = the full-corpus run (`data/domains/<sport>`, minutes; private data, the canonical
numbers source).

---

## Headline results

### Before the game

Each row scores the held-out second half of the data, in date order.

| Market | Measure (lower is better) | Games | My model | Closing price | Difference (95% interval) | Verdict in the record |
|---|---|---:|---:|---:|---|---|
| NBA winner | Brier | 372 | 0.1735 | 0.1672 | +0.0063 (-0.0042 to +0.0168) | MATCHES_CLOSE: not resolved, sample too small |
| NBA total points | RMSE | 372 | 19.17 | 18.11 | +1.06 (no interval) | BEHIND |
| MLB winner | Brier | 13,992 | 0.2429 | 0.2390 | +0.0039 (+0.0028 to +0.0051) | TRAILS_CLOSE |
| MLB total runs | RMSE | 1,679 | 4.72 | 4.44 | +0.28 (no interval) | BEHIND |
| Soccer over/under 2.5 goals | Brier | 7,558 | 0.2465 | 0.2390 | +0.0076 (+0.0059 to +0.0092) | TRAILS_CLOSE, provisional |
| Tennis (ATP) winner | Brier | 7,374 | 0.2177 | 0.2028 | +0.0149 (no interval) | BEHIND |

A positive difference means my model is worse. Intervals: [recompute of 2026-09-24](evidence/pregame/DM_RECOMPUTE_2026-09-24.md), with the bookmaker's margin
removed proportionally. With Shin's method the NBA close is 0.1666 and the difference +0.0069 (-0.0038 to +0.0175).

**The soccer row is provisional.** The published run let a forecast use results of matches played earlier on the
same day. A private diagnostic that removes this still trails the close by about 0.0074. A corrected public run is
pending ([known limitations](KNOWN_LIMITATIONS.md)).

**The NBA closing price** comes from saved ESPN odds, and it is not established that it is the final one. With 372
games the sample cannot tell the two forecasts apart; that is not the same as showing they are equal.

Late information (injuries, line-ups, starting pitchers, weather) may explain part of the gaps on totals and tennis. No
test here isolated how much.

### During the game

| Sport | When | Fixed pregame forecast | Score alone | Ratings and score | Games | Which run |
|---|---|---:|---:|---:|---:|---|
| NBA | end of Q1, Q2, Q3 | 0.219 | 0.172 | 0.163 | 1,313 | stricter re-run, 2026-09-04 |
| MLB | after innings 3, 5, 7 | 0.249 | 0.128 | 0.128 | 23,279 | stricter re-run, 2026-09-04 |
| Soccer, three-way result | half-time | 0.626 | - | 0.502 | - | first run only |
| Soccer, over/under 2.5 | half-time | 0.264 | - | 0.176 | - | first run only |
| Tennis (ATP) | after set 1 | 0.219 | - | 0.151 | - | first run only |

Brier score, lower is better. Knowing the score does most of the work: it accounts for about 84% of the NBA gain, and my
ratings then take off a further 0.0091 (NBA) and 0.00023 (MLB) ([re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)). The first published values, NBA
0.209 -> 0.159 and MLB 0.241 -> 0.126, did not reproduce.

**This is not a comparison with the market.** A live price already knows the score. On 177 cleaned MLB games my model
scored 0.1691 against the live price's 0.1522: worse by 0.0170 (95% interval 0.0083 to 0.0254)
([paired test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)). The cleaned soccer sample is too small for a verdict.

---

## The provability index

One row per claim. "Reject" and "null" rows are recorded results too.

| Claim (calibration only) | Runnable proof | Reproduce |
|---|---|---|
| NBA winner: 372 games cannot tell the model and the close apart | `proof_nba/ml_accuracy.py` | `python -m scripts.platformkit.proof_nba.ml_accuracy` |
| MLB moneyline / soccer O/U trail the close by small margins (2026-09-24 recompute) | `proof_mlb/beat_the_close_ml.py`, `proof_soccer/beat_the_close_ou.py` | `python -m scripts.platformkit.proof_mlb.beat_the_close_ml` |
| NBA and MLB totals and ATP tennis are behind the close; late news may explain part of it, and the share is not isolated | `proof_nba/asof_box_accuracy.py`, `proof_nba/totals_with_availability.py`, `proof_tennis/beat_the_close_ml.py` | `python -m scripts.platformkit.proof_nba.totals_with_availability` |
| No candidate pregame signal shipped. On the NBA schedule signals, full-sample gains changed sign between halves of the season. Tests differed by candidate | `edge_hunt_schedule.py`, `edge_hunt_scoreboard.py` | `python -m scripts.platformkit.edge_hunt_scoreboard` |
| The closing line is sharper than the opening line, and my open-time model did not predict the move (reject) | `hunt_line_movement.py` | `python -m scripts.platformkit.hunt_line_movement` |
| Knowing the score improves on my own fixed pregame forecast in four sports (not a market comparison) | `ingame_scoreboard.py`, `proof_<sport>/ingame_accuracy.py` | `python -m scripts.platformkit.ingame_scoreboard --corpus tests/fixtures/proof` |
| The gate REJECTS / DEFERS correctly (the framework refutes, not confirms) | `src/loop/gate.py::evaluate` (read-only) | exercised by per-file tests; see verdict policy in quant-methodology |
| A recalibration ships only on UNANIMOUS proper-score non-regression | `improve/proper_score_gate.py::score_gate` | unanimity gate (Brier+log-loss / CRPS+pinball) |
| A lift replicates across >=2 corpora AND survives the bootstrap p10 tail | `improve/multifold_guard.py`, `improve/seed_stability.py` | replication + multi-seed stability guards |
| The acceptance gate stops on a leak, on a score worse than the saved one, or when there is nothing to score. Being behind the close does not stop it | [run_gate.py](../scripts/platformkit/eval_gate/run_gate.py) (public script; its sample file and one package are private) | `python -m scripts.platformkit.eval_gate.run_gate --golden` |

### Where each check lives

| Technique | Code |
|---|---|
| Expanding-window walk-forward | `eval_gate/walkforward.py`; `src/loop/gate.py::walk_forward_delta` |
| Purge (48h) + embargo (3d) + vintage leak assertion | `eval_gate/walkforward.py` (`assert_vintage`) |
| Cutting off future events and comparing the features (one mid-game cut of one game) | `tests/test_ingame_leak_free.py` |
| Permutation null-shuffle + noise/p0 control | `src/loop/gate.py::null_shuffle_control` |
| Ablation vs full model | `src/loop/gate.py::ablation_vs_full` |
| Benjamini-Hochberg FDR | `src/loop/gate.py::benjamini_hochberg` |
| Cluster-robust Diebold-Mariano | `eval_gate/dm_test.py::diebold_mariano` |
| >=2-corpora replication | `improve/multifold_guard.py::replicated` |
| Multi-seed bootstrap stability (p10 floor) | `improve/seed_stability.py::stable` |
| All-proper-scores unanimity | `improve/proper_score_gate.py::score_gate` |

---

## The proof modules

Leak-guard column shows HOW each stays honest. All modules: never edit `src/` or `kernel/`;
`<= 300 LOC`; calibration/accuracy only, no $ edge claimed.

### Consolidated scoreboards (run these first)

| Module | Claim it backs | Leak guard | Runtime | Reproduce |
|---|---|---|---|---|
| `scripts/platformkit/beat_the_close_scoreboard.py` | All 6 pregame rows: our model vs devigged close | Delegates to the per-market harnesses below (each leak-free) | fast (fixture) / heavy (real) | `python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof` |
| `scripts/platformkit/ingame_scoreboard.py` | All in-game rows: conditional vs static | Delegates to the per-sport in-game harnesses (each leak-free) | fast (fixture) / heavy (real) | `python -m scripts.platformkit.ingame_scoreboard --corpus tests/fixtures/proof` |
| `scripts/platformkit/edge_hunt_scoreboard.py` | Market efficient / every candidate pregame edge rejected across >=2 corpora (the consolidated REJECT table + the H1/H2 sign-flip self-audit) | Recorded canonical table; `--live` re-runs the real `edge_hunt_schedule` harness (leak-free) and falls back to VALIDATION_PENDING + recorded with no corpus | fast (recorded) / heavy (`--live` real) | `python -m scripts.platformkit.edge_hunt_scoreboard` |

### Market-efficiency / edge-hunt (the self-audit -- every candidate REJECTED)

| Module | Claim it backs | Leak guard | Runtime | Reproduce |
|---|---|---|---|---|
| `scripts/platformkit/edge_hunt_schedule.py` | NBA schedule/fatigue signals (b2b / 3-in-4 / rest / travel / altitude / HCA) all REJECT vs the devigged close; full-sample lifts SIGN-FLIP across H1/H2 = overfit signature | Schedule facts are deterministic from the released calendar -> known LONG before any line move -> the whole scored sample is confirmed-before by construction; walk-forward + purge + embargo; H1/H2 independent sub-corpora; clustered DM | heavy (real NBA data) | `python -m scripts.platformkit.edge_hunt_schedule` |
| `scripts/platformkit/hunt_line_movement.py` | open->close CLV exists as a MARKET phenomenon (close sharper than open) but a leak-free open-time model has ~0 corr with the move -> CLV-capture REJECT (NL/AL sign disagree) | Open precedes close (leak-free by snapshot order); the result is never used in the CLV quantity; walk-forward logistic on as-of features; >=2 corpora (MLB NL/AL + soccer) | heavy (real MLB + soccer corpora) | `python -m scripts.platformkit.hunt_line_movement` |

### NBA

| Module | Claim it backs | Leak guard | Runtime | Reproduce |
|---|---|---|---|---|
| `proof_nba/ml_accuracy.py` | NBA moneyline MATCHES_CLOSE, sample too small to separate (Brier 0.1735 vs 0.1672) | MOV Elo updated AFTER each game snapshot; close is comparison forecaster only, never a model input | heavy | `python -m scripts.platformkit.proof_nba.ml_accuracy` |
| `proof_nba/asof_box_accuracy.py` | NBA totals RMSE-vs-close (a BEHIND row; cause not isolated) | EW points-for/against snapshot-before-update; close used only as comparison | heavy | `python -m scripts.platformkit.proof_nba.asof_box_accuracy` |
| `proof_nba/totals_calibration.py` | NBA O/U totals calibration (ECE/Brier + Gaussian sigma) | Walk-forward EW model, snapshot-before-update; sigma fit on 1st half, applied to 2nd | heavy | `python -m scripts.platformkit.proof_nba.totals_calibration` |
| `proof_nba/totals_with_availability.py` | Tests whether AVAILABILITY closes the totals gap (freshness attribution) | Uses only WHO is a pre-game-known 0-min scratch + their PRIOR ppg; strict 0-min filter excludes in-game injuries | heavy | `python -m scripts.platformkit.proof_nba.totals_with_availability` |
| `proof_nba/ingame_accuracy.py` | NBA during the game (first run 0.209 -> 0.159, not reproduced; stricter re-run 0.219 -> 0.163) + ECE recal | Mid-game state at end Q1/Q2/Q3; later quarters never seen; recalibrator fit on TRAIN games only | heavy (real data only) | `python -m scripts.platformkit.proof_nba.ingame_accuracy` |
| `proof_basketball_nba/run_proof.py` | NBA adapter calibration + structure (V1 report) | Walk-forward; F5 import-isolation (zero other-sport / src.data) | heavy | `python -m scripts.platformkit.proof_basketball_nba.run_proof --corpus data/domains/basketball_nba` |

Supporting NBA totals studies (calibration / ablation, all leak-free walk-forward):
`proof_nba/totals_ensemble.py`, `proof_nba/totals_pace_efficiency.py`,
`proof_nba/totals_with_rest.py`, `proof_nba/totals_with_availability.py`,
`proof_nba/fusion_nba.py`.

### MLB

| Module | Claim it backs | Leak guard | Runtime | Reproduce |
|---|---|---|---|---|
| `proof_mlb/beat_the_close_ml.py` | MLB moneyline TRAILS_CLOSE (Brier 0.2429 vs 0.2390; 2026-09-24 recompute, CI excludes 0) | Walk-forward MOV-Elo updates AFTER snapshot; held-out 2nd half; close is comparison only | heavy | `python -m scripts.platformkit.proof_mlb.beat_the_close_ml` |
| `proof_mlb/beat_the_close_total.py` | MLB totals RMSE-vs-close (a BEHIND row; cause not isolated) | Run-rate lambdas snapshot BEFORE result folded in; RMSE on held-out 2nd half | heavy | `python -m scripts.platformkit.proof_mlb.beat_the_close_total` |
| `proof_mlb/ingame_accuracy.py` | MLB during the game (first run 0.241 -> 0.126, not reproduced; stricter re-run 0.249 -> 0.128) | Pregame = walk-forward Elo before update; mid-game = cumulative runs through inning k (innings>k never seen); recal fit on TRAIN only | heavy | `python -m scripts.platformkit.proof_mlb.ingame_accuracy` |
| `proof_mlb/curve_oos.py` | OOS-validates the per-inning run curve (TRAIN 2010-16, VAL 2017-21) | Era-split: curve fit on TRAIN era only; VAL era never touches the fit; RMSE+bias never MAE | heavy | `python -m scripts.platformkit.proof_mlb.curve_oos` |
| `proof_mlb/ingame_tto.py` | Tests times-through-order / bullpen lambda decay (in-game sharpening) | Era-split OOS (fit 2010-16, validate 2017-21); innings>checkpoint never seen; RMSE+bias | heavy | `python -m scripts.platformkit.proof_mlb.ingame_tto` |
| `proof_mlb/run_proof.py` | MLB gate honesty (>=2 corpora NL+AL; rest/streak/h2h all REJECT) | F5 import-isolation; REJECT is the success criterion | heavy | `python -m scripts.platformkit.proof_mlb.run_proof --corpus data/domains/mlb` |

### Soccer

| Module | Claim it backs | Leak guard | Runtime | Reproduce |
|---|---|---|---|---|
| `proof_soccer/beat_the_close_ou.py` | Soccer O/U-2.5 TRAILS_CLOSE (Brier 0.2465 vs 0.2390; 2026-09-24 recompute, CI excludes 0) | EW Poisson ratings emit strictly pre-match snapshot; pooled Platt fit on 1st half, applied to 2nd; close is comparison only | heavy | `python -m scripts.platformkit.proof_soccer.beat_the_close_ou` |
| `proof_soccer/beat_the_close_1x2.py` | 1X2 beat-close (honest DATA NULL: corpus is O/U-2.5-only, no 1X2 close to devig) | Walk-forward lambdas/rho strictly pre-match; returns ok=False with the data explanation (a documented null, not a failure) | heavy | `python -m scripts.platformkit.proof_soccer.beat_the_close_1x2` |
| `proof_soccer/ingame_ht_accuracy.py` | Soccer in-game WIN (1X2 0.626 -> 0.502; O/U-2.5 0.264 -> 0.176) | Halftime score = leak-free minute-45 state; full-time result is the future outcome; held-out split | heavy | `python -m scripts.platformkit.proof_soccer.ingame_ht_accuracy` |
| `proof_soccer/division_calibration.py` | Per-division O/U-2.5 recalibration (ECE improvement, not edge) | Walk-forward leak-free engine; per-division recalibrators fit on earlier split, evaluated on held-out later split | heavy | `python -m scripts.platformkit.proof_soccer.division_calibration` |
| `proof_soccer/run_proof.py` | Soccer gate honesty (rest/totals-form/h2h all REJECT) | Walk-forward; REJECT is the success criterion; devigged Pinnacle expected to beat the model | heavy | `python -m scripts.platformkit.proof_soccer.run_proof --corpus data/domains/soccer` |

### Tennis

| Module | Claim it backs | Leak guard | Runtime | Reproduce |
|---|---|---|---|---|
| `proof_tennis/beat_the_close_ml.py` | ATP match-win BEHIND (Brier 0.2177 vs 0.2028) | NEVER uses winner-order; predicts P(p1 wins) on the SYMMETRIC p1_id<p2_id ordering; Elo walk-forward; Platt on strictly-prior rows; close is comparison only | heavy | `python -m scripts.platformkit.proof_tennis.beat_the_close_ml` |
| `proof_tennis/ingame_accuracy.py` | Tennis in-game WIN (0.219 -> 0.151 Brier) | State = within-match ROLE fixed by the SET RESULT (set-1 leader), NOT the match outcome; label = match winner (the future); Elo walk-forward | heavy | `python -m scripts.platformkit.proof_tennis.ingame_accuracy` |
| `proof_tennis/ingame_bo5.py` | Best-of-5 (Grand Slam) in-game coverage extension | Same set-result-role / match-outcome-label pattern; no later-set info enters an earlier checkpoint; Elo walk-forward | heavy | `python -m scripts.platformkit.proof_tennis.ingame_bo5` |
| `proof_tennis/ingame_calib.py` | In-game ECE + leak-free TRAIN/EVAL recalibrator | Held-out preds split chronologically; recalibrator fit on TRAIN half only, applied to EVAL, never refit on eval | heavy | `python -m scripts.platformkit.proof_tennis.ingame_calib` |
| `proof_tennis/wta_recal.py` | WTA-native calibration gate-test (thin-prior hypothesis) | WTA-native walk-forward Elo + walk-forward Platt; min-prior-match filter on eval | heavy | `python -m scripts.platformkit.proof_tennis.wta_recal` |
| `proof_tennis/wta_recal_temp_iso.py` | WTA temperature + isotonic recal (over-confidence fix; honest persistent-FAIL allowed) | Temperature / isotonic fit on strictly-prior rows; ECE reported per eval window | heavy | `python -m scripts.platformkit.proof_tennis.wta_recal_temp_iso` |
| `proof_tennis/wta_temp_live.py` | WTA live temperature recalibrator (T=1.36; holdout ECE 0.045 -> 0.019) | Temperature fit on holdout-respecting split; calibration win, not a market row | heavy | `python -m scripts.platformkit.proof_tennis.wta_temp_live` |
| `proof_tennis/run_proof.py` | Tennis gate honesty (fatigue/surface/h2h all REJECT) | Walk-forward; REJECT is the success criterion; devigged Pinnacle expected to beat the Elo | heavy | `python -m scripts.platformkit.proof_tennis.run_proof --corpus data/domains/tennis` |

### Shared / cross-sport infrastructure

| Module | Role |
|---|---|
| `proof_common/runner.py`, `proof_common/spec.py`, `proof_common/paper.py` | V1/V2/V3/V4 proof scaffold reused by every sport's `run_proof.py` |
| `proof_common/equivalence_check.py` | Byte-identical / equivalence verification |
| `proof_<sport>/gate_test_asof.py` | As-of (leak-free snapshot) gate tests per sport |
| `proof_<sport>/fusion_<sport>.py` | Fusion (pregame prior + realized state) studies per sport |
| `proof_tennis/kernel_manifest.py` | Sport-blind kernel import-isolation manifest |

---

## How later information is kept out

These are the rules each program is written to follow. The soccer run broke the first one for matches on the same day.

- **Snapshot-before-update / walk-forward.** Ratings (Elo, EW Poisson, run-rate lambdas)
  emit a strictly pre-event snapshot; the result is folded in only AFTER. No feature can see
  its own outcome.
- **The close is a comparison forecaster, never a model input.** The devigged closing line is
  read only to score against; it never enters the model.
- **Held-out OOS evaluation.** Pregame proofs warm up on the first chronological half and
  score the held-out second half. MLB curve / TTO use an era split (fit 2010-16, validate
  2017-21). Recalibrators are fit on a TRAIN split only and applied to held-out -- never
  refit on the eval set.
- **In-game state is reconstructed leak-free.** Later quarters / innings / sets are never read
  at an earlier checkpoint. Tennis avoids winner-ordering by framing the state as a set-result
  ROLE and the label as the (future) match outcome.
- **Point forecasts graded RMSE + signed bias, never MAE** (MAE rewards shrink-to-median
  artifacts).
- **Import-isolation (F5).** Each sport's `run_proof.py` imports zero other-sport domain code
  and zero `src.data` / `src.sim` / `src.tracking` / `src.pipeline`, so each adapter stands
  on its own.

---

## How to read the verdicts

- **MATCHES_CLOSE** means that the interval includes zero. That can be agreement or simply too little data. On NBA winner
  it is too little data.
- **BEHIND** rows trail the close. The private availability study tests one possible cause (players ruled out). The
  causes together were not isolated.
- **During the game**, better than my own fixed forecast is not better than the market. On 177 cleaned MLB games the model
  was behind the live price ([paired test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).
- **Withdrawn figures** are listed with their causes in [the packet, section 4](JOB_EVIDENCE_PACKET.md) and in
  [known limitations](KNOWN_LIMITATIONS.md).

---

**Sibling docs:** [quant-methodology](quant-methodology.md) (validation toolkit + gate logic) -
[backtest-methodology](backtest-methodology.md) - [MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md) -
[CALIBRATION_RECORD](CALIBRATION_RECORD.md) - [CEILING](CEILING.md) -
[KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) - [JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md) -
[full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
