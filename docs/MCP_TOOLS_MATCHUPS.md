# CourtVision MCP tools: similar players, matchups, win probability, injuries

> **Status:** reference page to [MCP_TOOLS.md](MCP_TOOLS.md), checked against that page 2026-12-30. The server is in the private repository.

## Tool: `comparables`

**Purpose:** The K nearest players to a target by **RMS-normalized Euclidean distance** over
shared attribute percentiles. "Statistically similar profile" -- descriptive, never a
projection.

**Parameters:**

| name | type | required | description |
|------|------|----------|-------------|
| `sport` | string | yes | `nba` \| `mlb` \| `soccer` \| `tennis` |
| `player` | string | yes | target player name (fuzzy-matched) |
| `k` | integer | no | neighbors to return (default 5) |

**Example call:**
```json
{"name": "comparables", "arguments": {"sport": "nba", "player": "Nikola Jokic", "k": 5}}
```

**Example envelope** (`ok`):
```json
{
  "status": "ok",
  "category": "player_comparables",
  "sport": "nba",
  "source_artifact": "data/cache/profiles/nba_player_profiles.parquet",
  "as_of": "2026-07-23T...",
  "player": "Nikola Jokic",
  "entity_id": 203999,
  "k": 5,
  "floor": 5,
  "neighbors": [
    {"entity_id": 201142, "entity_name": "Kevin Durant", "distance": 12.4831, "n_attrs": 18,
     "attributes_used": [{"attribute": "ts_pct", "description": "true shooting %"}]}
  ],
  "note": "statistically similar profile (Euclidean over shared percentile attributes) -- descriptive only, never a projection"
}
```

**Failure modes:**
- `no_data` -- no player parquet built for the sport (clone), or the name resolves to no
  unique entity.
- `ambiguous` -- name matches 2+ distinct players (`candidates` list).
- `refused` -- target has fewer than `floor` (=5) registered attributes on file, OR no
  candidate clears the >=5 shared-attribute intersection floor (`entity_id` + `floor`
  echoed). This is an honesty gate, not an error: a thin profile is never distance-padded
  with guessed values.

**Source-artifact provenance:** `data/cache/profiles/<sport>_player_profiles.parquet`
(kind=`player` rows only). Distance is `sqrt(mean(delta**2))` over shared non-null
percentiles; attribute descriptions enriched from
`domains/<domain>/profiles/attribute_registry.py` (presentation-only).

---

## Tool: `matchup_preview`

**Purpose:** Descriptive matchup preview -- a fan-out envelope wrapping 8 sub-resolvers
(win prob, both team profiles, style matchup, both injury reports, both schedule contexts),
each quoted verbatim under its own block. **Not a betting recommendation.** The overall
status stays `ok` even when individual blocks are `no_data`; `blocks_ok` / `blocks_absent`
name which landed.

**Parameters:**

| name | type | required | description |
|------|------|----------|-------------|
| `sport` | string | yes | `nba` \| `mlb` \| `soccer` \| `tennis` |
| `home` | string | yes | home team |
| `away` | string | yes | away team |
| `date` | string | no | optional `YYYY-MM-DD` (default today, UTC) |

**Example call:**
```json
{"name": "matchup_preview", "arguments": {"sport": "nba", "home": "LAL", "away": "BOS", "date": "2025-11-01"}}
```

