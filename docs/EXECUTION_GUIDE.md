# Execution Guide — from a prediction to a paper bet

> **Status:** paper only, no real order has ever been sent. Text corrected 2026-12-30. The older half, on reprocessing basketball video, is in [EXECUTION_GUIDE_REPROCESSING.md](EXECUTION_GUIDE_REPROCESSING.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

This guide is the **execution** path: how a calibrated
prediction becomes a sized, recorded *paper* bet. Stakes are units, not dollars; real money needs a person and
six gates (see the end). In the last published summary, to 2026-10-22, none of 61 judged games had passed the
data-quality check, so the record says nothing yet about results ([packet section 5](JOB_EVIDENCE_PACKET.md)).
The math and decision rules live in [BETTING](BETTING.md) and
[decisions](decisions.md); this section is the operational runbook.

## The pipeline at a glance

```
prediction  ->  devig + line-shop  ->  edge/EV  ->  tier floor + dual gate
            ->  units-only Kelly    ->  ledger (paper)  ->  settle  ->  CLV
```

| Stage | Module | Output |
|---|---|---|
| Edge rows from the slate | `run_daily_slate.py` | `slate_YYYYMMDD.json` (`top_edges`) |
| Select + size | `src/prediction/bet_selector.py::select` | `bets_YYYYMMDD.json` (status `paper`) |
| Pure decision (units only) | `frontend/exec_decision.py::decide_game` | per-row `decision`, `tier`, `stake_units` |
| Record placement | `src/betting/pnl_ledger.py::place_bet` | row in `data/pnl_ledger.csv` |
| Settle | `pnl_ledger.settle_bet` / `auto_settle_date` | won/lost/push + bankroll move |
| Enrich + score CLV | `src/betting/clv.py::enrich_pnl_with_clv` | `data/pnl_ledger_clv.csv` |
| Aggregate | `clv.aggregate_clv` / `pnl_summary` | beat-close rate, CLV vs ROI corr |

## Step 1 -- Select and size (paper)

```bash
# LIVE_BETTING must be 0 -- bet_selector exits non-zero otherwise.
LIVE_BETTING=0 python -m src.prediction.bet_selector --date 2026-06-18 --dry-run
```

What the selector enforces, in order (`bet_selector.select`):

1. **Edge threshold** -- `|edge| >= edge_min` (default `0.04`).
2. **Stat-direction / policy filters** -- drop zero-edge directions (e.g. BLK
   OVER) and apply the active `CV_BET_POLICY` per-stat floors, closing-line caps,
   and the **playoff-AST regime guard**.
3. **Dual CLV gate** -- also require predicted CLV > `clv_min` (~1.5%); skipped
   gracefully if `clv_predictor.pkl` is untrained.
4. **Exposure caps** -- `max_bets_per_game`, per-player combined cap
   (`max_combined_pct`), quarter-Kelly via `kelly_corr`. That function can shrink stakes
   for correlated bets, but the bet selector does not pass the open exposure, so bets are treated as independent.
5. **Timing** -- bets the timing optimiser says to delay are diverted to
   `bet_timing_queue.json` rather than emitted now.

Below any floor the candidate is simply **not selected** -- no-bet is the common,
intended result.

## Step 2 -- Record the placement (no API)

The operator records a paper bet by hand. No sportsbook API is touched, and no real wager has been placed.

```bash
python -c "from src.betting.pnl_ledger import place_bet; \
print(place_bet(game_id='0022501001', player='Role Player', stat='ast', \
line=4.5, side='OVER', book='DK', odds=-110, stake=1.0, model_pred=5.2))"
```

`stake` here is a **unit count**, not dollars. Writes are atomic (tmpfile +
`os.replace`) under a sidecar lockfile, so concurrent writers cannot corrupt
`data/pnl_ledger.csv`.

## Step 3 -- Settle and score CLV

```bash
# Settle every open bet placed on a date, using cached gamelog actuals:
python -c "from src.betting.pnl_ledger import auto_settle_date; \
print(auto_settle_date('2026-06-18'))"

# Join settled bets to closing-line snapshots and write the CLV-enriched ledger:
python -c "from src.betting.clv import enrich_pnl_with_clv; \
rows = enrich_pnl_with_clv(); \
from src.betting.clv import aggregate_clv; print(aggregate_clv(rows))"
```

CLV is **positive when you held a better number than the close** (side-aware;
see [BETTING](BETTING.md) for the sign convention and the `CV_CLV_LINE_SIGN_FIX`
gate). Watch `clv_vs_roi_corr`, the link between closing-line value and
results. If there is no link, good results are more likely luck than skill.

## Success criteria (execution layer)

```
- bets_YYYYMMDD.json written with status=paper (never pending/live)
- every emitted row carries a tier in {A,B,C} and stake_units > 0
- below-floor candidates absent from the file (no-bet, not a token bet)
- pnl_ledger.csv rows balance against pnl_bankroll.csv
- pnl_ledger_clv.csv has a closing snapshot for the bulk of settled bets
- aggregate_clv reports beat_close_rate and a non-null clv_vs_roi_corr
```

## The real-money gate (human-gated)

`LIVE_BETTING=0` is hard-enforced in `bet_selector.py`. Live capital is unlocked
**only by a human**, and only after all six pre-registered gates in
[GO_LIVE_GATES](GO_LIVE_GATES.md) (2026-09-17) pass. They replace the earlier,
looser checklist this page used to carry.
A partial pass unlocks nothing, and the status table there lists none of the six as passed.

See also: [BETTING](BETTING.md)  -  [decisions](decisions.md)  - 
[risk-framework](risk-framework.md)  - 
[architecture/execution-engine](architecture/execution-engine.md)  - 
[label_strategy](label_strategy.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
