# Quant Methodology

> **Status:** methods reference, written 2026-04 to 2026-06 and checked 2026-12-30. The methods are current; numbers marked "development figure" have no saved result file. Results are in [scoreboard.md](scoreboard.md).

**On this page:** [Walk-Forward Validation and Season Purge](#walk-forward-validation-and-season-purge) - [Shin Devig](#shin-devig) - [Fractional Kelly Criterion](#fractional-kelly-criterion) - [Correlation Shrinkage (Ledoit-Wolf)](#correlation-shrinkage-ledoit-wolf) - [Conformal Prediction Intervals](#conformal-prediction-intervals) - [Calibration](#calibration) - [Signal Research Methodology (reference)](#signal-research-methodology-reference) - [The Validation Toolkit -- each technique, what it catches, how it is implemented](#the-validation-toolkit----each-technique-what-it-catches-how-it-is-implemented) - [The honest gatekeeper -- SHIP / VARIANCE_ONLY / DEFER / REJECT](#the-honest-gatekeeper----ship--variance_only--defer--reject) - [References](#references)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

This document covers the statistical and financial engineering choices in CourtVision's
prediction and sizing stack. Four parts of it run on a public clone: the
[walk-forward split](../scripts/platformkit/eval_gate/walkforward.py), the
[Shin solver](../scripts/platformkit/eval_gate/shin.py), the
[clustered comparison test](../scripts/platformkit/eval_gate/dm_test.py) and the
[gate runner](../scripts/platformkit/eval_gate/run_gate.py). See also: [docs/backtest-methodology.md](backtest-methodology.md)
for harness implementation detail.

---

## Walk-Forward Validation and Season Purge

### Why K-fold is wrong on time-series data

K-fold cross-validation shuffles observations before splitting, so a fold's test set
can contain games from dates earlier than its training set. On sports data this creates
two leakage paths:

1. **Autocorrelation leakage.** A player's rolling-window features on game N partially
   reflect game N+3 if N+3 is in the training fold. The model learns to fit on future
   information disguised as past features.

2. **Season-level distribution shift.** Market efficiency, ruleset, team composition,
   and player development all drift within a season. K-fold mixes these distributions
   in a way that inflates in-sample R² and underestimates out-of-season degradation.

CourtVision enforces a strict temporal split: train on `game_date < t`, evaluate on
`game_date ≥ t`. The walk-forward harness is in
src/prediction/prop_backtester.py *(private repository)*.

### Season-purge window

Even with a clean train/test date split, neighbouring games are not independent: a player's
game N and game N+1 share most of their rolling-window inputs, the same opponent run and the same
injuries. Training on game N and testing on game N+1 uses no future information, but it can make a
score look better than it would be further away in time.

The purge window drops any game from the same team played within 48 hours of a test
game. It is a conservative guard. Development figures recorded in spring 2026, with no saved result
file: about 8% fewer training rows, and a change of about 0.03 in R² on the points model.

### Phase 14.5 temporal CV split

The Phase 14.5 retune enforces the explicit temporal split:
- Train: 2022-23 + 2023-24 seasons
- Validation: 2024-25 first half (for hyperparameter selection)
- Test: 2024-25 second half (held out until final evaluation)

Target at the time: train/holdout gap < 0.08 on all seven prop models. The gap recorded before the
retune was about 0.13 on pts (development figure).

---

## Shin Devig

### The favourite-longshot bias problem

The favourite-longshot bias is a pattern found in many betting markets: the quoted price of a longshot
implies too high a probability. A true 100:1 shot offered at 60:1 is an example. More of the
bookmaker's margin sits on the longshot than on the favourite.

Simple proportional devig (divide by the sum of implied probabilities) removes vig in
proportion to each price and under-corrects on the longshot side, overstating true longshot
probability and understating favourite probability.

### Shin's method

Shin (1992) models the book as setting prices to break even against a fraction *z* of
informed bettors who know the true outcome. The insider model implies a specific
closed-form relationship between quoted odds and true probability:

$$p_i = \frac{\sqrt{z^2 + 4(1 - z)\,p_{\text{obs},i}^2 / B} - z}{2(1 - z)}, \qquad B = \sum_j p_{\text{obs},j}$$

where *p_obs* is the implied probability of the quoted price and *z* is the single-parameter
insider fraction, found by bisection so that the fair probabilities sum to one:

$$\sum_i p_i = 1$$

A runnable version is in [shin.py](../scripts/platformkit/eval_gate/shin.py). At -110 / -110 it gives
*z* = 0.048; a wider margin gives a larger *z*. (Earlier text gave 0.02 to 0.04 for NBA totals and over 0.06 for
thin alternate lines; no saved measurement backs those.) On a two-way market priced near even, Shin and the simple
proportional method differ by very little: at -115 / -105 they give 0.5113 and 0.5108. The choice
matters on lopsided prices.

**Why Pinnacle.** Pinnacle's low-vig, sharp-money model means its lines reflect more
informed-bettor signal than recreational books. Devigging Pinnacle is as close to a
market-consensus true probability as publicly available data affords. Implementation:
src/prediction/betting_edge.py *(private repository)*.

---

## Fractional Kelly Criterion

### Kelly criterion

Kelly (1956) derived the bet fraction that maximises long-run log-wealth growth.
For a binary bet with true win probability *p* and net odds *b* (decimal odds minus 1):

$$f^* = \frac{bp - q}{b} = p - \frac{q}{b}$$

where *q* = 1 − *p*. Betting more than *f\** increases variance without increasing
expected log-growth; betting less sacrifices growth rate.

### Why fraction, not full Kelly

Full Kelly requires exact knowledge of *p* and *b*. In practice, *p* is a model
estimate with uncertainty. When the supposed advantage is small, an error of two points in *p* can put the
stake above twice the true Kelly fraction, and beyond that point long-run growth is negative.

Fractional Kelly — scaling by *k* ∈ (0, 1) — reduces ruin probability at the cost of
sub-optimal log-growth rate. The relationship is:

$$g(k) \approx (2k - k^2)\, g^*(1)$$

where *g\*(1)* is the full Kelly log-growth rate (small-edge approximation). At *k* = 0.25
the stake keeps about 44% of the maximum log-growth rate and gives up about 56%, in exchange
for a lower risk of ruin when *p* is mis-estimated. This is the operating point for new markets.

**In the code:** *k* = 0.25 with a 4% cap per bet. A step up to *k* = 0.5 after 50 observations was
planned and is not used. All stakes are paper units; no real money has been placed. Implemented in
src/prediction/betting_portfolio.py *(private repository)*.

---

## Correlation Shrinkage (Ledoit-Wolf)

### Problem: sample covariance on small N

The 7×7 prop residual covariance matrix (pts, reb, ast, fg3m, tov, blk, stl) estimated
from N=80 games has 28 distinct entries (21 off-diagonal) but only ~80 observations. Sample
covariance is unbiased but has high variance: eigenvalues of the sample matrix are
dispersed far wider than the true eigenvalues. A naive QP optimizer treating the sample
matrix as exact will over-concentrate on spurious high-correlation pairs and
under-diversify on real low-correlation pairs.

The specific issue: pts/reb are correlated through shared minute-driven variance.
Their sample correlation on a small window is often ρ ≈ 0.55–0.70 — too high for
independent sizing to be safe. On so few games much of that estimate may be noise.

### Ledoit-Wolf estimator

The Ledoit-Wolf (2004) estimator shrinks the sample covariance toward a scaled
identity matrix using an analytically optimal shrinkage intensity *α*:

$$\hat{\Sigma} = (1 - \alpha)\,\Sigma_{\text{sample}} + \alpha \cdot \mu I, \qquad \mu = \frac{\mathrm{tr}(\Sigma_{\text{sample}})}{n}$$

*α* is chosen to minimise the expected Frobenius norm of the estimation error. The
`sklearn.covariance.LedoitWolf` estimator computes the optimal *α* analytically — it
is a single call and requires no hyperparameter tuning.

**State.** The optimizer script exists in the private repository
(`scripts/team_system/portfolio_optimizer.py`). The residual matrix it needs is listed as unpopulated in
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md), so today's sizing treats bets as independent. An earlier
version of this page gave a 20 to 40% cut in over-staking on simulated matrices; that is a development figure.