**Example envelope** (overall `ok`, most blocks absent on a clone):
```json
{
  "status": "ok",
  "category": "matchup_preview",
  "sport": "nba",
  "source_artifact": "scripts/platformkit/intel_query/compose_matchup.py",
  "as_of": "2026-07-23T...",
  "home": "LAL", "away": "BOS", "date": "2025-11-01",
  "blocks": {
    "win_prob": {"status": "no_data", "category": "winprob", "source_artifact": "scripts/platformkit/predict_matchup.py", "note": "predict_matchup produced no JSON: ...corpus unavailable..."},
    "home_profile": {"status": "no_data", "category": "team_profile_summary", "...": "..."},
    "away_profile": {"status": "no_data", "...": "..."},
    "style_matchup": {"status": "no_data", "category": "style_matchup", "...": "..."},
    "home_injury_report": {"status": "no_data", "category": "edge_facts_injury_report", "...": "..."},
    "away_injury_report": {"status": "no_data", "...": "..."},
    "home_schedule_context": {"status": "no_data", "...": "..."},
    "away_schedule_context": {"status": "no_data", "...": "..."}
  },
  "blocks_ok": [],
  "blocks_absent": ["win_prob", "home_profile", "away_profile", "style_matchup",
                    "home_injury_report", "away_injury_report", "home_schedule_context", "away_schedule_context"],
  "note": "DESCRIPTIVE matchup preview assembled from independently fail-closed sub-resolvers -- each block carries its own source_artifact/as_of; a block's own no_data/refused/not_supported marks it absent without failing the overall preview. No forecast/$ edge claim beyond win_prob's own quoted probability.",
  "edge_claimed": false
}
```
When caches are present, an `ok` block (e.g. `win_prob`) appears in `blocks_ok` and carries
the full sub-envelope of the corresponding standalone tool.

**Failure modes:** The preview itself effectively never fails -- it returns `ok` if it ran.
Absence lives **inside** the blocks (`blocks_absent`). Read each block's own `status` before
quoting it. A `style_matchup` block for an unwired sport returns `not_supported` inside the
block.

**Source-artifact provenance:** the composer authors nothing -- top-level `source_artifact`
is the composer module; each block cites its own artifact
(`predict_matchup.py`, `<sport>_team_profiles.parquet`, VERIFIED style claim stores,
`injury_facts_<sport>.jsonl`, the games calendar).

---

## Tool: `win_probability`

**Purpose:** Calibrated **pre-game (or in-game) win probability**, quoted verbatim off
`predict_matchup.py` (run as a subprocess -- authors no new number). Pass `ingame_state`
for a live re-priced number.

**Parameters:**

| name | type | required | description |
|------|------|----------|-------------|
| `sport` | string | yes | `nba` \| `mlb` \| `soccer` \| `tennis` |
| `home` | string | yes | home team/player |
| `away` | string | yes | away team/player |
| `ingame_state` | object | no | live score state; **must be complete for the sport or it is silently ignored** and pregame is returned |

**Required `ingame_state` keys per sport (all must be present):**
- `nba` / `wnba` / `soccer`: `elapsed`, `home_score`, `away_score`
- `mlb`: `inning`, `half` (`"top"`|`"bottom"`), `home_score`, `away_score`
- `tennis`: `sets_home`, `sets_away` (optional `games_home`, `games_away`, `surface`)

An incomplete state is dropped, not rejected -- check the response for `ingame` vs
`ingame_note` to tell which path ran.

**Example call:**
```json
{"name": "win_probability", "arguments": {"sport": "mlb", "home": "NYY", "away": "BOS",
  "ingame_state": {"inning": 7, "half": "top", "home_score": 3, "away_score": 2}}}
```

**Example envelope** (`ok`, with caches present):
```json
{
  "status": "ok",
  "category": "winprob",
  "sport": "mlb",
  "source_artifact": "scripts/platformkit/predict_matchup.py",
  "as_of": "2026-07-23T...",
  "home": "NYY", "away": "BOS",
  "edge_claimed": false,
  "framing": "calibrated probability, not a dollar edge or beat-the-market claim",
  "pregame": {"p_home_win": 0.5412, "...": "..."},
  "ingame": {"p_home_win": 0.6180, "...": "..."},
  "p_home_win": 0.6180,
  "state_bucket": "mlb_mid_close",
  "bucket_calibration": {"can_price": true, "state_bucket": "mlb_mid_close", "...": "..."}
}
```
On a fresh clone (no forecast corpus), `predict_matchup` prints a plain "corpus unavailable"
line and this returns `no_data` cleanly.

