# Architecture, part two: serving and the supervised stack

> **Status (2026-12-30): partly current.** Layers 5 to 8 of the [architecture guide](01_ARCHITECTURE.md), as laid out in
> mid-2026. Process counts and routes were not recounted.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

### 5. The predict_service Store

`predict_service/` is the canonical data layer between the prediction
models and everything that reads them. It never recomputes; it only serves.

- `predict_service/scheduler.py` runs the producer loop: calls each
  sport's `cohesive_read.predict()`, assembles a `SnapshotEnvelope`, and
  writes `latest.json` atomically (tmp + replace)
- `predict_service/contracts.py` defines the frozen schema (currently
  v1.2.0): `SnapshotEnvelope` -> `PredictionRecord`s -> `EdgeRow`s
- An `EdgeRow` carries one model probability and one market probability
  and **no dollar field** -- `ev` is a probability-space quantity, never
  a stake
- A missing or torn read degrades to an `unavailable` sentinel; the API
  never fabricates a value

### 6. The API Layer (:8099 and :8098)

**Auto-API (:8099)** -- `predict_service/app.py`, a FastAPI app that
serves the canonical store read-only:

- `GET /health` -- liveness
- `GET /api/sports` -- active sports + capabilities
- `GET /api/predict/{sport}` -- full SnapshotEnvelope
- `GET /api/predict/{sport}/{game_id}` -- single game record

Additional guarded routers are mounted via `core_mounts`, `extra_mounts`,
and `ingame_mounts`; an import failure degrades that path to a 503 rather
than crashing the app.

**Legacy boards API (:8098)** -- `scripts/platformkit/frontend/serve.py`
serves the UI board data.

**The legacy FastAPI app** at `api/main.py` provides ~99 routes across
12 routers and 16 tag groups (analytics, backtest, betting, clv, courtvision, dashboard,
devig, health, lines, lineup, live, predictions, props, risk, simulation,
stitch) and 2 WebSockets, counted at runtime (evidence packet, section 3). This is the full research surface
and CV-era legacy; the canonical serving path is predict_service above.

### 7. The 45-Service Supervised Stack

`supervisor/manifest.py` defines a topologically-sorted process inventory.
`base_specs()` (`supervisor/stack_specs.py`) returns 45 `ProcSpec` entries,
numbered `m1_producer` through `m41_public_splits` with gaps at `m3` and
`m28` (verified: `from supervisor.stack_specs import base_specs;
len(base_specs())` == 45). The table below is a representative slice, not
the full roster:

| Process | Port | Role |
|---|---|---|
| `m1_producer` | -- | Produces calibrated envelopes per sport |
| `m1_api_paper` | 8099 | Auto-API (read-only predict store) |
| `m1_api_boards` | 8098 | Boards API for the UI |
| `m1_ui` | 3000 | Next.js dashboard |
| `m1_paper` | -- | Paper-trading loop |
| `m1_line_daemon` | -- | Closing-line snapshot capture for CLV |
| `m6_ingame_loop` | -- | In-game repricer loop |
| `m2_inplay` | -- | In-play odds capture |
| `m4_selfimprove` | -- | Self-improve ratchet |
| `m7_ingame_refresh` | -- | In-game state refresh |
| `m5_autonomy_monitor` | -- | Autonomy health monitor |
| `m8_ci_cadence` | -- | CI cadence runner |
| `m2_inplay_capture` | -- | In-play state capture |
| `m10_best_bets_compute` | -- | Best-bets computation |
| `m11_ingame_pred_tick` | -- | In-game prediction tick |
| `m12_pm_paper_tick` | -- | Paper-trading tick |
| `m13_props_pred_tick` | -- | Props prediction tick |

Readiness probes decide when a process is READY (not merely alive):
`tcp-port-open`, `http-200`, `heartbeat-file-fresh`, or `none`. Restart
policy is capped exponential backoff. The capture / in-game / self-improve
daemons are independent branches with no `depends_on` edges: a dead feed
is one red status entry, and the rest of the stack keeps running.

`boot.ps1` brings up the full local stack. Before launching the supervisor
it runs a fail-closed governance preflight (honesty linter, provenance,
concurrency, pkl integrity, leak audit, parity). The preflight is
decision-only: it never authorizes a bet and never moves money. Real-money
placement is **default-DENY** and requires a separate explicit human flip.

### 8. The Parity Matrix

`scripts/platformkit/parity_matrix.py` is a fail-closed green/red grid
over `SPORTS x {census, manifest, feature_spec}`. It runs in seconds
with no torch and no app boot.

State at the last recorded run (a private tool; the run was not repeated for this page):

```
                 census     manifest   feature_spec
basketball_nba   green      green      green
mlb              green      green      green
soccer           green      green      green
soccer_intl      green      green      green
tennis           green      green      green
                 ------------------------------
PARITY: GREEN (0 red cells)
```

A dimension a sport has not built yet is `n/a` (gray) and does NOT fail
the gate. A dimension that is present-but-broken is red and DOES fail
(`parity_matrix.py:131-163`).

---
<!-- nav-footer -->
**Navigate:** [Up: guide index](README.md) - [Part one](01_ARCHITECTURE.md) - [Home](../../README.md)
