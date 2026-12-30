# Execution Engine — Multi-Book Routing and Account Health

> **Status:** design of May 2026, corrected 2026-12-30. **No venue adapter is built and no real order has ever been sent.** No advantage over the market has been measured ([scoreboard.md](../scoreboard.md)); the bar for going live is [GO_LIVE_GATES.md](../GO_LIVE_GATES.md).

**On this page:** [Overview](#overview) - [Upstream Contract -- what reaches the router](#upstream-contract----what-reaches-the-router) - [Routing Logic](#routing-logic) - [Book Adapters](#book-adapters) - [Account Health Model](#account-health-model) - [Circuit Breakers](#circuit-breakers) - [Paper Trading](#paper-trading) - [P2P Market Making](#p2p-market-making) - [Monitoring](#monitoring)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

*Architecture design. Dry-run (`LIVE_BETTING=0`) gate enforced until paper trading passes.*

---

## Overview

In the design, sized paper bets would flow here and be routed to the venue with the best available price. It is meant to manage nine venue adapters, track account health across all books, route to P2P when price is competitive, and enforce kill switches. Currently only the generic reference layer (`src/execution/base_adapter.py`, `src/execution/book_router.py`) exists; no per-venue adapter is coded yet.

No live capital is deployed until all circuit breakers are coded, tested, and the six pre-registered gates in [GO_LIVE_GATES](../GO_LIVE_GATES.md) (2026-09-17) all pass.

---

## Upstream Contract -- what reaches the router

The router never sees a raw prediction. By the time a bet arrives it has already
passed the decision contract in `frontend/exec_decision.py` /
`src/prediction/bet_selector.py`:

```
edge        = model_prob - shin_devig(best price)     # bet on DIVERGENCE
EV          = model_prob * decimal_odds - 1
tier        = A (EV>=0.08) | B (>=0.04) | C (>=0.02)  # +0.01 each if proxy close
below C     -> NO BET (never routed)
dual gate   -> require |edge|>edge_min AND predicted_CLV>clv_min
stake       -> flat 1u (CLV) + capped quarter-Kelly u  (UNITS, never $)
```

So the routing table below sizes and places **only** tier-A/B/C rows that already
cleared the floors and the dual gate. A below-floor candidate is `decision="no_bet"`
upstream and is never handed to a venue. Stakes carried into routing are unit
counts / bankroll fractions, not dollars; the venue layer converts to a real
order amount only under live capital, which is human-gated (below). Full math:
[decisions](../decisions.md) DEC-014..017 and [BETTING](../BETTING.md).

---

## Routing Logic

For each bet received from the Kelly sizer:

```
Priority 1: Best available price
    -> Compare devigged implied probability across all healthy books
    -> Route to the book offering the highest probability at acceptable vig

Priority 2: Account health
    -> Skip any book where heat score >= threshold
    -> Skip any book where bet count approaching ~300

Priority 3: Book-level max bet limit
    -> If Kelly says $200 but book caps props at $50:
      -> Split remaining $150 across next-best books

Priority 4: Correlation with existing bets at same book
    -> Don't concentrate correlated bets at same account
      (limits detect correlated prop betting faster)

Priority 5: P2P preference
    -> If Novig/ProphetX price within 0.5 points of best sportsbook price:
      -> Route to P2P (lower fees can make up a small difference in price)
```

---

## Book Adapters

### Sportsbook Adapters (DraftKings, FanDuel, BetMGM, Caesars, bet365, Fanatics)

No public API exists for these books. Two approaches:

**Option A: Manual bet slip generation**
System generates bet slip details (book, market, side, amount) and alerts for manual placement. Lowest automation, highest reliability, no TOS risk.

**Option B: Playwright automation**
Automate the web interface with a browser. This is likely to break the terms of many books. Not built.

Current implementation: neither option is coded per-book yet. Only the generic reference layer exists (`src/execution/base_adapter.py`, `src/execution/book_router.py`); no DraftKings/FanDuel/BetMGM/Caesars/bet365/Fanatics adapter is implemented.

### Exchange Adapters

| Exchange | API | Adapter | Notes |
|----------|-----|---------|-------|
| Kalshi | REST (CFTC-regulated) | Planned (market-data reader exists at `src/venues/kalshi_reader.py`; no execution adapter coded) | Limit orders preferred -- makers pay a lower fee than takers ([KALSHI_NOTE](../KALSHI_NOTE.md)) |
| Polymarket | CLOB order placement | Planned (market-data reader exists at `src/venues/polymarket_reader.py`; no execution adapter coded) | USDC; US residents technically prohibited |
| Sporttrade | Connect Trade REST | Planned | Exchange-model sportsbook |
| Novig | API (sweepstakes) | Planned | Zero vig; no limiting |
| ProphetX | API (sweepstakes) | Planned | Zero vig; no limiting |

### Kalshi Detail

Kalshi operates as a CFTC-regulated event contract exchange. Player performance contracts are available for some markets (primarily game-level; some player performance). The calibration layer (`CalibrationLayer.win_prob()`) converts stat projections to binary contract prices. Limit orders at FV − half_spread pay the lower maker fee when they fill.

Market making on Kalshi: quote at `FV ± half_spread`, where FV is calibrated win probability and half_spread widens under high model uncertainty or detected adverse-selection flow. Kill switch: inventory > 10% bankroll or adverse-selection ratio > 2.0.

---

## Account Health Model

Each book tracked separately:

| Signal | Weight | Threshold |
|--------|--------|-----------|
| Bet count | 0.35 | Flag at 250; critical at 280 |
| Win rate (rolling 50-bet) | 0.30 | Flag > 55% sustained |
| Bet velocity (bets/day) | 0.15 | Flag if > 3 SD from recreational mean |
| Prop type concentration | 0.15 | Flag if > 60% same market type |
| Bet size variance | 0.05 | Flag if suspiciously uniform |

**Heat score** = weighted composite. Traffic light system:
- Green (< 0.4): no restriction
- Yellow (0.4-0.7): reduce routing frequency by 50%
- Red (> 0.7): stop routing; alert for manual review

**Auto-rotation:** When heat exceeds threshold, router stops sending to that book without manual intervention. Volume shifts to next-healthiest book.

---

## Circuit Breakers

All must be coded and tested before live capital is deployed:

| Breaker | Trigger | Response |
|---------|---------|----------|
| Daily loss cap | −5% of bankroll in one day | Halt all new bets; 24-hour cooldown |
| Drawdown kill switch | > 10% below high-water mark | Paper-only mode + 24hr cooldown |
| Consecutive losing streak | 3 losses -> 50% stake; 5 -> paper only | Automatic stake reduction |
| Model disagreement halt | Ensemble spread > 3 stat units | Skip market |
| Data quality degradation | Fallback vendor active | 0.5x Kelly multiplier |

**Global dry-run gate:** `LIVE_BETTING=0` flag in `scripts/daily_run.sh` forces all adapters to log intent and skip real orders. This flag is hard-coded until the paper-trading gate is passed.

---

## Paper Trading

Before live capital:
1. Run the full daily stack with `LIVE_BETTING=0`
2. Record every recommended bet: book, market, side, recommended amount, model edge
3. Record actual outcome for each settled bet
4. Compute CLV (the price taken against the closing price, both with the margin removed)
5. Compute paper ROI (would have been returned if bets were placed)
6. **Gate:** all six pre-registered gates in [GO_LIVE_GATES](../GO_LIVE_GATES.md) (2026-09-17)
7. If all six pass: manual review -> flip `LIVE_BETTING=1`

Paper trading catches real issues that backtests cannot simulate: API timeouts, stale lineup data, race conditions between injury announcements and line updates.

**Where the paper loop actually lives.** The recorded loop is manual-placement
and API-free: `src/prediction/bet_selector.py` writes `bets_YYYYMMDD.json`
(status `paper`); `src/betting/pnl_ledger.py` records placements atomically to
`data/pnl_ledger.csv` (tmpfile + `os.replace`, sidecar lockfile) and settles
won/lost/push from line vs actual; `src/betting/clv.py::enrich_pnl_with_clv`
joins a settled bet to its closing snapshot when there is one, and `aggregate_clv` reports the
beat-close rate and the `clv_vs_roi_corr` honesty check. CLV is positive when you
held a better number than the close (side-aware sign -- see [BETTING](../BETTING.md)).
Operational runbook: [EXECUTION_GUIDE](../EXECUTION_GUIDE.md).

---

## P2P Market Making

On Novig and ProphetX, the router can post lines rather than match them. Mechanics:

1. The model gives its own probability, for example P(pts > 27.5) = 0.54
2. The router posts a price on each side that implies slightly more than the model's probability for that side: the
   over shorter than -117 and the under shorter than +117
3. Other bettors match the posted prices
4. If the model were right and both sides filled evenly, the small margins would add up

**Correction, 2026-12-30:** the first version gave -108 on the over as its example. That implies 0.519, below the model's own 0.54,
so the poster would lose on average on that side.

**Why this is hard:** the people who take a posted price often know something the model does not. A model that trails the close, as
mine does, would expect to be picked off. Nothing here has been tried, even on paper, on these two venues.

**Requirements:** Well-calibrated model (calibration errors produce adverse selection), sufficient bankroll to post meaningful contract sizes, low enough variance that edge realizes before a bad run forces withdrawal.

---

## Monitoring

**System health panel** (see [dashboard-spec.md](dashboard-spec.md)):
- Data freshness: last successful API pull per vendor
- Model latency: time from lineup announcement to updated predictions
- Execution status: last successful bet placement per book
- Error log: anything that failed in last 24 hours

**Critical monitoring windows:**
- 6am ET: confirm prop lines ingested from Odds API
- 9am ET: confirm ref assignments processed and features updated
- 1pm and 5pm ET: confirm injury reports processed
- 30 min pre-game: confirm lineup updates and final distribution recalculation

---

*See [system-overview.md](system-overview.md) for routing context. See account-longevity.md *(private repository)* for limiting avoidance strategy. See timing-layer.md *(private repository)* for when to bet throughout the day.*

See also: [BETTING](../BETTING.md) (edge/EV/CLV math, line-shopping)  - 
[decisions](../decisions.md) (tier floors, no-bet, dual gate)  - 
[EXECUTION_GUIDE](../EXECUTION_GUIDE.md) (paper select -> ledger -> CLV)  - 
[risk-framework](../risk-framework.md) (sizing caps, circuit breakers, live gate)  - 
[label_strategy](../label_strategy.md) (prop reliability + CLV tiering).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](../INDEX.md) - [Home](../../README.md) - [Glossary](../GLOSSARY.md)