---

## Conformal Prediction Intervals

### Motivation

Point estimates from XGBoost prop models do not come with calibrated uncertainty bounds.
Bootstrapped confidence intervals require multiple model fits and are expensive to
compute per-game. Conformal prediction provides a distribution-free coverage guarantee
without distributional assumptions.

### Split conformal method

The split conformal procedure:
1. Reserve a calibration set (games disjoint from the training fold, chronologically later).
2. Compute residuals *r_i* = |y_i − ŷ_i| on the calibration set.
3. For a new prediction ŷ, the (1 − α) prediction interval is:

$$[\hat{y} - q_{1-\alpha},\; \hat{y} + q_{1-\alpha}]$$

where *q_{1-α}* is the (1 − α)(1 + 1/n)-th quantile of the calibration residuals.

**Coverage guarantee.** For exchangeable data, this interval contains the true value
with probability at least (1 − α), regardless of model misspecification. Games are
ordered in time, so exchangeability is an assumption here, not a given; if it fails, the
guarantee does not hold.

**Current implementation:** src/prediction/conformal_props.py *(private repository)*.
The plan was to tag each paper bet with its point estimate and its 80% and 95% limits.

---

## Calibration

### Global isotonic calibration

Isotonic regression post-processes model output probabilities to correct systematic
over- or under-confidence. Fit on held-out data, it forces the calibrated probability
curve to be monotone in the raw model score, which is the minimum constraint that
well-behaved probability estimates should satisfy.

