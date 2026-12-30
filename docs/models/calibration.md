# Probability Calibration — Making the Distributions Trustworthy

> **Status:** NBA method page of spring 2026, corrected 2026-12-30. The newer page for all sports is [calibration-and-validation.md](calibration-and-validation.md). The measured results are in the next section; the 29-game table further down is a development figure.

**On this page:** [What has been measured (four sports)](#what-has-been-measured-four-sports) - [Why Calibration Matters](#why-calibration-matters) - [The Calibration Framework](#the-calibration-framework) - [Measuring Calibration: Expected Calibration Error (ECE)](#measuring-calibration-expected-calibration-error-ece) - [Reliability Diagrams](#reliability-diagrams) - [The Shin Devig Method (for betting edge computation)](#the-shin-devig-method-for-betting-edge-computation) - [The Full Calibration Pipeline (deep dive)](#the-full-calibration-pipeline-deep-dive) - [Calibration Requirements by Model Tier](#calibration-requirements-by-model-tier) - [Blockers and Next Steps (as listed in spring 2026)](#blockers-and-next-steps-as-listed-in-spring-2026)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

*Probability calibration — Platt scaling, isotonic regression, ECE targets, Shin devig.*

---

## What has been measured (four sports)

Expected calibration error (ECE) is the average gap between the stated probability and how often the event happened. Zero
is best. These are pregame win or over/under forecasts, recalibrated on earlier games only.

| Sport | Forecasts scored | ECE before | ECE after recalibration | First version of "after", superseded |
|---|---:|---:|---:|---:|
| NBA | 1,814 | 0.0533 | 0.0222 | 0.0248 |
| MLB | 39,162 | 0.0059 | 0.0097 | 0.0081 |
| Soccer | 25,834 | 0.1069 | 0.0092 | 0.0093 |
| Tennis | 41,886 | 0.0387 | 0.0169 | 0.0084 |

Recalibration helped in NBA, soccer and tennis and made MLB, which was already close, slightly worse. The first version set its
confidence groups from the whole sample; the clean rerun sets them from earlier games only, and the tennis figure doubled. A small
ECE does not mean a sharp forecast, and nothing in this table is compared with a market price.
Source: [clean rerun of 2026-09-04](../evidence/harness/S212_regime_key_clean_rerun_2026-09-04.md). Curves with every bin:
[evidence/calibration/](../evidence/calibration/README.md).

---

## Why Calibration Matters

An uncalibrated model that says "P(pts > 27.5) = 0.62" might be systematically overconfident — events it assigns 62% probability to might actually happen only 52% of the time. Betting decisions built on miscalibrated probabilities are built on sand. The Kelly sizer, the edge calculation, the portfolio optimizer — all assume the probabilities are real.

Calibration is not optional. It is the prerequisite for treating model output as probability estimates rather than ordinal rankings.

---

## The Calibration Framework

The system uses a two-stage calibration approach:

### Stage 1: Platt Scaling (per-model)

After training each XGBoost model, fit a logistic regression on the model's raw output to the actual outcomes:

```python
from sklearn.linear_model import LogisticRegression

# Raw model outputs vs actual outcomes on calibration set
platt_cal = LogisticRegression()
platt_cal.fit(raw_probs.reshape(-1, 1), actual_outcomes)

# Calibrated probability
calibrated_prob = platt_cal.predict_proba(raw_prob)[:, 1]
```

Platt scaling assumes the calibration curve is sigmoid-shaped, which is appropriate for XGBoost outputs that are already monotonically related to probability.

### Stage 2: Isotonic Regression (when Platt is insufficient)

When the calibration curve is not sigmoid-shaped (common for low-volume prop types like blk and stl), isotonic regression is more appropriate:

```python
from sklearn.isotonic import IsotonicRegression

iso_cal = IsotonicRegression(out_of_bounds='clip')
iso_cal.fit(raw_probs, actual_outcomes)
calibrated_prob = iso_cal.predict(raw_prob)
```

Isotonic regression is more flexible but requires more data. Use it for Tier 1 models (high data volume); use Platt for Tier 3–4 (limited CV sample).

### Implementation

`src/prediction/prop_model_stack.py` *(private repository)* — `CalibrationLayer`

```python
class CalibrationLayer:
    def __init__(self, method='isotonic'):
        self.method = method
        self.calibrators = {}  # prop_type -> fitted calibrator
    
    def win_prob(self, prop_type: str, raw_prob: float) -> float:
        """Returns calibrated probability for a given prop type."""
        if prop_type not in self.calibrators:
            return raw_prob  # fallback: no calibration for this type
        return float(self.calibrators[prop_type].predict([[raw_prob]])[0])
    
    def train_win_prob(self, prop_type: str, raw_probs, actuals):
        """Train calibration for a prop type from residual data."""
        if self.method == 'isotonic':
            cal = IsotonicRegression(out_of_bounds='clip')
        else:
            cal = LogisticRegression()
        cal.fit(raw_probs.reshape(-1, 1), actuals)
        self.calibrators[prop_type] = cal
```

`train_win_prob()` requires `prop_residuals.json`, which needs to be regenerated from the 80-game holdout.

---

## Measuring Calibration: Expected Calibration Error (ECE)

ECE measures the average gap between predicted probability and empirical frequency across probability bins:

```
ECE = Σ_b (N_b/N) × |accuracy_b - confidence_b|
```

Where bins group predictions by predicted probability (e.g., 10 bins of 10% width), `accuracy_b` is the empirical frequency in that bin, and `confidence_b` is the average predicted probability in that bin.

Lower ECE = better calibrated. Target: ECE < 0.05 across all prop types.

**Development figures, spring 2026 (29 games with video data, 9 of them complete). No saved result file; do not quote them:**

| Prop | ECE | Status | Notes |
|------|-----|--------|-------|
| pts | 0.021 | Well-calibrated | Largest sample; most reliable |
| reb | 0.028 | Acceptable | — |
| ast | 0.024 | Acceptable | — |
| fg3m | 0.035 | Marginal | 3PM variability |
| tov | 0.041 | Needs work | Some overconfidence |
| blk | 0.056 | Needs work | Rare event; sample too small |
| stl | 0.071 | Poor | Same as blk; also R²=0.09 |

---

## Reliability Diagrams

Visualize calibration: predicted probability (x-axis) vs empirical frequency (y-axis). A perfectly calibrated model lies on the diagonal.

```python
from sklearn.calibration import calibration_curve
import matplotlib.pyplot as plt

fig, axes = plt.subplots(2, 4, figsize=(16, 8))
for i, prop_type in enumerate(PROP_TYPES):
    prob_true, prob_pred = calibration_curve(
        y_true=actuals[prop_type],
        y_prob=model_probs[prop_type],
        n_bins=10
    )
    ax = axes[i // 4][i % 4]
    ax.plot(prob_pred, prob_true, 'b-o', label='Model')
    ax.plot([0, 1], [0, 1], 'k--', label='Perfect')
    ax.set_title(f'{prop_type} (ECE={ece[prop_type]:.3f})')
```

The public site draws these diagrams on its [calibration page](https://neeljshah.github.io/court-vision/analytics/calibration/).

---

## The Shin Devig Method (for betting edge computation)

Separate from model calibration — this is for removing the book's vig before computing edge.

The Shin (1992) method estimates an insider-trading probability z and corrects observed probabilities:

```
p_true = (sqrt(z^2 + 4*(1-z)*p_observed^2 / sum) - z) / (2*(1-z))
```

z is solved numerically per market by finding the z that satisfies the market-clearance condition across all outcomes. At -110 / -110, z is about 0.048. A wider margin gives a higher z.

Implementation: `src/prediction/betting_edge.py` *(private repository)*

**Why Shin over the proportional method?** The proportional method divides each probability by their sum. In many markets the longshot carries more of the margin; Shin takes that into account. Near even odds the two agree closely (the example below: 0.5113 against 0.5108).

---

## The Full Calibration Pipeline (deep dive)

The system layers four calibration mechanisms, each chosen for a different
failure mode. None is assumed to help — every layer ships only if it beats the
uncalibrated baseline out-of-fold or on >=2 independent corpora.

### 1. Cross-fitted isotonic on the win-prob blend

The pregame win-probability model (`src/prediction/win_probability.py`) calibrates
the **blended** probability, not each base learner. The procedure:

```
1. Build the NNLS-blended probability p_blend on the validation rows.
2. 5-fold CROSS-FIT an IsotonicRegression: for each fold, fit on the other
   4 folds and predict the held-out fold (out-of-fold predictions only).
3. Measure cross-fitted Brier vs uncalibrated Brier.
4. SHIP the calibrator (refit on all val rows) ONLY IF cal_brier < brier.
```

Cross-fitting is the key honesty move: fitting isotonic on the same rows you then
score makes any monotone calibrator look like an improvement (it can memorize the
empirical frequencies). The out-of-fold measurement removes that optimism, so a
deployed calibrator reflects a *real* gain. In practice the calibrator is often
**not** deployed because a well-trained blend is already close to calibrated.

### 2. Isotonic vs Platt vs temperature - when each is used

| Method | Form | Parameters | Use when |
|--------|------|-----------|----------|
| Platt | `sigma(a*z + b)` | 2 (logistic fit) | Calibration curve is monotone-sigmoid; **low data** (Tier 3-4, segments) |
| Isotonic | nonparametric monotone step fn | ~n_bins | Non-sigmoid / kinked curve; **high data** (Tier 1 props, win-prob blend) |
| Temperature | `softmax(z / T)`, scalar `T` | 1 | Multi-class / logit rescaling where only sharpness (not shape) is off |

The trade-off is bias vs variance: Platt's 2-parameter sigmoid is stable on small
samples but cannot fix a non-sigmoid kink; isotonic fits any monotone shape but
needs enough data per bin or it overfits the calibration set. This is exactly why
the tier table below assigns **isotonic to Tier 1** (high volume) and **Platt to
Tiers 2-5** (limited samples).

### 3. Per-segment Platt calibration

`src/prediction/segment_calibrator.py` (`SegmentCalibrator`) fits a **separate
logistic Platt curve per contextual segment** (e.g. star players, back-to-back
games) — a global calibrator can be well-calibrated on average yet biased inside
a segment. `calibrate(y_proba, segment_name)` returns the segment curve's output,
or the raw probability unchanged if that segment was never fit (safe passthrough).

### 4. Prop over/under win-probability calibration

`prop_model_stack.CalibrationLayer.train_win_prob()` maps the **edge** signal
`edge = pred/line - 1` to `P(actual > line)` via isotonic regression, one model
per stat (`calibration_win_{stat}.joblib`). When unfitted it falls back to a
sigmoid `1 / (1 + exp(-edge/0.15))`, always clamped to `[0.05, 0.95]`. A
`CohortCalibrator` can further condition the probability on minutes/usage/rest
when available, falling back to the global layer otherwise.

### Worked example: Shin devig end-to-end

Given a market of `-115 / -105` (over/under) on a points prop:

```
1. American -> implied:  p_over_imp = 115/215 = 0.5349   p_under_imp = 105/205 = 0.5122
2. Overround:            sum = 1.0471  (4.71% hold to remove)
3. Shin solves z s.t. the z-corrected probs sum to 1:
      p_true = (sqrt(z^2 + 4*(1-z)*p_imp^2 / sum) - z) / (2*(1-z))
   For this market z = 0.0471 -> p_over_fair = 0.5113, p_under_fair = 0.4887.
   (Dividing by the sum gives 0.5108 and 0.4892.)
4. Gap to a model:  if a model says P(over) = 0.55, the gap is 0.55 - 0.511 = +3.9 points.
   A gap is a disagreement, not an advantage: so far the market has been closer.
```

Check step 3 on a public clone (needs NumPy):

```bash
python -c "from scripts.platformkit.eval_gate.shin import shin_devig; print(shin_devig([115/215, 105/205]))"
```

At `-110 / -110`, `z` is 0.048. Implemented from scratch with a numerically stable bisection solver
in `src/prediction/devig.py`, verified against published Shin theory by 7 unit
tests.

> **Honesty rail.** Calibration makes the probabilities *trustworthy*; it does
> not manufacture an edge. No model here scored better than the close
> ([scoreboard.md](../scoreboard.md)). Calibration is the prerequisite for honest
> Kelly sizing, not a profit claim.

---

## Calibration Requirements by Model Tier

| Tier | Calibration method | Minimum sample | Current status |
|------|-------------------|----------------|----------------|
| 1 (API-only, prop models) | Isotonic regression | 500+ bets | Needs prop_residuals.json |
| 2 (shot chart) | Platt scaling | 200+ samples | Partial |
| 2B (lifecycle) | Platt scaling | 100+ samples | Partial |
| 3–4 (CV-enhanced) | Platt scaling | 80 game retrain first | After retrain |
| 5 (NLP) | Platt scaling | Requires NLP pipeline | Future |
| 6 (LSTM) | Full recalibration | Requires 200+ game corpus | Future |

---

## Blockers and Next Steps (as listed in spring 2026)

The 80-game video run did not happen: that pipeline has been paused since 2026-09-17. The steps below were not carried out.

**Primary blocker:** `prop_residuals.json` must be regenerated from the 80-game holdout. This file stores all historical `(model_probability, actual_outcome, game_id, player_id, prop_type)` records used for calibration training.

**After 80-game run completes:**
1. Write and run a `build_residuals` script to regenerate `prop_residuals.json` from tracking output (does not exist yet — not started)
2. Write and run a `calibrate_models` script to fit calibrators from those residuals (does not exist yet — not started)
3. Validate: run calibration_curve on holdout; confirm ECE drops below 0.05 for pts/reb/ast
4. Deploy: update CalibrationLayer in API

**The correlation matrix (corrected 2026-12-30):** this page used to say that the matrix was empty and shrunk with the Ledoit-Wolf method. In the private code
it is filled (2026-06-07) with plain correlations of the seven stats' errors, without shrinkage. It still has no effect, because the bet selector does not
pass the open exposure that the penalty multiplies ([KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md#kelly-correlation-matrix-unpopulated)).

---

*See [model-registry.md](model-registry.md) for which models need calibration. See [validation-methodology.md](../research/validation-methodology.md) for how calibration fits into the overall edge-validation framework.*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](../INDEX.md) - [Home](../../README.md) - [Glossary](../GLOSSARY.md)
