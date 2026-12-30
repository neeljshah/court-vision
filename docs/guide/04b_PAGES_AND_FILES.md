# The Paper-Trading System, part two: pages, map and files

> **Status (2026-12-30): an older record.** The pages, the data flow and the file list of the first
> [paper system](04_PAPER_TRADING.md), as of July 2026. The current record is the [paper desk record](../PAPER_DESK_RECORD.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

## How to read the /paper and /clv pages

### GET /api/paper/predictions

```
?sport=nba|mlb|soccer_intl   -- filter to one sport (optional)
?offset=0&limit=100          -- pagination (max 500 per page)
```

Response fields:
- `total` -- total logged predictions matching the filter
- `trades[].model_prob` -- calibrated model probability at log time
- `trades[].market_prob` -- 1/fair_odds (null when unavailable)
- `trades[].clv` -- model_prob - fair_close_prob (null = INSUFFICIENT_DATA)
- `trades[].clv_status` -- "proxy" | "no_close"
- `trades[].result` -- "win" | "loss" | "push" | "pending" | null
- `trades[].executed` -- always False
- `trades[].edge_claimed` -- always False
- `trades[].real_money_enabled` -- always False

### GET /clv

Dashboard: headline tiles, by_book / by_stat CLV tables, daily sparkline.
Reads `data/clv/daily_clv.csv` and calls the internal `api_clv_summary()`
function (no HTTP round-trip). Accepts `?days=N` (default 30).

### GET /api/paper (legacy)

The older dashboard at `:8098` (FastAPI + Jinja) surfaces the same underlying
data in `data/pnl_ledger.csv` and `data/pnl_ledger_clv.csv` via the
`courtvision_router`. The data layer is identical; the view is a different
template.

---

## Architecture map

```
live games (keyless APIs)
    |
    v
run_paper_cycle() / live_ingame.py
    |-- model prediction (calibrated prob, kelly_pct)
    |-- paper_predictions.jsonl    (game-winner records)
    |-- pnl_ledger.csv             (prop records)
    |-- shadow/<game_id>_date.csv  (all evaluations, inc. blocked)
    |
    v
grade_live.py / settlement.settle_day()   <-- real final scores
    |-- outcome: hit/miss/push/no_actual
    |-- pnl_ledger_clv.csv  (CLV enrichment from closing snapshots)
    |
    v
grade_summary.json / CLV dashboard (/clv)
    |
    v
realmoney_gate.evaluate()  -->  eligible=False (default)  -->  human gate
```

---

## Where to look in the repo

| Topic | File |
|-------|------|
| Shadow logger (all evaluations, inc. blocked) | `src/prediction/shadow_logger.py` |
| Settlement (NBA box score grading) | `src/prediction/settlement.py` |
| Prop P&L ledger (atomic writes, file locking) | `src/betting/pnl_ledger.py` |
| CLV enrichment (closing-line join, corrected signs) | `src/betting/clv.py` |
| CLV dashboard route | `api/clv_router.py` |
| Paper predictions API route | `predict_service/frontend/paper_predictions_routes.py` |
| Predictions JSONL (22,640 rows) | `data/frontend/paper_predictions.jsonl` |
| PaperVenue (deterministic in-memory exchange) | `scripts/platformkit/pm_trading/venues/paper.py` |
| Edge signal (calibrated prob vs venue price) | `scripts/platformkit/pm_trading/edge_signal.py` |
| PM P&L blotter | `scripts/platformkit/pm_trading/pnl.py` |
| In-game live paper predictions | `scripts/platformkit/pm_trading/live_ingame.py` |
| Live prediction grading | `scripts/platformkit/pm_trading/grade_live.py` |
| Automatic loop (20-min cycle) | `scripts/platformkit/pm_trading/auto_loop.py` |
| Real-money gate (default DENY, authorizes_bet=False) | `scripts/platformkit/pm_trading/realmoney_gate.py` |
| Kalshi keyless market reader | `scripts/platformkit/odds_provider/kalshi.py` |
| Polymarket keyless market reader | `scripts/platformkit/odds_provider/polymarket.py` |
| Validation methodology | [CLV_AND_MARKOUT.md](../CLV_AND_MARKOUT.md) and `scripts/platformkit/eval_gate/README.md` |
| Reference for every number | `docs/JOB_EVIDENCE_PACKET.md` |

---
<!-- nav-footer -->
**Navigate:** [Up: guide index](README.md) - [Part one](04_PAPER_TRADING.md) - [Home](../../README.md)
