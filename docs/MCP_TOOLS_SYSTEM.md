# CourtVision MCP tools: receipts, maintenance, health

> **Status:** reference page to [MCP_TOOLS.md](MCP_TOOLS.md), checked against that page 2026-12-30. The server is in the private repository.

## Tool: `analytics_receipts`

**Purpose:** The verified-analytics receipts ledger. `kind` selects the view. Fail-closed:
absent artifact -> `no_data`; artifact not stamped `edge_claimed:false` -> `refused`;
receipt older than 48h -> `refused`.

**Parameters:**

| name | type | required | description |
|------|------|----------|-------------|
| `kind` | string (enum) | yes | `attribution` \| `claim_survival` \| `verification` \| `contradictions` \| `system_map` |
| `sport` | string | no | sport or `all` (default `all`) |

`kind` meanings: `attribution` (which card produced which claim), `claim_survival` (how many
claims survive re-grading), `verification` (independent-corpus re-checks), `contradictions`
(claims that disagree -- can be a large payload, the full conflict dump, no paging),
`system_map` (how the pieces connect).

**Example call:**
```json
{"name": "analytics_receipts", "arguments": {"kind": "claim_survival", "sport": "all"}}
```

**Example envelope** (`ok`, `claim_survival`; shape only, the values are illustrative):
```json
{
  "status": "ok",
  "category": "analytics_claim_survival",
  "sport": "all",
  "source_artifact": "data/cache/analytics_verify/claim_survival.json",
  "as_of": "2026-07-23T00:12:00+00:00",
  "honest_note": "DECAYED means stop trusting that card",
  "n_cards_total": 84, "n_eligible": 61,
  "verdict_counts": {"SURVIVING": 52, "DECAYED": 6, "INSUFFICIENT": 23},
  "survival": {"7d": 0.93, "30d": 0.88, "60d": 0.85},
  "decayed_cards": ["..."], "insufficient_cards": ["..."]
}
```
(Other kinds return their own fields -- e.g. `verification` returns
`overall`/`n_verified`/`n_discrepant`/`checks`; `system_map` returns
`n_nodes`/`n_edges`/`nodes`; `attribution` returns `families`/`cards`/`receipt`;
`contradictions` returns `conflicts`/`by_family_consistency`.)

**Failure modes:**
- `not_supported` -- `kind` not one of the five (`note` lists the valid set).
- `no_data` -- the analytics-verify artifact is absent/unreadable in this clone; OR a
  filtered lookup (`family=`, `card_id=`, `stat=`) matched no row.
- `refused` -- the artifact is missing an explicit `edge_claimed:false` stamp, has no
  parseable `generated_at`/`as_of`, or is older than the 48h staleness bound.

**Source-artifact provenance:** `data/cache/analytics_verify/{attribution_rollup,
claim_survival,sentinel_report,contradiction_report,system_map}.json`. Every number is read
verbatim -- recomputation is each producer's own job, never done here.

---

## Tool: `run_burst`

**Purpose:** **Executes a maintenance burst** -- takes minutes, hits the network, writes to
disk. Not a query. Runs the one-shot burst in a single RSS-guarded process and returns the
report. Prefer `system_health` for a read that touches nothing.

**Parameters:**

| name | type | required | description |
|------|------|----------|-------------|
| `steps` | string | no | comma list: `line_snapshot,settle_sweep,pnl_bestbets,analytics_verify,feed_health,freshness_sla` (`line_snapshot`, `settle_sweep` and `feed_health` are network/slow) |
| `skip_slow` | boolean | no | run only the cheap local-only steps (`pnl_bestbets`, `analytics_verify`, `freshness_sla`) |

**Example call:**
```json
{"name": "run_burst", "arguments": {"skip_slow": true}}
```

**Example envelope** (`ok`):
```json
{
  "status": "ok",
  "started": "2026-07-23T...",
  "steps": [
    {"name": "pnl_bestbets", "status": "ok", "secs": 1.4, "rss_mb_after": 210},
    {"name": "analytics_verify", "status": "ok", "secs": 3.1, "rss_mb_after": 240},
    {"name": "freshness_sla", "status": "ok", "secs": 0.6, "rss_mb_after": 244}
  ],
  "edge_claimed": false,
  "honest_note": "..."
}
```
If the burst aborts (e.g. an RSS guard trips), `status` is `aborted` and `aborted_reason`
is set.

**Failure modes:** `aborted` -- the RSS guard tripped or a step raised. On a fresh clone the
cheap steps run but the payload is largely empty (nothing to summarize). The three network
steps require live connectivity and local corpora.

**Caution:** This is the only non-read-only tool -- it fetches over the network and writes
`data/`. Do not fire it on a recruiter clone. Use `skip_slow: true` (or a `steps` subset) to
avoid the minutes-long network work.

**Source-artifact provenance:** writes/refreshes
`data/cache/analytics_verify/burst_report.json` and the per-step outputs. The top-level
`status` field is added at the MCP boundary (the underlying `burst_run` report has no
`status` of its own).

---

## Tool: `system_health`

**Purpose:** Cheap **read-only** status -- last burst report, freshness-SLA summary, and
fleet on/off state. No network, no compute; reads cached JSON only. UNITS only, no $/edge.

**Parameters:** none.

**Example call:**
```json
{"name": "system_health", "arguments": {}}
```

**Example envelope** (`ok`, fleet off by design, blocks absent on a clone):
```json
{
  "status": "ok",
  "category": "system_health",
  "source_artifact": ["data/frontend/ops/freshness_sla.json"],
  "as_of": "2026-09-01T00:00:00+00:00",
  "parts_as_of": {"data/frontend/ops/freshness_sla.json": {"as_of": "2026-09-01T00:00:00+00:00", "as_of_source": "key:generated_at"}},
  "staleness_days": 29.6, "staleness_days_source": "as_of",
  "fleet_on": false,
  "fleet_phase": null,
  "burst_report": {"status": "no_data", "source_artifact": "data/cache/analytics_verify/burst_report.json", "note": "absent"},
  "freshness": {"overall": "green", "n_red": 0, "n_daemons": 5, "generated_at": "2026-09-01T00:00:00Z"},
  "honest_note": "cheap reads only; no live probe. UNITS only, no $/edge.",
  "note": "absent on this box: data/cache/analytics_verify/burst_report.json, .bot_state/live_status.json"
}
```
When caches exist, `burst_report` is the last `run_burst` report, `freshness` is
`{overall, n_red, n_daemons, generated_at}`, and `fleet_on`/`fleet_phase` reflect
`.bot_state/live_status.json`.

**Failure modes:** `status: ok` while at least one of the three source files is present;
`source_artifact` lists the files actually read, `as_of` is the OLDEST present part's as-of
(its own as_of/generated_at/updated_at/created_at key, else the file mtime; `parts_as_of` says
which), and missing parts are named in `note`. All three absent -> `status: no_data` with a
note. Absence also still shows in each block (an inline `{status:"no_data", source_artifact, note}`).
`fleet_on: false` is the **by-design** resident-server default, not an error.

**Source-artifact provenance:** `data/cache/analytics_verify/burst_report.json`,
`data/frontend/ops/freshness_sla.json`, `.bot_state/live_status.json` (all repo-relative,
anchored to the repo root). It replays the **last** `run_burst` report -- it does not
refresh `feed_health` itself.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