**Current implementation:** Global per-stat calibrator in
src/prediction/segment_calibrator.py *(private repository)*.
Public reliability curves for four sports are in
[evidence/calibration/](evidence/calibration/README.md).

### Cohort-segmented calibration (Phase 14.8)

The global calibrator conflates systematically different game contexts. A star player
at home rested vs a rotation player on a back-to-back exhibit different calibration
curves on the same raw score. Phase 14.8 replaces the 7 global calibrators with
per-segment calibrators across eight segments (`src/prediction/segment_calibrator.py`
SEGMENTS list):

1. Star
2. Role (rotation player)
3. Back-to-back
4. Early season
5. Home
6. Road
7. Post-injury return
8. Post-trade

Fallback to the global calibrator when segment sample size < 50. The target was at most 5%
probability error in any segment; no result against that target is published.

---

## Signal Research Methodology (reference)

CourtVision's gate has tested 60 candidate signal classes; 0 shipped: each was rejected at the gate (verdicts only; the per-signal statistics were not archived, so the family-wide test cannot be computed) ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 4). The techniques below are reference material for signal research, not a list of what is implemented:

| Technique | Purpose | Reference |
|-----------|---------|-----------|
| **Deflated Sharpe Ratio** | Correct Sharpe for multiple testing and selection bias | López de Prado (2018) |
| **Purged k-fold CV** | Eliminate leakage in time-series by purging training samples near test boundary | López de Prado (2018) |
| **Triple-barrier labeling** | Label outcomes by time, profit take, or stop loss — not arbitrary horizon | López de Prado (2018) |
| **Meta-labeling** | Secondary model decides whether to bet (size), primary model decides direction | López de Prado (2018) |
| **Signal information ratio** | IR = mean return / std(return); gate: IR > 0.5 before promotion | Standard quant |
| **Signal retirement** | Systematic deprecation when IR drops below threshold for N consecutive periods | Signal-based arch |
| **Factor decomposition** | Attribute P&L to CV / context / market factors; detect factor crowding | PCA on residuals |
| **CVaR risk management** | Tail-risk-aware Kelly sizing (Conditional Value at Risk) | Rockafellar & Uryasev |
| **Online portfolio selection** | Dynamic weight updates without full retrain | Cover (1991) |

My longer notes on these are private.

---

## The Validation Toolkit -- each technique, what it catches, how it is implemented

Each test, the error it catches, and the file that runs it. Moved to [quant-methodology-gates.md](quant-methodology-gates.md#the-validation-toolkit----each-technique-what-it-catches-how-it-is-implemented).

## The honest gatekeeper -- SHIP / VARIANCE_ONLY / DEFER / REJECT

The four verdicts a candidate signal can get, and the rules of the regression gate. Moved to [quant-methodology-gates.md](quant-methodology-gates.md#the-honest-gatekeeper----ship--variance_only--defer--reject).

---

## References

- Kelly, J.L. (1956). *A New Interpretation of Information Rate.* Bell System Technical Journal.
- Shin, H.S. (1992). *Prices of State Contingent Claims with Insider Traders, and the
  Favourite-Longshot Bias.* Economic Journal.
- Ledoit, O. & Wolf, M. (2004). *A Well-Conditioned Estimator for Large-Dimensional
  Covariance Matrices.* Journal of Multivariate Analysis.
- Thorp, E.O. (1997). *The Kelly Criterion in Blackjack, Sports Betting, and the Stock Market.*
- López de Prado, M. (2018). *Advances in Financial Machine Learning.* Wiley.
- Shafer, G. & Vovk, V. (2008). *A Tutorial on Conformal Prediction.* Journal of Machine
  Learning Research.
- Cervone, D. et al. (2016). *A Multiresolution Stochastic Process Model for Predicting
  Basketball Possession Outcomes.* JASA.
- Diebold, F.X. & Mariano, R.S. (1995). *Comparing Predictive Accuracy.* Journal of
  Business & Economic Statistics. (The clustered-SE variant is in `eval_gate/dm_test.py`.)
- Benjamini, Y. & Hochberg, Y. (1995). *Controlling the False Discovery Rate.* JRSS-B.

**Sibling docs:** [backtest-methodology](backtest-methodology.md) (harness construction) -
[PROOFS](PROOFS.md) (claim -> proof index) - [MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md)
(the efficiency result) - [CALIBRATION_RECORD](CALIBRATION_RECORD.md) (per-sport audit) -
[CEILING](CEILING.md) (realistic bounds) - [KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) -
[full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
