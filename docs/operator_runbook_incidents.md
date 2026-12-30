# Operator Runbook: Incidents and Tool List

> **Status:** record of the NBA paper workflow as it stood in July 2026; not the current workflow. Checked 2026-12-30.

Part of [operator_runbook.md](operator_runbook.md), moved here on 2026-12-30 to keep both pages short. It covers what to do when a part fails, and the list of tools.

**On this page:** [6. Incident response](#6-incident-response) - [7. Reference: shipped operator tools](#7-reference-shipped-operator-tools)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

---

## 6. Incident response

### "A daemon died"

```bash
# 1. Identify
python scripts/daemon_watchdog.py --once
# 2. Watchdog auto-restarts if heartbeat / process check fails; manual restart:
#    look up restart_cmd in scripts/daemon_registry.json and run it.
# 3. Confirm heartbeat refreshes:
ls -la data/cache/daemon_heartbeats/
```

If a daemon restarts more than 3 times in a rolling hour the watchdog stops
restarting it and fires a critical alert — investigate before un-rate-limiting.

### "Alert spam in alerts.md"

Alerts are already de-duplicated. If a single check is still flooding:

```bash
# Look for the offending alert source
tail -200 vault/Improvements/alerts.md | grep "source="
# Confirm dedup window is sane (default 60 min per identical alert key)
grep ALERT_DEDUP src/alerts/discord_webhook.py
```

### "Predictions look stale"

```bash
# 1. Check predictions cache freshness
ls -lt data/cache/predictions_cache_*.parquet | head -3
# 2. Freshness check
python -m tests.test_R30_W4_data_freshness
# 3. Force a rebuild: the script named here in July 2026 (build_predictions_cache.py) is no longer in the
#    private repository; run the evening stage again instead
python scripts/daily_workflow.py evening
```

### "Bankroll mismatch"

```bash
# 1. Compare ledger sum vs bankroll snapshot
python scripts/reconcile_settlements.py --days 7
# 2. Verify backup integrity
python scripts/ledger_insurance.py --verify
# 3. If the live file is corrupted, restore the most recent backup (see Section 5 of operator_runbook.md)
```

### "Drift jumped"

```bash
# 1. Read the drift report
cat data/cache/drift_today.json | python -m json.tool | head -60
# 2. If status == BLOCKED, the prediction cache will refuse to write — fix root cause first
# 3. If only minor drifts, monitor; if major drifts persist >3 days, schedule a retrain
```

### "I lost track of what's running"

```bash
# All daemon names + last heartbeat ages
python scripts/daemon_watchdog.py --once
# All today's recs vs settled
python scripts/live_rec_tracker.py --report --days 1
# Open dashboard
python scripts/mobile_html_server.py --port 8766
# browse http://localhost:8766/operator
```

---

## 7. Reference: shipped operator tools

| Tool                                    | Purpose                              |
|-----------------------------------------|--------------------------------------|
| `scripts/daily_workflow.py`             | Cron-able evening + morning driver   |
| `scripts/operator_dashboard.py`         | HTML page assembler                  |
| `/operator` route in `mobile_html_server.py` | HTTP serving of dashboard       |
| `vault/TONIGHT.md`                      | Auto-generated daily brief           |
| `vault/Improvements/alerts.md`          | Layered alert log (warn / critical)  |
| `scripts/live_recommendation_engine.py` | Live ranked, sized, filtered recs    |
| `M2_FAMILY_USE_MLP=1`                   | Multitask MLP m2_family override     |
| `scripts/ledger_insurance.py`           | Daily backup / restore / verify      |
| `scripts/nightly_cleanup.py`            | Cache + snapshot prune               |
| Probe archiver               | Old probe rollup into archive        |
| `scripts/daemon_watchdog.py`            | 28-daemon restart loop               |
| `scripts/daemon_registry.json`          | Watchdog config                      |
| `scripts/reconcile_settlements.py`      | Ledger vs box-truth audit            |
| `scripts/live_rec_tracker.py`           | Snapshot + settle + report per day   |
| `scripts/feature_drift_detector.py`     | Per-feature KS / z-score drift       |
| `scripts/nba_injury_report_scraper.py`  | Parquet injury feed                  |
| `scripts/recover_line_killed.py`        | Refund / reprice line_killed bets    |
| `scripts/place_bet.py`                  | Append a bet row to the ledger       |


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
