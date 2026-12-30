# Live Engine v2 — operator runbook

> **Status:** private software, written in spring 2026; text corrected 2026-12-30. Whether it runs today was not checked. Tests, files and troubleshooting are in [LIVE_ENGINE_V2_REFERENCE.md](LIVE_ENGINE_V2_REFERENCE.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

> **Paper only.** The bets, EV and Kelly figures this engine ranks are paper recommendations.
> No real money has ever been placed and no real order has been sent.
> What would have to be true before that changes is in [GO_LIVE_GATES.md](GO_LIVE_GATES.md).

> **Web dashboard:** the always-on browser UI (Next.js + Tailwind) is
> documented separately in [LIVE_ENGINE_V2_WEB.md](LIVE_ENGINE_V2_WEB.md).
> Backend: `api/live_v2_app.py` (FastAPI WS bridge). Frontend: `webapp/`.
>
> **Related:** the pregame distribution this engine reprices comes from the
> [possession Monte-Carlo simulator](architecture/possession-simulator.md);
> the game-day operating sequence is in
> [LIVE_OPERATOR_RUNBOOK.md](LIVE_OPERATOR_RUNBOOK.md). Full doc map:
> [INDEX.md](INDEX.md).

Event-driven in-play intelligence engine. Replaces the 5-minute polling
cadence of `scripts/live_inplay_daemon.py` with sub-30-second reactive
projections, in-process pub/sub, parallel multi-book line scraping,
and a `rich` terminal dashboard.

**Latency target:** play-by-play event → re-projected bet → dashboard
render in **< 500 ms**. The full path has not been measured with the real model.

**Measured in a test with a stand-in for the model and the price lookup, 20 samples
(`tests/test_live_engine_v2_integration.py`). This is the message passing only:**
- p50 **0.24 ms**
- p95 **0.85 ms**
- max **0.85 ms**

The slow part will be the projection math
(`src.prediction.live_engine.project_from_snapshot`) which runs a
LightGBM minute-trajectory inference + 5 residual heads per snapshot
— an estimated 30-80 ms per snapshot. That would fit the target; it is an estimate.

**On this page:** [Quick start](#quick-start) - [Architecture (event flow)](#architecture-event-flow) - [Dashboard panes](#dashboard-panes) - [Decision engine — 8-gate chain](#decision-engine--8-gate-chain) - [The in-game repricer: pregame prior x realized state](#the-in-game-repricer-pregame-prior-x-realized-state) - [Gating each in-game detail layer vs base (held-out Brier)](#gating-each-in-game-detail-layer-vs-base-held-out-brier) - [Alert dedup](#alert-dedup) - [Webhook setup](#webhook-setup)

## Quick start

Headless:
```
python scripts/live_orchestrator.py --game-id 0042500315
```

With dashboard (recommended):
```
python scripts/live_orchestrator.py --game-id 0042500315 --enable-dashboard
```

Custom cadences:
```
python scripts/live_orchestrator.py \
  --game-id 0042500315 \
  --pbp-interval 10 \
  --snapshot-interval 30 \
  --lineup-interval 30 \
  --line-scrape-interval 30 \
  --books pin,bov,fd,pp \
  --enable-dashboard
```

## Architecture (event flow)

```
                ┌──────────────────────────────────────────────┐
                │                EventBus (in-proc)            │
                │  pbp.*  lineup.*  snapshot.*  lines.*        │
                │  projection.updated  bet.recommended         │
                └──────────────────────────────────────────────┘
                  ▲      ▲          ▲           ▲       │
                  │      │          │           │       ▼
   ┌───────────┐  │  ┌───────┐ ┌──────────┐ ┌────────┐ ┌──────────┐
   │pbp_poller │──┘  │lineup │ │parallel_ │ │box_snap│ │dashboard │
   │  (10s)    │     │tracker│ │scraper   │ │_poller │ │  (rich)  │
   └───────────┘     │ (30s) │ │ (30s)    │ │ (30s)  │ └──────────┘
                     └───────┘ └──────────┘ └────────┘       ▲
                                                              │
   ┌─────────────────────────────────┐  ┌──────────────────┐  │
   │ reactive_projector              │  │ decision_engine  │──┘
   │  - on pbp.foul reproject player │  │  - 8-gate chain  │
   │  - on pbp.sub  reproject players│  │  - Kelly cap 25% │
   │  - on lineup.* stamp defender   │  │  - tier S/A/B    │
   │  - on pbp.period_end full slate │  └──────────────────┘
   └─────────────────────────────────┘
```

## Dashboard panes

| Pane | Content |
|------|---------|
| HEADER  | game card: teams, score, period, clock, momentum arrow |
| LEFT    | on-court lineups, foul counts (red ≥4, yellow ≥3) |
| CENTER  | top 5 live bets — tier badge, EV%, Kelly%, EV sparkline |
| RIGHT   | last 10 PBP events with timestamps and topic colour |
| BOTTOM  | last 5 alerts + per-daemon health strip + render stats |

Colour conventions:
- **green** — upside / positive EV
- **red** — downside / high foul count
- **gold1** — S-tier bet (EV ≥ 8% AND projection delta ≥ 1.0 stat units)
- **cyan** — PBP timestamps, headline period/clock
- **dim** — idle / non-LIVE games

## Decision engine — 8-gate chain

A bet must pass all of these (in order) to be ranked:

1. `player_present` — projection row has `projected_final`
2. `line_present` — book line is numeric
3. `sigma_known` — stat is in the calibrated sigma table
4. `odds_sane` — American odds within ±300
5. `stat_supported` — stat in {pts, reb, ast, fg3m, stl, blk, tov, pra}
6. `market_open` — book has not closed the market
7. `not_settled` — current_stat < line + 50 (skip already-settled bets)
8. `min_edge` — projection must be ≥ 0.05 σ away from the line (anti-noise)

Tiers:
- **S** EV ≥ 8% AND |projection delta| ≥ 1.0 stat units
- **A** EV ≥ 4%
- **B** EV ≥ 1% (display-only — below auto-bet threshold)

## The in-game repricer: pregame prior x realized state

What `reactive_projector` calls on each event is the in-game projection core
(`src.prediction.live_engine.project_from_snapshot`). Conceptually it FUSES two
sources of truth:

```
   PREGAME PRIOR                          REALIZED STATE
   (the possession sim /                  (this snapshot: score, clock, each
    rating distribution,                   player's box line, fouls, pace,
    "what we believed at tip")             who is on the floor)
        |                                        |
        |                                        |
        +------------------+   blend   +---------+
                           |  w(time, margin)    |
                           v                     v
            projected_final = prior_remaining * w  +  state_extrapolation * (1-w)
                           (q50 = the served point; q10/q90 bands around it)
```

The blend is **elapsed-weighted**: early in the game `w` leans on the prior (one
snapshot of a 6-minute Q1 is mostly noise); late in the game it leans on realized
state (at 36 minutes observed, linear extrapolation of the box is already near
optimal). That fits what was measured: the pregame prior helps most at the end of Q1 and least at
the end of Q3 (see Gating below).

In the consolidated path the engine stacks transforms keyed on snapshot BOUNDARIES
(endQ1 / endQ2 / endQ3), each one tested on its own and applied only at the
boundary it was trained against. The canonical fully-parametric form is the
Bayesian repricer (`CV_INGAME_STATE` -> `src/ingame/live_state_hook.py`), whose
DEFAULT trust curve is the IDENTITY: trust_w = 0 -> posterior == prior -> every row
is left untouched, the same as switched off. It only re-prices once a trust curve has
passed a held-out test. It is off by default, and the served numbers come from the earlier core model.

## Gating each in-game detail layer vs base (held-out Brier)

No detail layer ships on intuition. Each is gated by
`scripts/platformkit/ingame/ingame_layer_gate_nba.py`, which asks one question:

> Does adding this layer beat a simpler BASE in-game model on held-out Brier?

```
   BASE    = p_live(score_diff, frac_elapsed)        # (margin, time) only
   +PRIOR  = blend(p0_elo, p_live, w(time, margin))  # BASE + leak-free pregame Elo
```

Discipline (hard-learned -- single-fold lifts are artifacts):
- `p0` is a STRICTLY-pregame Elo snapshot (a game never sees its own or any later
  outcome); the weight surface `w` is fit on the TRAIN fold ONLY, never the test fold.
- >= 3 expanding-window walk-forward cutoffs, pooled OOS Brier + per-fold stability.
- Diebold-Mariano clustered by `game_id` (an iid SE manufactures fake significance).
- SHIP iff Brier(+PRIOR) < Brier(BASE) AND DM p < 0.05 AND the sign holds on >= 2/3
  folds. Otherwise REJECT -- a valid, honest result.

| layer / boundary | what it adds | verdict basis |
|------------------|--------------|---------------|
| pregame Elo prior | BASE + leak-free p0, w fit on train | held-out Brier, DM clustered |
| period-specific heads (endQ1/endQ2) | LightGBM remaining-stat vs linear | per-stat WF MAE, 4/4 folds |
| endQ3 learned-Q4 minutes | learned remaining min vs heuristic foul factor | WF MAE, 7/7 stats |
| residual heads (endQ2/endQ3) | per-stat learned correction | WF MAE, 4/4 folds |

**What the figures say.** Against a fixed pregame forecast, in-game Brier fell from 0.219 to 0.163 in 1,313
NBA games and from 0.249 to 0.128 in 23,279 MLB games ([stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md);
the first published NBA values, 0.209 to 0.159, did not reproduce). Beyond the score alone, ratings reduced Brier by
0.0091 and 0.00023. The leak-free walk-forward Brier at the end of Q3 is ~0.141. Against the live market price the
in-game models are behind: on 177 cleaned MLB games by 0.0170 Brier (95% interval 0.0083 to 0.0254;
[file](evidence/harness/S541_gate_a0_rederive_2026-09-29.md); the first run read 0.2377 vs 0.2067 over 227 files, some of which mixed games), and NBA at the end of Q1 0.2006 vs 0.1922, n=1,592
(provisional); corpus caveats and the later NBA checkpoints are in
[EVIDENCE.md](../EVIDENCE.md) sections B and C. No `$` / ROI / edge is claimed anywhere in this engine.
See the retraction list and proof artifacts in
[../docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) and
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

## Alert dedup

- Same `(player, stat, side)` suppressed for **5 minutes** after first emit
- Drop if projection moved < **0.3 stat units**
- Severity floor configurable (`min_severity="medium"` default)
- Alerts within a **60-second** window bundle into a single digest
- All emits also flow to `WebhookNotifier` (Discord/Slack)

## Webhook setup

Webhooks, the watchdog, the older daemon, the NBA API wrapper, troubleshooting, test counts and the file list are in [LIVE_ENGINE_V2_REFERENCE.md](LIVE_ENGINE_V2_REFERENCE.md).

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
