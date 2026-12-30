# Reliability diagram and Murphy Brier decomposition: a worked example on a withdrawn corpus

> **Status:** kept as a worked example of the method, checked 2026-12-30; its figures come from a withdrawn data set and are not current. For current values see [CALIBRATION_RECORD.md](CALIBRATION_RECORD.md).

> **READ-ONLY calibration artifact + methodology demo.** Computed over already-settled (predicted probability, binary outcome) pairs. No model is trained, loaded, or re-predicted here; this only re-scores outcomes that are already final. `edge_claimed = False` -- this is forecaster calibration, not a dollar/ROI/edge claim. On these same 78,986 rows the live market price scores better than the model: Brier 0.2067 against 0.2377, verdict BEHIND ([Gate A-0](evidence/ingame/GATE_A0_2026-09-14.md)).

> **What this diagram is (read this first).** The rows below are the in-game model's probabilities from the joined MLB tick corpus, the same rows that [Gate A-0](evidence/ingame/GATE_A0_2026-09-14.md) scores as the in-game model. The large gaps are that model's calibration error on this corpus. An earlier version of this page called the rows a static pregame baseline that a later step corrects; that was wrong. The 0.241 -> 0.126 result in [INGAME_PROOF.md](INGAME_PROOF.md) is a separate test, scored after innings 3, 5 and 7, and does not describe these rows. This page demonstrates the reliability and decomposition tool (`scripts/platformkit/calibration_diagram.py`, private repository).

**Data it ran on:** local MLB in-game settlement join (`data/cache/ingame_grade_joined/mlb/*.jsonl`, gitignored -- absent from a fresh clone), each row = model_prob vs realized outcome, `edge_claimed=False`. No committed per-observation win-prob walk-forward arrays exist yet (`results/winprob_walk_forward_results.json` holds only 3-fold summary scalars), so this worked example runs on the settled tick corpus; the tool retargets to any `(p, y)` jsonl via `--input` the moment conditional per-obs arrays are committed.

**N = 78,986 observations** across 227 settled game files; base rate (outcome mean) = 0.4563.

> **Withdrawn revision 1 corpus.** These rows predate the 2026-09 join-integrity re-segmentation, which cut the corpus from 78,986 to 27,351 ticks. On the segmented corpus the MLB model reliability is 0.005619 and the resolution is 0.087187 ([mlb-ingame-regeneration.json](../webapp/public/data/audits/mlb-ingame-regeneration.json)). The figures on this page show the tool, not a current measurement.

---

## Reliability table (10 equal-width bins)

| bin | n | mean predicted p | empirical freq | gap (p - freq) |
|---|---:|---:|---:|---:|
| [0.0, 0.1) | 5,127 | 0.0512 | 0.2331 | -0.1819 |
| [0.1, 0.2) | 4,495 | 0.1588 | 0.2525 | -0.0937 |
| [0.2, 0.3) | 4,708 | 0.2453 | 0.3031 | -0.0578 |
| [0.3, 0.4) | 7,071 | 0.3611 | 0.2826 | +0.0785 |
| [0.4, 0.5) | 14,736 | 0.4568 | 0.3916 | +0.0653 |
| [0.5, 0.6) | 17,652 | 0.5436 | 0.4619 | +0.0818 |
| [0.6, 0.7) | 9,214 | 0.6456 | 0.5745 | +0.0711 |
| [0.7, 0.8) | 5,364 | 0.7480 | 0.6743 | +0.0737 |
| [0.8, 0.9) | 5,866 | 0.8473 | 0.7335 | +0.1138 |
| [0.9, 1.0) | 4,753 | 0.9541 | 0.6632 | +0.2909 |

- **ECE** (n-weighted mean |gap|) = **0.0973**
- **MCE** (worst-bin |gap|) = **0.2909**

## ASCII reliability chart

```
  bin        pred|emp    0                                   1
  [0.0,0.1)   0.05|0.23  |  P      E                               |
  [0.1,0.2)   0.16|0.25  |      P   E                              |
  [0.2,0.3)   0.25|0.30  |          P E                            |
  [0.3,0.4)   0.36|0.28  |           E  P                          |
  [0.4,0.5)   0.46|0.39  |                E P                      |
  [0.5,0.6)   0.54|0.46  |                  E   P                  |
  [0.6,0.7)   0.65|0.57  |                       E  P              |
  [0.7,0.8)   0.75|0.67  |                           E  P          |
  [0.8,0.9)   0.85|0.73  |                             E    P      |
  [0.9,1.0)   0.95|0.66  |                           E          P  |
  (P=predicted  E=empirical  X=coincide;  horizontal P-E distance = calibration gap)
```

![reliability diagram](assets/calibration_diagram.png)

## Murphy 3-component Brier decomposition

Brier = **Reliability - Resolution + Uncertainty** (Murphy 1973). Lower reliability is better (calibration error); higher resolution is better (discrimination); uncertainty is the irreducible base-rate term.

| component | value | meaning |
|---|---:|---|
| Reliability (REL) | 0.012701 | calibration error -- lower better |
| Resolution (RES)  | 0.023628 | discrimination -- higher better |
| Uncertainty (UNC) | 0.248092 | base-rate variance (irreducible) |

**Identity check (exact):**
```
REL - RES + UNC = 0.012701 - 0.023628 + 0.248092
                = 0.237166   (Brier of the binned forecast)
raw Brier         = 0.237684
binning gap       = +0.000518  (raw - binned; discretization only)
```
The three components sum to the binned Brier exactly (verified to 1e-9 in the self-check); the raw continuous Brier differs only by the small binning-discretization gap shown above.

---
*Generated by `scripts/platformkit/calibration_diagram.py --self-check` then default build. No dollar/edge/ROI figure appears here; calibration only.*
