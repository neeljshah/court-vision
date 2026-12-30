# Betting Decision Layer — CourtVision

> **Status:** engineering description, checked 2026-12-30. Paper only: no order has been placed and no forecast here scored better than the closing price. The sizing and closing-line parts are code that exists; neither has a forward result.

**On this page:** [What the market tells us](#what-the-market-tells-us) - [The decision layer](#the-decision-layer-engineering) - [De-vig](#de-vig) - [Kelly sizing](#kelly-criterion-sizing) - [Line-shopping, worked example and closing line value](BETTING_PRICES_AND_CLV.md) (part 2) - [Correlation](#prop-correlation-structure) - [Validation](#walk-forward-validation-architecture) - [Numbers](#canonical-numbers) - [Real-money gate](#the-real-money-gate-human-gated)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

Engineering documentation for the decision layer: how the system converts model
probabilities into bet sizes in units, how it would record closing line value,
and how the forecasts scored against real closing prices.

> **Disclaimer:** This describes engineering methodology for research purposes.
> Sports betting must comply with laws in your jurisdiction. No real money has
> been placed using this system. No profitable edge is claimed.

---

## What the Market Tells Us

The most important result is negative: **no pregame forecast here scored better
than the closing price.** Lower is better, and the closing price has the
bookmaker's margin removed:

| Market | Games scored | Model Brier | Close Brier | Gap (model minus close) | 95% interval | Reading |
|---|---|---|---|---|---|---|
| MLB moneyline | 13,992 | 0.2429 | 0.2390 | +0.0039 | [+0.0028, +0.0051] | the close is better |
| Soccer over/under 2.5 | 7,558 | 0.2465 | 0.2390 | +0.0076 | [+0.0059, +0.0092] | the close is better (provisional) |
| NBA moneyline | 372 | 0.1735 | 0.1672 | +0.0063 | [-0.0042, +0.0168] | too few games to tell |

Source: [DM_RECOMPUTE_2026-09-24.md](evidence/pregame/DM_RECOMPUTE_2026-09-24.md).
The soccer row is provisional: a forecast in that run could use results of matches played earlier the same day. A private diagnostic that removes this still trails the close, and the corrected run is not published yet ([known limitations](KNOWN_LIMITATIONS.md)).
None of the 60 candidate signal classes tested was used
([signal-inventory](signal-inventory.md)).

**Why state a negative result prominently?** Because it required building three
independent grading harnesses to find the grading error in the earlier positive
figure, and because finding it is the whole point. A system that can tell a real edge from a measurement artifact is more
valuable than one that claims profit it cannot substantiate.

### What is NOT claimed

| Retracted claim | Why it fails |
|---|---|
| **+18.38% ROI on 1,535 walk-forward bets** | Market-follow grading artifact. The grader read `devig(over_odds, under_odds)` — the market's own lean — and never read the model. Prices at a flat -110 fiction. Filters tuned in-sample. At real odds the same picks lose about 4%, and the model's own picks lose 2.00% (`gate1_full_analysis.json`, private). Those two losses explain the error; they are not a result for the system. |
| **endQ3 in-play Brier 0.1191** | Two Q4-derived features leaked into the model. Honest leak-free number is ~0.141. |
| **+54% ROI / 78% hit on 55K in-play bets** | Graded against an L5 line proxy, not real closing lines. A model-quality ceiling, not a realized edge. |
| **Assists (AST): ~+4-5% ROI "durable, book-robust edge"** | The result reversed in the playoffs, so the claim was withdrawn on 2026-07-21. A separate test of 2026-06-27 asked another question, whether an assists rate helps a team-win forecast beyond Elo. It did not (Brier delta -1.4e-5, worse; p = 0.78; private run, not in the evidence packet), and it does not explain the prop result. |
| **Real CLV measurement** | No real Pinnacle-close CLV reading exists as of 2026-10-19 (the first was planned for October 2026). |

These retractions are documented at the source-code level in
`docs/JOB_EVIDENCE_PACKET.md`.

---

## The Decision Layer (Engineering)

The decision layer is a sequence of pure, network-free transforms. The system
acts on divergence, not on predictions: a high model number means nothing on
its own, so a paper entry needs a model probability that *differs from the price
on offer*. A difference is not an advantage: in every pregame market tested the
price was the better forecast or could not be told apart. Everything below exists to (a)
measure that divergence honestly, (b) decide whether it clears a bar, and (c)
size it in UNITS (never dollars).

```
Model probability  (calibrated, walk-forward)
       |
De-vig             Shin-strip the book overround -> fair implied prob
       |
Line-shopping      take the BEST bettable price across books for that side
       |
Edge / EV          edge = model_prob - fair market_prob;  EV = p * decimal_odds - 1
       |
Tier floors        EV vs A/B/C floors (+0.01 if the close is a proxy)
       |            below the C floor -> NO BET (this is the common outcome)
Kelly sizing       flat 1u (for CLV) + capped quarter-Kelly u (for bankroll)
       |
CLV record         after close: how does the recorded price compare with it?
```

The reference implementation of the decision step is
`frontend/exec_decision.py::decide_row` (pure, <=300 LOC, no `$` field by
construction). It reuses the vetted Shin devig + EV helpers from
`scripts/platformkit/odds_shop.py` rather than reimplementing them. The worked
math, tier table, and no-bet semantics are in
[docs/decisions.md](decisions.md); the units-only sizing and the paper loop are
in [EXECUTION_GUIDE](EXECUTION_GUIDE.md); the venue routing and account-health
layer are in [architecture/execution-engine](architecture/execution-engine.md).

> **Paper-only, units-only.** `ENABLED=False` / `LIVE_BETTING=0` is enforced in
> code (`bet_selector.py` exits non-zero if `LIVE_BETTING != 0`). Stakes are unit
> counts, never money. Real capital needs all six gates of
> [GO_LIVE_GATES.md](GO_LIVE_GATES.md) and then a human decision -- see the
> Real-Money Gate below. The October 2026 paper series is scored on Brier and log
> loss against the venue's mid price; it holds no closing-line reading.

---

## De-Vig

**Module:** `src/prediction/devig.py`

Converts vigged sportsbook prices to fair implied probabilities. Four methods
are implemented:

| Method | Implementation | Notes |
|---|---|---|
| Proportional | `proportional_devig()` | Simple: divide each prob by the overround. Biased on heavy-favourite markets. |
| Multiplicative | `multiplicative_devig()` | Power-renormalisation via bisection. More balanced. |
| Power | `power_devig()` | n-th root method. Cheap approximation. |
| **Shin (1992)** | `shin_devig()` | **Default.** Insider-trading model via stable bisection solver. Loads the vig asymmetrically onto the longshot, recovering the informed-flow fraction `z`. |

Shin is the theoretically grounded choice: it does not assume vig is split
evenly, so it returns higher probability for the favourite than proportional
on lopsided markets -- which is the direction most retail tools get wrong.

```python
from src.prediction.devig import shin_devig, american_to_prob

# -115 / -105 two-sided market
over_prob  = american_to_prob(-115)   # 0.535
under_prob = american_to_prob(-105)   # 0.512

fair_over, fair_under = shin_devig([over_prob, under_prob])
# fair_over ~= 0.511, fair_under ~= 0.489
# (vig removed asymmetrically)
```

The `POST /api/devig` endpoint defaults to `shin`.

---

## Kelly Criterion Sizing

**Module:** `src/prediction/betting_portfolio.py` -- `kelly_corr()`

If the probability were exactly right, Kelly sizing would give the fraction that
maximises long-run growth. Ours is an estimate, so the system uses a quarter of
it, with hard caps and a drawdown circuit breaker.

**The formula:**

```
p = win probability, d = decimal odds (net payout b = d - 1)
full_kelly = (p * d - 1) / (d - 1)       # 0 or less means no bet

quarter_kelly = full_kelly x 0.25        # KELLY_FRACTION = 0.25
capped_kelly  = min(quarter_kelly, 0.04) # MAX_BET_PCT = 4% of bankroll
```

**Correlation penalty** (`kelly_corr`): the code can shrink stakes for
positively correlated bets from a stored matrix
(`data/models/prop_corr_matrix.json`). **The matrix is filled, but the bet selector does not pass the open exposure, so the penalty has no effect** and the
sizing treats selections as independent
([known limitations](KNOWN_LIMITATIONS.md#kelly-correlation-matrix-unpopulated)).

**Drawdown circuit breaker**: sizing returns no bet when drawdown exceeds
`MAX_DRAWDOWN_PCT = 15%` of the starting bankroll. It needs that starting
balance as an input. The bet selector does not pass one, and the setting that would work it out is off by default, so the stop does not act there.

**Portfolio caps**: the selector allows at most 3 bets per game, and 6% of the bankroll in total when one player has two or more bets. A constant of 20 open bets (`MAX_OPEN_BETS`) exists, but nothing reads it.

Why quarter-Kelly and not full? Full Kelly maximises long-run growth in theory
but produces extreme variance in practice when edge estimates are noisy
(as they always are from a model). By the usual small-advantage approximation, a
quarter of Kelly keeps about 44% of the maximum growth (1 - 0.75 squared) at a
quarter of the swing in bankroll, and only if the probabilities are right.

### Two stakes, both in UNITS

The execution layer emits **two** unit figures per accepted bet, never a dollar
amount (`exec_decision.py`):

| Field | Value | Purpose |
|---|---|---|
| `flat_unit` | `1.0` | Flat-unit stake used for the **closing-line record**: every accepted entry counts once, whatever its size |
| `kelly_units` | capped quarter-Kelly, `min(0.25 * f*, 4.0)` units | Bankroll-growth sizing; `f* = (p*b - (1-p))/b`, `b = decimal_odds - 1` |
| `stake_units` | `flat_unit + kelly_units` | Reported total; **a unit count, not money** |

`kelly_units` is floored at 0 (a non-positive-EV line is never staked) and hard-
capped at 4.0 units so one fat row cannot dominate the slate. The greedy
`betting_portfolio.kelly_corr` path (used by `bet_selector.py`) applies the same
quarter-Kelly fraction with a 4%-of-bankroll cap and the (currently without effect)
correlation penalty above; `exec_decision.py` is the pure units-only restatement of the same math.

---

## Prices, a Worked Example and Closing Line Value

These sections are on their own page: [BETTING_PRICES_AND_CLV.md](BETTING_PRICES_AND_CLV.md).
The short version: a paper entry is priced at the best quote seen, most candidates end as no bet, and no
closing-line reading exists.

---

## Prop Correlation Structure

**Module:** `src/prediction/betting_portfolio.py` -- `kelly_corr()`

Legs of a multi-leg bet are not independent. The simulation in
`src/sim/basketball_sim.py` lets teammates share the same scoring opportunities,
so a negative correlation between them comes from the mechanics rather than from
a hand-tuned matrix. An early build gave about −0.10, against +0.65 (wrong
direction) in the simulator before it; no public file carries the −0.10 estimate.

`sgp_from_sim.py` prices same-game parlays off the joint sample with a
`validate_joint_calibration` harness that checks the joint structure. Its prices
have never been compared with quoted parlays, because no real parlay quotes were
captured. **No SGP edge is claimed.**

---

## Walk-Forward Validation Architecture

Three independent harnesses found the grading error behind the withdrawn
player-prop figure:

1. `scripts/run_gate1_full_analysis.py` -- main walk-forward gate with per-stat splits
2. `scripts/gate1_filtered_vs_vegas.py` -- filtered-subset vs real closing lines
3. `scripts/reconcile_edge_source.py` -- root-cause audit of how the grader reads the model

All three agree that the earlier positive figure came from the grader, not the
model, and that no return survives. The harnesses are in the private repository; the audit methodology is in
`docs/JOB_EVIDENCE_PACKET.md §3`.

Walk-forward protocol: expanding windows, `max_train_date < min_test_date`
asserted per fold, multi-corpus calibration acceptance gate (must beat raw on
>=2 independent corpora before a calibration ships), isotonic calibration on
win-probability inputs.

---

## Canonical Numbers

| Metric | Value | Source |
|---|---|---|
| Pregame forecast against the close | trails on MLB and soccer, unresolved on NBA | table at the top of this page |
| Assists prop claim | withdrawn 2026-07-21 (reversed in the playoffs) | [packet](JOB_EVIDENCE_PACKET.md) section 3 |
| Assists rate in a team-win forecast | rejected (Brier delta -1.4e-5, p=0.78) | private re-test of 2026-06-27 |
| Prop MAE -- PTS | ~4.83 | `scripts/verify_production_mae.py` (20,354-row chronological holdout, 2026-07-20; OOF measurement 4.58/1.90/1.34/0.88 lives in `pregame_oof.parquet`) |
| Prop MAE -- REB | ~1.92 | Same (was 1.90) |
| Prop MAE -- AST | ~1.39 | Same (was 1.34) |
| Prop MAE -- FG3M | ~0.89 | Same (was 0.88) |
| Win-prob walk-forward accuracy | 0.709 (optimistic: the blend weights were fitted on the scored games, [model card](evidence/model_cards/nba_winprob_nnls_stack.md)) | `winprob_walk_forward_results.json` |
| Win-prob walk-forward Brier | 0.193 (optimistic, same reason) | Same |
| endQ3 Brier (leak-free) | ~0.141 | After removing two Q4-derived features |
| Real CLV first reading | none as of 2026-10-23 (was planned for October 2026) | packet section 5 |
| Real money placed | $0 | |

---

## Infrastructure Summary

| Component | Module | Status |
|---|---|---|
| Shin de-vig (4 methods) | `src/prediction/devig.py` | Built, 7 tests pass |
| Kelly sizing (drawdown-gated) | `src/prediction/betting_portfolio.py` | Built; the correlation penalty has no effect (the open exposure is not passed) |
| CLV math (multi-format) | `src/validation/clv_tracker.py` | Built |
| Walk-forward backtester (assertion-level leak guard) | `src/prediction/walk_forward_backtester.py` | Built |
| Multi-corpus calibration gate | `scripts/validate_calibration_multicorpus.py` | Built |
| Shadow logger (all evaluated bets, pass and block) | `src/prediction/shadow_logger.py` | Built |
| P&L ledger (transactional, file-locked) | `src/betting/pnl_ledger.py` | Built |
| Real forward CLV pipeline | -- | No reading as of 2026-10-23 (was planned for October 2026) |

---

## The Real-Money Gate (human-gated)

Live capital is **off by default and human-gated**. Two independent locks:

- **Code flag.** `bet_selector.py` refuses to run unless `LIVE_BETTING=0`; the
  execution-engine adapters log intent and skip real orders under the same flag
  (`architecture/execution-engine` global dry-run gate). Flipping a flag ON is a
  human-gated action, never taken autonomously.
- **Evidence gate.** The six pre-registered gates in [GO_LIVE_GATES](GO_LIVE_GATES.md)
  (2026-09-17) must all pass before a human may consider live capital. They
  replace the earlier, looser checklist this page used to carry.

A partial pass does not unlock anything. The sixth gate asks for eight straight
weeks of paper quoting with fee-adjusted markouts; as of 2026-10-23 none of that
evidence has been collected. A backtested return would not replace it.

---

See also: [EXECUTION_GUIDE](EXECUTION_GUIDE.md)  -  [decisions](decisions.md)  - 
[risk-framework](risk-framework.md)  - 
[architecture/execution-engine](architecture/execution-engine.md)  - 
[label_strategy](label_strategy.md)  -  [docs/DATA.md](DATA.md)  -  [docs/DEMO.md](DEMO.md)  - 
PREDICTIONS_QUICKSTART.md *(private repository)* ·
[docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
