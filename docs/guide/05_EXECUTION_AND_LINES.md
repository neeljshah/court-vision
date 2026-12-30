# 05 - Execution + Line Shopping

> **Status (2026-12-30): describes an older private build, mid-2026.** The current notes are
> [CLV_AND_MARKOUT.md](../CLV_AND_MARKOUT.md) and [PAPER_TRADING_STACK.md](../PAPER_TRADING_STACK.md). The part that can be read
> in public is `scripts/platformkit/execution/`.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

> **Framing:** all outputs here are **paper / units only** -- no real money has
> been placed. The execution layer ships with a drawdown-triggered kill-switch and a
> **default-DENY real-money gate** that requires a separate, explicit human flip before
> any live placement. Every claim traces back to
> [docs/JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md).

---

## What this layer does

The execution and line-shopping layer sits between the calibrated probability outputs
(from the prop XGBs and decision engine) and any downstream action. It has three
responsibilities:

1. **Consolidate lines across books** -- scan per-book CSVs and surface the
   best-available price for every (player, stat, line) triple.
2. **Select and rank bets** -- apply a multi-gate filter chain (edge floor, stat
   allowlist, direction filter, CLV-prediction gate, risk gate, per-period EV floor)
   and size the survivors with fractional Kelly.
3. **Log everything for settlement** -- the shadow logger records every evaluated
   candidate (including ones the gate blocked) so downstream CLV settlement has a
   full counterfactual dataset, not a survivorship-biased sample.

Real-money placement is default-DENY. The paper ledger is meant to accumulate
closing-line-value readings; no qualifying one exists yet. The conservative real-money gate (`scripts/platformkit/pm_trading/realmoney_gate.py`)
reads that record and outputs only an advisory boolean -- even when it returns
`eligible=True`, a human flip is always required.

---

## Step 1: Multi-book line aggregation

### How lines arrive on disk

Parallel scrapers write per-book CSVs to `data/lines/<date>_<book>.csv`. Each row
carries: `captured_at, book, game_id, player_id, player_name, stat, line, over_price,
under_price, start_time` and (for DK, FD, PB) `book_selection_id_over/under` for
deep-linking.

A 7-day sliding-window lookup (`_CSV_LOOKBACK_DAYS = 7` in `api/_courtvision_odds.py`)
handles the common case where a scraper writes today's file for a game scheduled two
days out. Rows are filtered per-row by `start_time[:10]` to stay date-accurate.

Certain books are excluded from the two-sided consolidation because they publish
one-sided or unmatched spreads that would corrupt the over/under comparison:
`_EXCLUDED_BOOKS = {"bov", "mgm", "caesars", "fanatics", "fd"}`. DraftKings (dk) and
Pinnacle (pinnacle, when available) supply genuine two-sided prices and remain in.

### Consolidation into a single view

`api/_courtvision_odds.py::consolidate(date)` merges all per-book CSVs into one list
of `ConsolidatedProp` objects, each carrying a `books` array with one entry per
active book. A game-ID alias table (`data/cache/games_lookup.json`) resolves the
different numeric/hash IDs each book assigns to the same matchup so filtering is
matchup-scoped, not ID-scoped.

An NBA-roster filter (`data/players_nba_active.json`) drops non-NBA names, using
accent-stripped lowercase comparison, so a book's plain-letter spelling matches a
roster entry that carries accents.

### Line scanner endpoint

`GET /api/lines/scan?date=YYYY-MM-DD&stat=pts&min_books=2&sort=edge`
(`api/lines_router.py`) exposes the consolidated view as JSON. For every
(player, stat, line) row it computes:

```
over_spread_cents  = best_over_price  - worst_over_price   (American odds units)
under_spread_cents = best_under_price - worst_under_price
implied_diff       = worst_implied_prob - best_implied_prob  (percentage points)
best_combined_edge = max(implied_diff_over, implied_diff_under)
```

Rows default-sort descending by `best_combined_edge` so the props with the widest
price differences across books appear first. Steam (sharp-money) events are annotated
per-row when the event is less than 10 minutes old.

---

## Step 2: De-vig -- stripping the sportsbook's margin

Before any probability comparison happens, the raw implied probabilities (which sum to
more than 1 because of the house margin) are converted to fair probabilities via
`src/prediction/devig.py`. Four methods are implemented from scratch:

| Method | Mechanism | When to use |
|---|---|---|
| `proportional` / `additive` | Divide each implied prob by the overround | Fast approximation; symmetric |
| `multiplicative` | Bisect for k such that sum(pi^k) == 1, return pi^k | More principled power renorm |
| `power` | Raise each prob to 1/n then renormalize | n-th root closed-form approx |
| `shin` (default) | Shin (1992) bisection for insider-trading z | Asymmetric; loads vig onto the longshot |

