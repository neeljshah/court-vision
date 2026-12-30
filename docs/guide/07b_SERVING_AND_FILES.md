# Run and Monitor, part two: quick checks, serving and files

> **Status (2026-12-30): part of the private operator runbook, mid-2026.** Sections 5 to 7 and the file list of
> [Run and monitor](07_RUN_AND_MONITOR.md). The commands were not rerun for this page.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

## 5. Progress at a glance

Here is the fastest read-out without opening a browser:

```powershell
# Is the stack running? What died?
Get-Content data\frontend\ops\supervisor_status.json | python -m json.tool

# Latest self-improve verdict (last 5 cycles):
Get-Content data\frontend\improve_ledger.jsonl -Tail 5

# Is the PIPELINE_ENABLED sentinel present?
Test-Path data\cache\improve\PIPELINE_ENABLED

# Is autostart registered?
Get-ScheduledTask -TaskName "NBA-AI-Stack-Autostart" -ErrorAction SilentlyContinue |
    Select-Object State, TaskName
```

From the UI, the one-line summary is always the `LiveIndicator` at the top of
`/system`. Green `ALL SERVICES READY` means all 45 services passed their probes.
Amber `DEGRADED` means at least one independent branch failed (the serving spine
may still be healthy -- check the OpsPanel). Grey `IDLE` means the supervisor
status file is stale (stack is not running).

---

## 6. Production serving and rebuild note

`go.ps1` sets the environment variable `NBA_AI_UI_CMD=npm run start` before
calling `boot.ps1`. This means the UI is served from the **production build**
(pre-compiled static assets), not from the Next.js development server. The
production build is stable and does not corrupt stylesheets under load.

A production build must exist in `webapp/`. If it does not (first clone, or after
a front-end change), build it once:

```powershell
cd webapp
npm install       # first time only
npm run build     # compiles to webapp/.next/
cd ..
```

You only need to rebuild after editing files under `webapp/`. Prediction logic,
daemons, and API routes under `predict_service/` or `scripts/platformkit/` do not
require a front-end rebuild.

If you want the hot-reloading dev server instead (slower start, auto-refreshes on
file changes):

```powershell
# Override the UI command before calling go.ps1:
$env:NBA_AI_UI_CMD = "npm run dev"
.\go.ps1
```

For a read-only view without starting any daemons (just the UI + boards API):

```powershell
.\view_local.ps1        # opens :3000 (UI) + :8098 (boards)
.\view_local.ps1 -Stop  # stops those two processes only
```

---

## 7. Headless / server mode

If you do not want the Next.js UI (for example on a remote machine or a dedicated
server):

```powershell
.\boot.ps1 -NoUI    # skips m1_ui entirely; services on :8098 and :8099 still run
```

To abort boot if any governance gate fails (instead of booting paper with a
warning):

```powershell
.\boot.ps1 -StrictGovernance
```

To preview the full dependency plan without starting anything:

```powershell
.\boot.ps1 -DryRun
```

---

## Where to look in the repo

| File | Purpose |
|---|---|
| `go.ps1` | One-command start: arms sentinel, calls boot.ps1, opens UI |
| `stop.ps1` | One-command stop: drains supervisor and all children |
| `boot.ps1` | Core boot: governance preflight, then supervisor hand-off |
| `register_autostart.ps1` | Gate 2 (autostart): preview / register / unregister the logon task |
| `watchdog_autostart.ps1` | Outer watchdog: re-runs boot.ps1 if the supervisor process dies |
| `view_local.ps1` | Read-only view: UI + boards API only, no daemons |
| `supervisor/manifest.py` | 45-service DAG: ProcSpec, RestartPolicy, ReadinessSpec, topo sort |
| `supervisor/stack_specs.py` | Concrete process inventory: commands, ports, heartbeat paths |
| `supervisor/supervisor.py` | Supervisor class: boot(), supervise(), drain(), HeartbeatReaper |
| `supervisor/health.py` | Readiness probe implementations (TCP, HTTP 200, heartbeat-fresh) |
| `governance/run_governance.py` | Preflight: runs the six checks of section 2, [part one](07_RUN_AND_MONITOR.md) |
| `governance/realmoney_gate.py` | Gate 3 (real-money): default-DENY + eligibility + signed token |
| `scripts/platformkit/improve/pipeline_flag.py` | Gate 1 (self-improve): PIPELINE_ENABLED sentinel check |
| `scripts/platformkit/gateway/gateway.py` | Gateway face registry + RAIL_REAL_MONEY_ENABLED=False constant |
| `data\frontend\ops\supervisor_status.json` | Live per-service state: all_ready, pid, restarts (local) |
| `data\frontend\improve_ledger.jsonl` | Append-only self-improve verdict log (local) |
| `logs\m9_supervisor.out` | Supervisor stdout log |
| `logs\watchdog_autostart.log` | Watchdog restart history |
| `webapp/app/(terminal)/system/page.tsx` | Now a redirect stub; the original page had: LiveIndicator, OpsPanel, GateMatrix, ratchet |
| `webapp/app/(terminal)/models/page.tsx` | Now a redirect stub; the original page had: BssDeltaChart, ShipTimeline, CLV corpus status |

---
<!-- nav-footer -->
**Navigate:** [Up: guide index](README.md) - [Part one](07_RUN_AND_MONITOR.md) - [Home](../../README.md)
