# Live Engine v2: troubleshooting, tests and files

> **Status:** reference page to [LIVE_ENGINE_V2.md](LIVE_ENGINE_V2.md), written in spring 2026; test counts are from that time and were not re-run.

> **Repository layout note.** Files named here under `src/`, `api/`, `domains/`, `tests/`, `data/` and most of `scripts/` are in the private repository; reviewers can request read access.

## Webhook setup

```powershell
pwsh scripts/setup_discord_webhook.ps1 -WebhookUrl "https://discord.com/api/webhooks/.../..."
```

Persists `DISCORD_ALERT_WEBHOOK` to your User environment block and
fires a test alert via `src/notifications/webhook_alerts.py`.

## Daemon watchdog

Live Engine v2 is registered in `scripts/daemon_registry.json` as
`live_orchestrator` with a 10s heartbeat (`heartbeat_optional: true`
because it's a multi-task asyncio process). The standard
`scripts/daemon_watchdog.py` will detect a hung process and restart it.

## Coexistence with legacy daemon

This engine runs **in parallel** to `scripts/live_inplay_daemon.py`
(the 5-minute snapshot poller). Both share the same canonical
snapshot dir (`data/live/`) and projection helper
(`src.prediction.live_engine.project_from_snapshot`). The legacy
daemon continues to drive the in-play ledger CSV; v2 drives the
real-time bet ranker + dashboard. Opt in to v2 by launching the
orchestrator — there is no rip-out of the legacy path.

## NBA API v3 wrapper

`scripts/nba_api_v3_patch.py` exposes three robust wrappers:

| Function | Endpoint |
|----------|----------|
| `fetch_pbp_v3(game_id)`     | `PlayByPlayV3` |
| `fetch_matchups_v3(game_id, period=None)` | `BoxScoreMatchupsV3` |
| `fetch_box_v3(game_id)`     | `BoxScoreTraditionalV3` + `BoxScoreAdvancedV3` |

Each respects the project-wide 0.6s rate limit, backs off on 403/429/timeout,
and patches `src.data.nba_api_headers_patch` on import.

Smoke test:
```
python scripts/nba_api_v3_patch.py 0042500315
```

## Troubleshooting

**Dashboard shows "Waiting for first snapshot…"**
The 30-sec snapshot poll hasn't completed yet. Wait ≤ 30s, or check
`data/live/` for fresh files.

**No bets appear in the Top Bets pane**
Either (a) no book line for the projected players has been scraped
yet (check `data/lines/<date>_*.csv`), or (b) all gate-passing bets
are below the `emit_floor_ev` (default 1%). Toggle
`DecisionEngine(emit_floor_ev=0.0)` to confirm.

**`aiohttp not installed; cannot run parallel_scraper`**
Install once into the conda env:
```
<python> -m pip install aiohttp rich
```

**Webhook env var not picked up by Python**
PowerShell `[Environment]::SetEnvironmentVariable(..., 'User')` only
affects NEW processes. Close + reopen your terminal, or set
`$env:DISCORD_ALERT_WEBHOOK = '<url>'` in the current session.

**SIGINT (Ctrl-C) on Windows doesn't gracefully stop**
Windows asyncio has no `add_signal_handler` for SIGINT. Send two
Ctrl-Cs; the asyncio run loop falls back to KeyboardInterrupt.

## Test coverage

| Suite | Count |
|-------|-------|
| `tests/test_event_bus.py` | 7 |
| `tests/test_latency_optimizer.py` | 9 |
| `tests/test_nba_api_v3_patch.py` | 8 |
| `tests/test_live_engine_v2_pollers.py` | 6 |
| `tests/test_live_engine_v2_reactive.py` | 8 |
| `tests/test_live_engine_v2_ui.py` | 7 |
| `tests/test_live_engine_v2_integration.py` | 3 |
| **Total** | **48** |

Plus 60 legacy tests across `test_live_engine.py`,
`test_live_inplay_daemon.py`, `test_live_alerts.py`,
`test_live_dashboard.py`, `test_data_live.py`, `test_live_factors.py`
passed at that time.

## Files shipped

| Path | Purpose |
|------|---------|
| `src/live/__init__.py`           | new package |
| `src/live/event_bus.py`          | asyncio pub/sub |
| `src/live/latency_optimizer.py`  | LRU + coalescer + probes |
| `src/live/alert_dedup.py`        | cooldown + delta + digest |
| `src/prediction/reactive_projector.py` | event-driven reprojection |
| `src/prediction/decision_engine.py`    | EV ranker + tiers |
| `scripts/nba_api_v3_patch.py`    | v3 endpoint wrappers |
| `scripts/pbp_poller.py`          | 10s PBP fetcher |
| `scripts/lineup_tracker.py`      | 30s matchup fetcher |
| `scripts/parallel_scraper.py`    | async multi-book scraper |
| `scripts/box_snapshot_poller.py` | 30s box-score poller |
| `scripts/live_dashboard_v2.py`   | rich TUI |
| `scripts/setup_discord_webhook.ps1` | webhook helper |
| `scripts/live_orchestrator.py`   | entry point |
| `scripts/daemon_registry.json`   | watchdog registration (edited) |

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