**Why Shin is the default.** The Shin (1992) model assumes a fraction z of bettors
are informed. It corrects the favourite probability upward (and the longshot downward)
compared to simple proportional devig. Whether that is closer to the truth depends on the
market; the pregame results are therefore also shown with the proportional method
([sensitivity table](../papers/PREGAME_VS_CLOSE_2026.md)). The bisection converges to 1e-12 tolerance in at most 64 iterations.

The API surface is `POST /api/devig` (in `api/devig_router.py`), defaulting to `shin`.
It returns `vigged` (raw implied probs), `fair_probs` (de-vigged, sum == 1.0 within
1e-9), `fair_odds` (back-converted American), and `overround` (the margin being removed).

The same de-vig math is wired directly into `detect_arb()` in
`src/prediction/betting_portfolio.py`: two books' implied probs are compared after
de-vig, and a price pair is flagged only when the combined implied probability drops
below 1.0. A flag is a difference between two recorded prices, not a trade that could
have been made: the prices may have been captured at different moments or limited in size.

---

## Step 3: Bet selection -- the multi-gate filter chain

`src/prediction/bet_selector.py::select()` takes the edge rows from the daily slate
and passes every candidate through a chain of filters in order. A candidate must
clear ALL gates or it is dropped.

```
edge_rows (from slate)
    |
    v
[1] |edge| > edge_min (4% floor from config/betting.yaml)
    |
    v
[2] stat-direction filter (bet_thresholds.py: BLK UNDER only; other stats both)
    |
    v
[3] stat allowlist (CV_BET_POLICY: controls which stats the active policy permits)
    |
    v
[4] per-policy edge floor + AST playoff guard
    |
    v
[5] CLV-prediction gate (clv_predictor.pkl, requires predicted CLV > 1.5%)
    |
    v
[6] Risk gate (RiskConfig / RiskState: kill-switch, drawdown cap, open-bet cap)
    |
    v
    SIZED (fractional Kelly) -> paper ledger + shadow log
```

**Gate details that matter:**

- **Edge floor (Gate 1).** `edge_min = 0.04` (4%) from `config/betting.yaml`. This is
  the projection's distance from the line (`(proj - line) / line`). It is a distance, not a
  measured advantage.

- **Direction filter (Gate 2).** One private run found nothing for BLK OVER
  (n=105, z=0.00). Only BLK UNDER is permitted. All other stats
  allow both directions. This is the only current directional filter.

- **AST playoff guard (Gate 4).** AST bets on playoff game IDs (prefix `004`) are
  blocked unless `CV_ALLOW_PLAYOFF_AST=1`. The earlier assists edge claim broke in the
  playoffs and was retracted on 2026-07-21; no assists edge is claimed
  ([JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md) section 3).

- **CLV gate (Gate 5).** A trained predictor (`src/prediction/clv_predictor.py`) must
  estimate CLV > 1.5% before the bet advances. If the model file is absent (no
  settled history yet), the gate degrades gracefully to edge-only filtering rather
  than crashing.

- **Risk gate (Gate 6).** `src/prediction/risk_controls.py` evaluates kill-switch
  state, 30-day drawdown, and open-bet cap. If the portfolio kill-switch is engaged
  or the drawdown breaker has fired, zero bets are emitted for that cycle.

All dropped candidates are still written to the shadow log with a `gate_status` and
`gate_blocked_by` field. This is how the system avoids survivorship bias when
evaluating threshold choices later.

---

## Step 4: Tiering -- S / A / B

The decision engine (`src/prediction/decision_engine.py`) assigns every candidate a
tier based on expected value (EV%) and projection delta:

```
Tier S : EV >= 8%  AND  |proj - line| >= 1.0 stat unit
Tier A : EV >= 4%
Tier B : EV >= 4%  (was 1% before 2026-05-27; now the same floor as Tier A)
(below B): not emitted
```

Per-period EV floors are stricter for earlier quarters because projections are noisier
mid-game. End-of-Q1 and end-of-Q2 use a floor of 0.12 (12%); end-of-Q3 also 0.12.
These were chosen on a private 90,846-row, 50-game backtest.

EV here is the model's own estimate. A positive EV says that the model and the price disagree. It does not
say that the model is right, and against the close the model has not been.

Each emitted bet carries a `WHY` string:

```
"S: A.Player PTS OVER 24.5 @ dk -110 | proj 27.3 (p=62.3%, EV=+9.1%, K=3.2%)"
```

That line is a made-up example of the format, not a recorded pick.

---

## Steps 5 to 7