**Data as-of.** At the MCP boundary (`tools.handler_for`, module
`scripts/platformkit/mcp_server/served_asof.py`) an `ok` winprob envelope's `as_of` is the date
of the newest PLAYED row in the input corpus the predictor reads (not the call time), e.g.
`"as_of": "2026-07-12"` for an MLB Elo whose current corpus ends there. Added fields:
`served_at` (the call time, formerly in `as_of`), `input_artifact` (repo-relative inputs),
`as_of_source` (`input_max_played_date` | `input_max_date_unfiltered` | `input_mtime` |
`no_played_rows` | `input_unreadable` | `unknown`; `input_mtime` only for a readable input
with no date column; a dated input with zero played rows or any read error gives `as_of` null
and `unknown`, never `fresh`), `stale_threshold_days` and `staleness_status` (`stale` | `fresh` | `unknown`;
stale when the input is older than the sealed per-sport literal: 7 days nba/wnba/mlb/npb/kbo,
14 days soccer/soccer_intl/tennis). The number is still returned: a stale answer is labelled,
never refused. Callers of `resolver_registry.resolve` outside the MCP server still see the call
time in `as_of`.

**Failure modes:**
- `no_data` -- predict_matchup exited nonzero, timed out (60s), or produced no JSON
  (including the clone "corpus unavailable" case). `note` carries the stdout/stderr tail.
- Incomplete `ingame_state` does **not** fail -- it is silently dropped and the response
  carries `ingame_note` (not `ingame`) with the same `p_home_win` as omitting it.

**Source-artifact provenance:** `scripts/platformkit/predict_matchup.py` ->
`domains/<sport>/predictor.py`. The probability, `framing`, `edge_claimed`, and any
component blocks are quoted verbatim. This is a **calibrated probability, not a dollar
edge** (see the [never-do](MCP_TOOLS.md#what-this-server-will-never-do) section).

---

## Tool: `injury_report`

**Purpose:** Newest-first injury-status rows for a team or player, verbatim off the fact
store, with a **7-day staleness gate**.

**Parameters:**

| name | type | required | description |
|------|------|----------|-------------|
| `sport` | string | yes | `nba` \| `mlb` \| `soccer` \| `tennis` |
| `team_or_player` | string | yes | a team name or a player name (resolver filters verbatim) |

**Example call:**
```json
{"name": "injury_report", "arguments": {"sport": "nba", "team_or_player": "Trae Young"}}
```

**Example envelope** (`ok`):
```json
{
  "status": "ok",
  "category": "edge_facts_injury_report",
  "sport": "nba",
  "source_artifact": "data/cache/edge_engine/injury_facts_nba.jsonl",
  "as_of": "2026-07-22T09:14:00+00:00",
  "team": null, "player": "Trae Young", "matched_entity": "Trae Young",
  "n": 1,
  "rows": [
    {"player_name": "Trae Young", "team": "Atlanta Hawks", "status": "Questionable",
     "detail": "right shoulder", "report_date": "2026-07-22", "source": "...",
     "source_url": "...", "fetched_at": "2026-07-22T09:14:00+00:00"}
  ]
}
```

**Failure modes:**
- `no_data` -- injury facts store not built in this clone; OR neither team nor player
  supplied; OR zero rows matched (`note` echoes the query); OR matched rows carry no
  parseable timestamp.
- `refused` -- the newest matched row is older than the 7-day staleness bound (`as_of` =
  that row's timestamp; `note` gives the age). A stale injury answer is worse than none.

**Source-artifact provenance:** `data/cache/edge_engine/injury_facts_<sport>.jsonl` via
`facts_store.path_for`. Rows are read verbatim (`player_name`, `team`, `status`, `detail`,
`report_date`, `source`, `source_url`, `fetched_at`); capped at 50.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
