# Operator Runbook

> **Status:** record of the NBA paper workflow as it stood in July 2026; not the current workflow. Checked 2026-12-30.

**On this page:** [TL;DR](#tldr) - [1. Architecture (ASCII)](#1-architecture-ascii) - [2. Daily timeline (Eastern Time)](#2-daily-timeline-eastern-time) - [3. Files to open (operator questions)](#3-files-to-open-operator-questions) - [4. Cron setup (copy-paste)](#4-cron-setup-copy-paste) - [5. Common operations](#5-common-operations) - [6. Incident response](#6-incident-response) - [7. Reference: shipped operator tools](#7-reference-shipped-operator-tools) - [Hard rules](#hard-rules)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

Guide to the earlier NBA paper-workflow tooling. It is kept as a
record: no real money has been placed, and the forward paper series that has run since
2026-10-06 is described in [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 5.

> **Paper only.** Every bet, stake and bankroll figure below is a paper record.
> No real money has ever been placed and no real order has been sent.
> What would have to be true before that changes is in [GO_LIVE_GATES.md](GO_LIVE_GATES.md).

---

## TL;DR

1. **Every morning**: open `vault/TONIGHT.md` (kept fresh by `vault_dashboard_daemon`, continuous).
2. **Cron drives the day**: `scripts/daily_workflow.py evening` runs at 7pm ET,
   `scripts/daily_workflow.py morning` runs at 8am ET.
3. **Dashboard**: `python scripts/mobile_html_server.py --port 8766`, then
   browse `http://localhost:8766/operator`.
4. **Alerts**: tail `vault/Improvements/alerts.md` — everything urgent lands there.
5. **Record paper entries**: `python scripts/place_bet.py --player ... --stat ... --line ... --side ... --book ... --odds ... --stake ...`.

Everything below is detail you only need when something deviates from the happy
path.

---

## 1. Architecture (ASCII)

```
                                 +---------------------------------+
                                 |  scrapers (always-on daemons)   |
                                 |   - nba_injury_report_scraper   |
                                 |   - fetch_live_prop_lines       |
                                 |   - nba_lineup_daemon           |
                                 |   - clv_tracker_daemon          |
                                 |   - middle_finder_daemon        |
                                 |   - line_move_detector          |
                                 |   - bankroll_monitor_daemon     |
                                 +-----------------+---------------+
                                                   |
                                                   v
                          +------------------------+------------------------+
                          |     orchestrator: daily_workflow.py             |
                          |     (cron: evening @ 7pm, morning @ 8am)        |
                          +-----+----------+--------+--------+-------+------+
                                |          |        |        |       |
              +-----------------+          |        |        |       +----------------+
              v                            v        v        v                        |
  +-------------------------+   +----------+--+  +--+------+  +-----------+           |
  | predictions_cache_*.par |-->| live_rec_   |->| ledger  |->| settle    |--> CLV    |
  | (m2_family + prop)      |   | engine.py   |  | _.csv   |  | _daemon   |    track  |
  +-------------------------+   +-------------+  +---------+  +-----------+           |
                                       |              ^                               |
                                       v              | place_bet.py                  |
                                +-------------+       |                               |
                                | operator    |-------+                               |
                                | dashboard   |<--------- alerts.md <-----------------+
                                | /operator   |
                                +-------------+
                                       ^
                                       |
                                +-------------+         +-------------------+
                                | TONIGHT.md  |<--------| vault_dashboard_    |
                                +-------------+         | daemon (continuous) |
                                                        +-------------------+
```

Daemons feed the prediction caches and lines. The orchestrator drives the
recommendation engine and writes a daily snapshot. The operator reads
`/operator` + `TONIGHT.md`, picks paper entries, records them with `place_bet.py`, and the post-game
path writes the outcome. The CLV arrow (closing-line value) is the design. A result could be recorded without a closing price,
and no closing-line value against Pinnacle had been measured as of 2026-10-23.

---

## 2. Daily timeline (Eastern Time)

| Time      | What runs                                            | What to check                       |
|-----------|------------------------------------------------------|-------------------------------------|
| Continuous | All 28 daemons (`scripts/daemon_registry.json`)     | `daemon_watchdog.py --once`         |
| Continuous | `nba_injury_report_scraper.py` (every ~15 min)      | `data/cache/nba_injuries_<date>.parquet` |
| 7:00 pm   | `daily_workflow.py evening`                          | `vault/Improvements/daily_workflow.md` |
| 7:00 pm   | live_rec_tracker `--snapshot` (today's recs)         | `data/cache/rec_tracker/rec_snapshot_<date>.json` |
| 7:00 pm   | Dashboard cache refreshed                            | `data/cache/operator_dashboard_snapshot.html` |
| Game time | Operator records paper entries via `place_bet.py`    | `data/pnl_ledger.csv` row appended  |
| Post game | `auto_settle_daemon` settles bets from quarter-box   | ledger row goes `pending` -> `won/lost/push` |
| 2:00 am   | `nightly_cleanup.py --commit`                        | `data/cache/nightly_cleanup_<date>.json` |
| 2:00 am   | `ledger_insurance.py --backup`                       | `data/backups/pnl_ledger.csv.<date>.gz` |
| 2:15 am   | `feature_drift_detector.py`                          | `data/cache/drift_today.json`       |
| 8:00 am   | `daily_workflow.py morning`                          | `data/cache/operator_dashboard_snapshot.html` refreshed |
| 8:00 am   | `live_rec_tracker --settle <yesterday>`              | `data/cache/rec_tracker/rec_settled.parquet` |
| 8:00 am   | `reconcile_settlements.py --days 1`                  | `data/cache/reconcile_<date>.json`  |

If a row is missing from the table above, the cron probably did not fire —
check Task Scheduler / cron logs first, then `vault/Improvements/alerts.md`.

---

## 3. Files to open (operator questions)

| Question | File to open |
|----------|--------------|
| "What are today's paper selections?" | `vault/TONIGHT.md` (top section: tonight's ranked recs) |
| "What does the system see right now?" | `http://localhost:8766/operator` |
| "Did yesterday's recs win?" | `python scripts/live_rec_tracker.py --report --days 7` |
| "Is anything broken?" | `vault/Improvements/alerts.md` (newest at top) |
| "Are settlements correct?" | `data/cache/reconcile_<yesterday>.json` |
| "Have features drifted?" | `data/cache/drift_today.json` |
| "Is my ledger backed up?" | `python scripts/ledger_insurance.py --list` |
| "Are the daemons alive?" | `python scripts/daemon_watchdog.py --once` |
| "What changed in the last batch?" | `git log --oneline -20` + `vault/Improvements/Tracker Improvements Log.md` |
| "What's the current bankroll?" | `data/cache/bankroll_state.json` |

---

## 4. Cron setup (copy-paste)

### Windows Task Scheduler (XML)

Save as `nba_evening.xml`, then `schtasks /Create /XML nba_evening.xml /TN "NBA Evening Workflow"`.

```xml
<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <Triggers>
    <CalendarTrigger>
      <StartBoundary>2026-05-26T19:00:00</StartBoundary>
      <ScheduleByDay><DaysInterval>1</DaysInterval></ScheduleByDay>
      <Enabled>true</Enabled>
    </CalendarTrigger>
  </Triggers>
  <Actions Context="Author">
    <Exec>
      <Command>[path to python.exe]</Command>
      <Arguments>scripts/daily_workflow.py evening</Arguments>
      <WorkingDirectory>[path to the repository]</WorkingDirectory>
    </Exec>
  </Actions>
</Task>
```

Duplicate the file for 8:00 am with `<Arguments>scripts/daily_workflow.py morning</Arguments>`.

### Linux crontab

```cron
# m h dom mon dow command  (all times America/New_York)
0 19 * * * cd /workspace/nba-ai-system && python scripts/daily_workflow.py evening >> logs/daily_workflow.log 2>&1
0 8  * * * cd /workspace/nba-ai-system && python scripts/daily_workflow.py morning >> logs/daily_workflow.log 2>&1
0 2  * * * cd /workspace/nba-ai-system && python scripts/nightly_cleanup.py --commit >> logs/nightly_cleanup.log 2>&1
5 2  * * * cd /workspace/nba-ai-system && python scripts/ledger_insurance.py --backup --keep 60 >> logs/ledger_backup.log 2>&1
15 2 * * * cd /workspace/nba-ai-system && python scripts/feature_drift_detector.py --out data/cache/drift_today.json >> logs/drift.log 2>&1
* * * * * cd /workspace/nba-ai-system && python scripts/daemon_watchdog.py --once >> logs/watchdog.log 2>&1
```

### Always-on (run once at boot)

```bash
# Dashboard HTTP server (serves /operator)
nohup python scripts/mobile_html_server.py --port 8766 > logs/mobile_html.log 2>&1 &

# Injury feed (interval-controlled internally)
nohup python scripts/nba_injury_report_scraper.py --daemon > logs/injury_scraper.log 2>&1 &

# Live recommendation engine ad-hoc (manual when slate changes mid-day)
python scripts/live_recommendation_engine.py --bankroll 1000 --top 10
```

---

## 5. Common operations

### Enable the multitask-MLP m2_family path

```bash
# Linux / mac
export M2_FAMILY_USE_MLP=1
python scripts/live_recommendation_engine.py --bankroll 1000 --top 10
```

```powershell
# Windows
$env:M2_FAMILY_USE_MLP = '1'
python scripts/live_recommendation_engine.py --bankroll 1000 --top 10
```

Default is the multi5 ensemble at `data/models/m2_family/`. With the env var
set, it loads `data/models/m2_family_mlp/` instead. Unset the var to revert.

### Run live recommendations on-demand

```bash
python scripts/live_recommendation_engine.py \
  --bankroll 1000 --top 10 --min-edge 0.05 \
  --exclude-books PP
```

### Restore a ledger backup

```bash
# Inspect
python scripts/ledger_insurance.py --list
python scripts/ledger_insurance.py --verify --date 2026-05-26

# Dry-run (always do this first)
python scripts/ledger_insurance.py --restore 2026-05-26

# Commit
python scripts/ledger_insurance.py --restore 2026-05-26 --commit
```

The pre-restore live file is preserved as `pnl_ledger.csv.pre_restore_<ts>`
in `data/`.

### Void a DNP settlement

```bash
# Identify mismatch
python scripts/reconcile_settlements.py --days 3 --out data/cache/reconcile.json
# Look for "player_dnp_but_settled" rows -> use bet_id with the void tool
# (the void path lives inside auto_settle_daemon; manually edit the ledger
# row's status to 'void' then re-run reconcile to confirm clean.)
```

### Recover a line_killed bet

```bash
# List all killed bets
python scripts/recover_line_killed.py --list

# Refund a specific bet (idempotent)
python scripts/recover_line_killed.py --refund <bet_id>

# Refund every line_killed older than 24h (dry-run first)
python scripts/recover_line_killed.py --refund-all
python scripts/recover_line_killed.py --refund-all --commit

# Try to replace with a fresh line at the same threshold
python scripts/recover_line_killed.py --reprice <bet_id>
```

### Refresh the drift report

```bash
python scripts/feature_drift_detector.py --features all --current-days 14 \
  --out data/cache/drift_today.json
```

Status will be `OK` or `BLOCKED` with a reason string and per-feature
`stable / drift_minor / drift_major` classes.

---

## 6. Incident response

What to do when a daemon dies, alerts repeat, predictions go stale, or the paper bankroll does not add up. Moved to [operator_runbook_incidents.md](operator_runbook_incidents.md#6-incident-response).

## 7. Reference: shipped operator tools

One line per tool, such as `scripts/operator_dashboard.py`, which builds the operator page. Moved to [operator_runbook_incidents.md](operator_runbook_incidents.md#7-reference-shipped-operator-tools).

---

## Hard rules

- **Never** bypass `place_bet.py` to put rows in the ledger by hand.
- **Never** delete files under `data/pnl_ledger.csv`, `data/models/`,
  `data/nba/`, or `data/backups/`. `nightly_cleanup.py` already protects
  these — do not "help" it.
- **Never** push to remote without confirming `reconcile_settlements.py --days 1`
  is clean.
- **Always** dry-run `--restore` and `--refund-all` first; commit only after
  inspecting the output.
- **Always** check `vault/Improvements/alerts.md` before running anything
  marked "force / rebuild / recover".


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
