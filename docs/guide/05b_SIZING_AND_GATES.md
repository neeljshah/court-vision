# Execution, part two: sizing, line moves and the real-money gate

> **Status (2026-12-30): describes an older private build, mid-2026.** Steps 5 to 7 of
> [Execution and line shopping](05_EXECUTION_AND_LINES.md). The current notes are [CLV_AND_MARKOUT.md](../CLV_AND_MARKOUT.md).
> All of it is paper, in units; no real money has been placed.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

## Step 5: Fractional Kelly sizing

Sizing uses two complementary methods from `src/prediction/betting_portfolio.py`:

**`kelly_corr()` -- the main method.**
Full Kelly = (bp - q) / b where b is the net payout, p is the calibrated win
probability, and q = 1 - p. Scaling:

- Quarter-Kelly (`KELLY_FRACTION = 0.25`).
- Correlation penalty: if an open bet on a correlated stat is already in flight,
  the size is meant to shrink. The matrix it reads, `data/models/prop_corr_matrix.json`, is filled,
  but the bet selector does not pass the open exposure, so the penalty has no effect and bets are sized as independent.
- Hard cap: single bet cannot exceed 4% of bankroll (`MAX_BET_PCT = 0.04`).
- Drawdown halt: if realized drawdown from the starting bankroll exceeds 15%,
  `kelly_corr()` returns 0.0 for all bets.

**`kelly_b_stake()` -- sizing by distance from the line (an older method).**
Instead of an above/below threshold, it sizes each bet by how far the projection is
from the line: a bigger distance gets a higher estimated p_win and a larger Kelly fraction,
capped at 3 units. The per-stat hit-rate anchors came from 1,016 simulated bets in a private
file. No return is quoted from them, and nothing public shows that larger distances win more often.

When `KELLY_B_ENABLED = True` (the current default in `src/prediction/bet_thresholds.py`),
`bet_selector` calls `kelly_b_stake()` for above-threshold bets.

---

## Step 6: CLV tracking + the real-money gate

**What CLV means.** Closing-line value asks whether the recorded price was better than the final price.
The project's definition ([CLV_AND_MARKOUT.md](../CLV_AND_MARKOUT.md)) compares probabilities:

```
taken_p  = 1 / decimal price recorded for the side
clv_pct  = 100 * (fair_close - taken_p) / taken_p      fair_close = Shin-devigged closing probability
```

The older code on this page measures something else, the **move of the line**, and calls it CLV:

```
OVER  bet: line move = (closing_line - opening_line) / |opening_line|
UNDER bet: line move = (opening_line - closing_line) / |opening_line|
```

A line that moves the bet's way is not the same as a better price: the odds on both sides can change while the line stays
still. Read any older "CLV" field from `betting_portfolio.py::record_clv()`, `scripts/clv_tracker.py`,
`clv_tracker_daemon.py` or `player_props.py` as a line move.

A legacy analysis dashboard lives at `GET /clv` (FastAPI + Jinja, `api/clv_router.py`).
It is a **backtest/paper analysis tool**, not the product surface: the headline metric
is the line move described above; any PnL/ROI/Sharpe tiles it
renders are **paper, units-based, backtest-descriptive only** -- they are NOT real-money
results and NOT an edge or profit claim (real money is default-DENY; see
`10_HONEST_LIMITS.md`). The canonical, units-only product UI is the webapp (`/bets`,
`/paper`, `/models`).

**The real-money gate (`scripts/platformkit/pm_trading/realmoney_gate.py`).**
This module is DECISION-ONLY -- it never moves money or authorizes placement. It reads
the paper CLV ledger and checks four pre-registered criteria (fixed before the data):

| Criterion | Threshold |
|---|---|
| Settled paper bets with real CLV | >= 500 |
| Bootstrap 95% lower bound on CLV% | strictly > 0.0 |
| Fraction of bets that beat the close | >= 55% |
| Fraction of record on TRUE (not proxy) closes | >= 90% |
| ROI | NOT a criterion |

These four are what this module checks. They are not the full bar: the six pre-registered
gates in [GO_LIVE_GATES.md](../GO_LIVE_GATES.md) (2026-09-17) must also all pass.

Even when all four pass, the gate returns `eligible=True` as advice only, and a person would
still have to decide.
The system has never placed real money. The ledger that would seed the gate does not
yet have enough settled bets to pass MIN_SETTLED_N.

---

## Step 7: Portfolio guards + risk surface

`src/prediction/betting_portfolio.py` enforces portfolio-level limits:

- `MAX_OPEN_BETS = 20` -- never more than 20 bets in flight simultaneously.
- `MAX_DRAWDOWN_PCT = 0.15` -- halt all new bets when drawdown from starting
  bankroll exceeds 15%.
- Quarter-Kelly cap: `KELLY_FRACTION = 0.25`.
- Per-bet cap: `MAX_BET_PCT = 0.04` (4% of bankroll).

`GET /api/risk/status` (in `api/_risk_router.py`) returns the live snapshot: current
bankroll, daily PnL and stake, open-bet count, 30-day drawdown, and kill-switch state.
Drawdown alerts fire to Slack when threshold crosses 10% (warning) or 15% (auto-engage
kill-switch). The kill-switch halts the decision engine from emitting recommendations
entirely until manually disengaged.

`GET /health/ops` (in `api/main.py`) aggregates scraper freshness, CLV hit-rate, drift
flags, and component health -- the operational dashboard.

---
<!-- nav-footer -->
**Navigate:** [Up: guide index](README.md) - [Part one](05_EXECUTION_AND_LINES.md) - [Home](../../README.md)
