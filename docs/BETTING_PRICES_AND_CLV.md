# Betting Decision Layer, part 2: prices, a worked example and closing line value

> **Status:** engineering description, split from [BETTING.md](BETTING.md) and checked 2026-12-30. Paper only: no order has been placed, and no closing-line reading exists. The modules named here are in the private repository, apart from the ledger source.

**On this page:** [Line-shopping](#line-shopping-across-books) - [Worked example](#worked-example-units-only-never-) - [Closing line value](#closing-line-value-clv) - [Paper-trade loop](#paper-trade-loop--ledger)

The retracted +18.38% figure mentioned below is explained in [BETTING.md](BETTING.md#what-is-not-claimed).

---

## Line-Shopping Across Books

Edge is always measured against the **best bettable price** for the side, not a
flat -110 fiction (paying a flat fiction is exactly what inflated the retracted
+18.38% figure). For each (market, side) the pipeline:

1. Collects every book's price for that side.
2. Shin-devigs each two-way market to a fair probability.
3. Routes to the book offering the **highest decimal odds**, which is the lowest
   implied probability, for that same outcome.
4. Computes `EV = model_prob * decimal_odds - 1` against *that* best price.

`betting_portfolio.detect_arb()` is the cross-book companion: when the best OVER
and best UNDER across books imply a total probability `< 1.0`, it reports a
hypothetical `arb_pct`. Nothing is guaranteed: two quotes seen at different
moments need not both be available, and neither leg was ever executed.

**Proxy vs true close.** When the line we can settle against is only a *proxy*
(e.g. an L5 line, not a true settled close), every tier floor is raised `+0.01`
(`PROXY_FLOOR_BUMP`) so a proxy must clear a stricter bar before it is a bet, and
the resulting CLV is flagged `clv_is_proxy=True`. A proxy CLV is a model-quality
ceiling, never a closing-line result.

---

## Worked Example (UNITS only, never $)

A single `decide_row` evaluation, illustrative numbers only:

| Step | Value |
|---|---|
| Model probability (calibrated) | `p = 0.560` |
| Best bettable price across books | `+105` -> decimal `2.05` |
| Shin-devigged fair market prob | `market_prob = 0.515` |
| Edge | `0.560 - 0.515 = +0.045` |
| EV | `0.560 * 2.05 - 1 = +0.148` |
| Tier (true close, floors A>=0.08 / B>=0.04 / C>=0.02) | **A** (EV >= 0.08) |
| Kelly: `b = 1.05`, `f* = (0.56*1.05 - 0.44)/1.05` | `f* ~= 0.141` |
| `kelly_units = 0.25 * f*` (cap 4.0) | `~= 0.035 u` |
| `flat_unit` | `1.0 u` |
| `stake_units` | `~= 1.035 u` |

A below-floor counter-example: if the same model prob faced a `-125` price, EV is
`0.560 * 1.80 - 1 = +0.008`, below the `C` floor (`0.02`), `tier=None`, and the row
is returned as `decision="no_bet"` with `stake_units = 0.0`. **No-bet is the
modal outcome** -- the market is efficient and most candidates do not clear a
floor. See [docs/decisions.md](decisions.md) for the floor table and the
per-policy edge floors layered on top.

---

## Closing Line Value (CLV)

**Module:** `src/validation/clv_tracker.py`

Closing-line value (CLV) compares a recorded price with a later close whose margin
has been removed. **No reading exists for this system.** The public ledger code
(`scripts/platformkit/clv_ledger.py`) defines it as:

```
taken_p = 1 / taken_decimal_odds
clv_pct = 100 * (fair_close - taken_p) / taken_p      # fair_close: Shin, margin removed
```

The older NBA modules below use a plain difference of implied probabilities:

```
Price recorded:  player over at -110  ->  implied prob 52.4%
Closing price:   same market at -130  ->  implied prob 56.5%
Raw move:        56.5% - 52.4% = 4.1 percentage points, margin still inside both prices
```

That second number is a price move, not a CLV reading in the ledger's sense: the
margin has to come out of the close first. A positive CLV would say the recorded
price was better than the later one. It would not prove skill or a return by
itself, and no convergence speed or sample size is claimed for it here.

`clv_tracker.py` exposes `compute_clv()` which handles American, decimal, and
implied-prob input formats, and removes vig via `vig_strip()` before comparing
sides.

### Sign convention (this has bitten the codebase before)

CLV is **positive when you held a better number than the close**. Two
implementations carry this and must agree:

| Source | Price-space (`clv_percent`) | Line-space (`clv_line`) |
|---|---|---|
| `src/betting/clv.py::compute_clv` | `closing_implied_prob - placement_implied_prob` (positive = close is shorter, you locked the longer price) | OVER: `closing_line - placed_line`; UNDER: `placed_line - closing_line` |
| `betting_portfolio.record_clv` | side-aware fraction of opening | OVER: positive when close > open; UNDER: positive when close < open |

The line-space sign is **side-dependent**: for an OVER, a *higher* closing line
means you locked the easier number (good CLV); for an UNDER, a *lower* closing
line is the good move. A historical reporting bug reported `beat_close` for both
directions; the corrected semantics are gated behind `CV_CLV_LINE_SIGN_FIX`
(default OFF for byte-identical legacy reports -- the price-based `clv_percent`
was always correct, so daily CLV is unaffected). Do not "re-fix" the sign without
reading `src/betting/clv.py` first.

In these older modules "closing" means the snapshot captured closest to
`(tip - 30 min)` but strictly before the entry's as-of time; one older than 24h is
treated as missing. A snapshot taken before the entry is not a close, so nothing
they print qualifies as CLV under the definition above.

### Paper-trade loop + ledger

The older NBA workflow is a manual, no-API loop. It is separate from the October
2026 paper series in [the evidence packet](JOB_EVIDENCE_PACKET.md), section 5, and
it can settle an entry without a closing price:

1. **Select** -- `bet_selector.select()` produces `bets_YYYYMMDD.json` (status
   `paper`) under the dual gate (`|edge| > edge_min` AND predicted CLV > `clv_min`).
2. **Place (record only)** -- `pnl_ledger.place_bet()` writes a row to the
   transactional, file-locked `data/pnl_ledger.csv`. The operator places any real
   bet manually; no sportsbook API is touched.
3. **Settle** -- `pnl_ledger.settle_bet()` (or `auto_settle_date()` from cached
   gamelogs) resolves won/lost/push from line vs actual and updates the bankroll
   log.
4. **Enrich** -- `clv.enrich_pnl_with_clv()` joins each settled bet to its closing
   snapshot and writes `data/pnl_ledger_clv.csv` with `clv_line / clv_percent /
   beat_close`.
5. **Aggregate** -- `clv.aggregate_clv()` reports `beat_close_rate`,
   `mean_clv_percent`, and the per-bet correlation `clv_vs_roi_corr`.
   `pnl_summary()` holds win-rate and return diagnostics. Neither has a figure
   that is claimed anywhere.

The ledger is the single source of truth, atomic (tmpfile + `os.replace`) and
guarded by a sidecar lockfile so concurrent writers cannot corrupt it.

**Current status:** the methodology and tooling are built; real forward CLV
against Pinnacle closing lines was planned to start in October 2026, and no such
reading exists as of 2026-10-23 (see [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)
section 5: none of the 61 games judged in the paper series qualified). The system
can report a method, not a CLV figure. No real money has been placed.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