Bet sizing, the two meanings of "CLV", the real-money gate and the portfolio limits are on their own page:
[05b Sizing and gates](05b_SIZING_AND_GATES.md).

---

## What the system does NOT do

- **No real-money placement.** The entire chain operates on units, not dollars. The
  `bet_selector.py` default is `dry_run=False` (it reads the config), and
  `config/betting.yaml` sets paper mode. A safer default would be `dry_run=True`; no order-placing
  client is connected, which is what prevents a real order today.
- **No claimed pregame edge.** The calibrated model
  TRAILS the devigged close on MLB moneyline (+0.0039 Brier, 95% CI [+0.0028, +0.0051]) and soccer O/U 2.5 (+0.0076, [+0.0059, +0.0092]) and is indistinguishable from it on NBA moneyline at an underpowered n=372 (corrected 2026-10-06 from DM_RECOMPUTE_2026-09-24; the soccer row is provisional, [known limitations](../KNOWN_LIMITATIONS.md)). The execution
  layer does not manufacture edge that the model did not find.
- **No cross-book arbitrage claims.** `detect_arb()` lists recorded price pairs whose combined
  implied probability is below 1.0. It is information only. Whether such a pair could have been
  taken was never tested, and nothing is automated.

---

## ASCII decision-flow summary

```
multi-book CSVs
   data/lines/<date>_<book>.csv
          |
          v
  api/_courtvision_odds.py::consolidate()
    [7-day window, game-ID alias, roster filter]
          |
          v
  api/lines_router.py  GET /api/lines/scan
    [best/worst per side, implied_diff, steam badge]
          |
          v
  src/prediction/bet_selector.py::select()
    Gate 1: |edge| > 4%
    Gate 2: stat direction allowed (BLK UNDER only)
    Gate 3: stat in active CV_BET_POLICY
    Gate 4: AST not in playoffs (unless flag override)
    Gate 5: predicted CLV > 1.5%  (or degrade to edge-only)
    Gate 6: risk controls OK (kill-switch, drawdown, open-bet cap)
          |
          v
  betting_portfolio.kelly_b_stake()
    [by distance from the line, capped at 3u]
          |
          v
  shadow_logger.log_evaluation()   <-- ALL candidates, pass or fail
          |
          v
  paper ledger  data/shadow/<game_id>_<date>.csv
          |
    [after market close]
          v
  betting_portfolio.record_clv()
    line move = (close - open) / |open| [OVER]
    line move = (open - close) / |open| [UNDER]
          |
          v
  data/clv/daily_clv.csv  -> GET /clv dashboard
          |
          v
  realmoney_gate.py  (advisory only, DEFAULT INELIGIBLE)
          |
          v
  [human flip required] -> no real money placed (ever)
```

---

## Where to look in the repo

- `api/_courtvision_odds.py` -- multi-book CSV consolidation, game-ID alias, roster filter, steam lookup.
- `api/lines_router.py` -- `GET /api/lines/scan`, best/worst per side, `best_combined_edge` metric.
- `src/prediction/devig.py` -- Shin (1992) de-vig (bisection), multiplicative, power, proportional; `POST /api/devig` is the API surface.
- `src/prediction/bet_selector.py` -- the 6-gate filter chain, CLV gate wiring, timing recommender, shadow log integration.
- `src/prediction/bet_thresholds.py` -- per-stat edge thresholds, `STAT_DIRECTIONS` (BLK under-only), `KELLY_B_ENABLED` flag.
- `src/prediction/betting_portfolio.py` -- `kelly_corr()` and `kelly_b_stake()`, `detect_arb()`, `record_clv()`, portfolio guards (`MAX_OPEN_BETS`, `MAX_DRAWDOWN_PCT`).
- `src/prediction/shadow_logger.py` -- append-only 21-column CSV of every evaluated candidate, including gate-blocked ones.
- `src/prediction/decision_engine.py` -- tier classification (S/A/B), per-period EV floors, risk filter, shadow DB log.
- `api/_risk_router.py` -- `GET /api/risk/status`, kill-switch endpoint, drawdown alerting.
- `api/clv_router.py` -- CLV dashboard at `GET /clv`, daily sparkline.
- `api/execution_router.py` -- thin wrappers: `/api/portfolio/summary`, `/api/portfolio/open`, `/api/portfolio/log`, `/api/arb/detect`.
- `scripts/platformkit/pm_trading/realmoney_gate.py` -- advisory CLV-based real-money eligibility check; never authorizes placement.
- [CLV_AND_MARKOUT.md](../CLV_AND_MARKOUT.md) -- the CLV definition and why ROI is not used.
- [`scripts/platformkit/execution/`](../../scripts/platformkit/execution/) -- the public execution folder: fees, markout, the order state machine and its tests.
