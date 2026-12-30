# CourtVision MCP -- Tool Reference

> **Status:** private software, tool list checked against the code 2026-12-30. This page has the main tool, the player
> report, the answer format and the limits. More: [similar players, matchups, injuries](MCP_TOOLS_MATCHUPS.md) and
> [receipts, maintenance, health](MCP_TOOLS_SYSTEM.md).

The CourtVision MCP server exposes the **fail-closed sports-intelligence engine** over
stdio JSON-RPC 2.0. It is a thin, honest interface on top of the answer engine
(`scripts/platformkit/answers/resolver_registry.py`) and its sibling resolvers -- it
**authors no numbers**. Every tool reads a value verbatim off a named source artifact,
or fails closed. The binding client rules are in
[docs/AI_CONSUMER_CONTRACT.md](AI_CONSUMER_CONTRACT.md); the no-edge rule is
.claude/rules/no-edge-claims.md *(private repository)*.

- **Server entry:** `python -m scripts.platformkit.mcp_server.server` (registered as
  `courtvision` in `.mcp.json`; launch from repo root).
- **Wire protocol:** newline-delimited JSON-RPC 2.0 -- `initialize`, `tools/list`,
  `tools/call`, `ping`, `notifications/*`. No `mcp` SDK dependency.
- **9 main tools:** `ask`, `scouting_report`, `comparables`, `matchup_preview`,
  `win_probability`, `injury_report`, `analytics_receipts`, `run_burst`,
  `system_health`. Five read-only extras are listed in [MCP_SERVER.md](MCP_SERVER.md#tools).
- **Every result is an envelope** carrying `status` + `source_artifact` + `as_of`.
  Honor `status` verbatim (see the [Envelope Contract](#envelope-contract) below).
- **Availability note:** the server ships with the private distribution and is not in the
  public repository. `data/` and `vault/` are gitignored there too, so on a bare private clone many
  tools return `no_data` by design. `ask` with an `atlas_card`, `mechanism_effect`, or
  edge-language (`refused`) query works from committed artifacts; the rest need the
  local caches built. `no_data` / `not_supported` are **honest successes**, never errors.

Paths shown in `source_artifact` are **repo-relative** -- rejoin against the runtime repo
root; a `data/cache/...` path meaning the local cache is absent on a fresh clone.

**On this page:** [Tool: ask](#tool-ask) - [Tool: scouting_report](#tool-scouting_report) - [Tool: comparables](#tool-comparables) - [Tool: matchup_preview](#tool-matchup_preview) - [Tool: win_probability](#tool-win_probability) - [Tool: injury_report](#tool-injury_report) - [Tool: analytics_receipts](#tool-analytics_receipts) - [Tool: run_burst](#tool-run_burst) - [Tool: system_health](#tool-system_health) - [Envelope Contract](#envelope-contract) - [What this server will never do](#what-this-server-will-never-do)

---

## Tool: `ask`

**Purpose:** Universal front door -- route any natural-language sports question through the
fail-closed answer engine (`resolver_registry.resolve`). Covers 27 registered categories
(player_stat, rating_attribute, concept_rating, prediction_winprob, calibration_number,
historical_result, mechanism_effect, ranking, injury_report, news_context,
schedule_context, scouting_report, comparables, matchup_preview, verified_claims,
atlas_card, h2h_history, conditional_winprob, player_comparison, streaks, prediction_quality, system_map, edge_language and four analytics
receipts). The query is classified into exactly one category (or you may force one).

**Parameters:**

| name | type | required | description |
|------|------|----------|-------------|
| `query` | string | yes | the natural-language question |
| `sport` | string | no | `nba` \| `mlb` \| `soccer` \| `tennis` (default `nba`) |
| `category` | string | no | force a category, bypassing `classify()` |

**Example call:**
```json
{"name": "ask", "arguments": {"query": "show me the atlas card for mlb inning 1", "sport": "mlb"}}
```

**Example envelope** (`atlas_card` -- works on a private clone without `data/`, off the committed manifest):
```json
{
  "status": "ok",
  "category": "atlas_card",
  "sport": "mlb",
  "source_artifact": "scripts/platformkit/analytics_showcase/out/atlas_calibration_manifest.json",
  "as_of": "2026-09-16T22:17:04.659068+00:00",
  "entity": "mlb inning 1",
  "card_path": "docs/img/atlas/calibration/mlb_inning_1.png",
  "key_numbers": {"n": 3589, "model_ece": 0.0768, "market_ece": 0.0716},
  "floors": "n>=30 rows required for a checkpoint/band card to render (declared floor, not tuned to today's data)",
  "descriptive_only": true,
  "edge_claimed": false
}
```

**Example envelope** (`mechanism_effect` -- values from one of the two ledger rows for this hypothesis; the slope is above 1, so the finding is in the AMPLIFYING direction, not the claimed compression):
```json
{
  "status": "ok",
  "category": "mechanism_effect",
  "sport": "nba",
  "source_artifact": "domains/basketball_nba/knowledge/validation_ledger.jsonl",
  "as_of": "2026-07-22T...",
  "hypothesis": "clutch_usage_compression",
  "findings": [
    {"verdict": "CONFIRMED_LOCAL", "effect_local": 0.5031, "n": 8164, "p": 0.0,
     "corpus": "player_boxscores_2024_25_2025_26", "note": "regression slope of clutch_share~overall_share = 1.5031 (r=0.546, n=8164); slope<1 means high-usage share compresses in clutch"}
  ],
  "framing": "LOCAL single-corpus finding(s) -- not a market-beating or causal claim"
}
```

**Failure modes:**
- `not_supported` -- no resolver registered for the classified type (`category` is `null` or
  unknown). Stop; do not improvise. `note` lists the registered categories.
- `no_data` -- the backing artifact is absent/empty (e.g. `calibration_number` on a clone
  where `vault/` is gitignored). Say NO_DATA; never fill from model memory.
- `refused` -- edge/ROI/retracted-number language (`edge`, `roi`, `+ev`, `18.38`, `0.119`,
  `78.11`, ...). `source_artifact` cites `.claude/rules/no-edge-claims.md`.
- `ambiguous` -- multiple entities/mechanisms match; a `candidates` list is returned.
  Disambiguate before answering.

**Source-artifact provenance:** one declared artifact per category, in
`resolver_registry.RESOLVERS` (e.g. `data/cache/profiles/<sport>_*_profiles.parquet` for
stats, `domains/<sport>/knowledge/validation_ledger.jsonl` for mechanisms,
`scripts/platformkit/analytics_showcase/out/atlas_*_manifest.json` for atlas cards). If a
branch omits `source_artifact`, the server backfills it from that registry entry.

---

## Tool: `scouting_report`

**Purpose:** Multi-axis descriptive scouting **vector** for one player -- per-concept
rating + percentile, an NBA shooting facet, and top raw-attribute percentiles. Axes are
reported independently and **never collapsed into one score**. Descriptive only, no
prediction.

**Parameters:**

| name | type | required | description |
|------|------|----------|-------------|
| `sport` | string | yes | `nba` \| `mlb` \| `soccer` \| `tennis` |
| `player` | string | yes | player name (fuzzy-matched) |
| `top_n` | integer | no | raw-attribute axes to return (default 8) |

**Example call:**
```json
{"name": "scouting_report", "arguments": {"sport": "nba", "player": "LeBron James", "top_n": 8}}
```

**Example envelope** (`ok`):
```json
{
  "status": "ok",
  "category": "scouting_report",
  "sport": "nba",
  "kind": "player",
  "player": "LeBron James",
  "source_artifact": "data/cache/profiles/nba_player_profiles.parquet",
  "as_of": "2026-07-20T14:03:11+00:00",
  "answerable": true,
  "concept_axes": [
    {"axis": "rim_pressure", "status": "ok", "rating": 88.4,
     "rating_scale": "weighted-percentile composite in [0,100] (higher = stronger on this concept)",
     "percentile": 96.1, "rank": 12, "pool_n": 305, "n": 71, "confidence": "high",
     "status_mix": {"...": "..."},
     "citation": {"concept_registry": "domains.basketball_nba.concepts.concept_registry",
                  "signals": ["...", "..."],
                  "source_artifact": "data/cache/profiles/nba_player_profiles.parquet"}},
    {"axis": "spacing", "status": "not_in_pool", "pool_n": 305,
     "note": "player absent from this concept's ranking (below its min-n floor or no signals)",
     "citation": {"...": "..."}}
  ],
  "shooting_facet": {"status": "OK", "...": "..."},
  "raw_attributes": {"status": "ok", "top_n": 8, "source_artifact": "data/cache/profiles/nba_player_profiles.parquet",
    "attributes": [{"attribute": "drives_per_75", "percentile": 91.2, "raw_value": 14.7, "n": 71, "status": "..."}]},
  "injury_context": {"injury_facts": {"status": "no_data", "...": "..."},
                     "mlb_injury_recency": {"status": "not_applicable", "...": "..."}},
  "axes_hit": {"concepts": 6, "concepts_total": 9, "shooting_facet": true, "raw_attributes": true},
  "note": "DESCRIPTIVE multi-axis scouting vector -- each axis reported with its own rating, percentile, and citation; axes are NEVER combined into one score. No forecast/$ claim.",
  "edge_claimed": false,
  "computed_at": "2026-07-23T..."
}
```

**Failure modes:**
- `no_data` -- sport has no wired concept registry (`note` lists available sports); OR the
  player resolves on **no axis** (`answerable: false`, `missing` names the miss: `0/N`
  concept ratings, no shooter facet, no raw rows); OR the profiles parquet is absent on a
  clone.
- `ambiguous` -- name matches 2+ distinct `entity_id`s (`candidates` list). Narrow the query.

**Source-artifact provenance:** `data/cache/profiles/<sport>_player_profiles.parquet`
(`as_of` = parquet mtime -- a season snapshot, no live-freshness SLA). Concept ratings come
from `contracts.answer_superlative` (one weight formula, never re-derived here); shooting
facet from `compose_profile` (NBA VERIFIED claims).

---

## Tool: `comparables`

The nearest players by profile, never a projection: [full reference](MCP_TOOLS_MATCHUPS.md#tool-comparables).

---

## Tool: `matchup_preview`

Eight blocks about one game, each with its own status: [full reference](MCP_TOOLS_MATCHUPS.md#tool-matchup_preview).

---

## Tool: `win_probability`

One calibrated probability, before or during a game: [full reference](MCP_TOOLS_MATCHUPS.md#tool-win_probability).

---

## Tool: `injury_report`

Newest injury rows, refused when older than 7 days: [full reference](MCP_TOOLS_MATCHUPS.md#tool-injury_report).

---

## Tool: `analytics_receipts`

Five views of the claim checks, refused when older than 48 hours: [full reference](MCP_TOOLS_SYSTEM.md#tool-analytics_receipts).

---

## Tool: `run_burst`

The one tool that writes files and uses the network: [full reference](MCP_TOOLS_SYSTEM.md#tool-run_burst).

---

## Tool: `system_health`

A cheap status read: [full reference](MCP_TOOLS_SYSTEM.md#tool-system_health).

---

## Envelope Contract

Every tool result is a JSON object carrying a `status`, plus `category`, `source_artifact`,
and `as_of` on any answer with a number. **Honor `status` verbatim -- never soften it into a
hedge.**

| status | meaning | how the caller must respond |
|--------|---------|-----------------------------|
| `ok` | the backing artifact answered | use the numbers **verbatim**; cite `source_artifact` + `as_of`. Do not re-round or re-derive. |
| `no_data` | the artifact is absent/empty/zero-row | say **NO_DATA** and name the reason; do **not** fill the gap from model memory. |
| `not_supported` | no resolver registered for this question type | say NOT_SUPPORTED and **stop**; never improvise. |
| `refused` | edge/ROI/retracted-number language, or a stale receipt | **refuse**; cite `.claude/rules/no-edge-claims.md`. |
| `ambiguous` | multiple candidates match | disambiguate (a `candidates` list is provided) before answering. |
| `error` | a handler raised (wrapped by the server; `isError: true`) | surface the error; the loop never crashes. |

Common fields: `category` (the resolver category), `sport`, `source_artifact`
(**repo-relative** -- rejoin against the runtime repo root), `as_of` (ISO-8601 UTC;
for pinned artifacts this is the file mtime -- the answer is only as fresh as that file),
and, where relevant, `edge_claimed: false` / `framing` / `note`. Numbers are quoted exactly
as the resolver returned them.

**Binding client rules** (from [docs/AI_CONSUMER_CONTRACT.md](AI_CONSUMER_CONTRACT.md)):
route every sports question through a tool, never model memory; quote numbers verbatim;
cite artifact + as-of on every number; apply refusal rules verbatim; never mix engine
numbers with model-memory numbers in one answer.

---

## What this server will never do

This is a **calibrated predictor and verified-analytics engine, not a betting-edge / ROI
product.** The following are refused by design, and no tool will ever return them:

- **No dollar edge / ROI / profit / bankroll claim, and no "beat the market / beat the
  close" claim.** Any query using that language classifies to `edge_language` and returns
  `status: refused` citing `.claude/rules/no-edge-claims.md`. `win_probability` returns a
  **calibrated probability only** (`edge_claimed: false`); every descriptive tool carries
  `edge_claimed: false`.
- **No retracted measurement artifacts as current numbers.** The strings `18.38`, `0.119`,
  `+54%`/`54%`, `78.11`, `8.94`, `54.57` are hard-blocked in `ask` and never re-surfaced --
  they exist only inside explicit retraction context in
  [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).
- **No fabricated values to cover a gap.** An absent artifact is `no_data`, an unregistered
  question is `not_supported`, a thin/stale profile is `refused`. An honest NO_DATA / REJECT
  is a **success**, not a failure.
- **No number without provenance.** Every returned number names its `source_artifact` and
  `as_of`; the engine authors nothing it cannot cite.

The honest, defensible claim is: **calibrated forecasts that match or trail the devigged
close, plus verified, adversarially-audited analytics receipts** -- never a profit claim.
