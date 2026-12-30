# Data Schema: Video Files, Database, Other Sports and Live Feeds

> **Status:** reference for the private data files, last fully reviewed 2026-07 and corrected 2026-12-30.

Part of [data_schema.md](data_schema.md), moved here on 2026-12-30 to keep both pages short. It covers the game video folders, the database tables, the data files of the other sports and the live feeds.

**On this page:** [8. Game Video Data — data/games/](#8-game-video-data--datagames) - [9. PostgreSQL Schema — database/schema.sql](#9-postgresql-schema--databaseschemasql) - [9b. Multi-Sport Platform Corpora -- data/domains/<sport>/](#9b-multi-sport-platform-corpora----datadomainssport) - [10. Live Data Feeds](#10-live-data-feeds)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

---

## 8. Game Video Data — `data/games/`

Each subdirectory contains one game's assets:

```
data/games/gsw_lakers_2025/
├── clip.mp4                  # Original broadcast video
├── tracking_data.csv         # Per-frame tracking output
├── shot_log.csv              # Detected shots
├── possessions.csv           # Possession aggregates
├── features.csv              # ML-ready feature matrix
└── benchmark_results.json    # Quality metrics from last run
```

Game clips currently available (24 game directories, excluding `_templates`):
- `atl_ind_2025/`, `bos_mia_2025/`, `cavs_gsw_2016_finals_g7/`
- `den_gsw_playoffs/`, `gsw_lakers_2025/` + 19 more

---

## 9. PostgreSQL Schema — `database/schema.sql`

Twelve core tables designed for production-scale storage of all system outputs.

```sql
-- Key table relationships
teams (team_id PK)
    ← players (team_id FK)
    ← games (home_team_id, away_team_id FK)

games (game_id PK)
    ← tracking_frames (game_id FK)
    ← possessions (game_id FK)
    ← shots (game_id FK)
    ← game_lineups (game_id FK)
    ← model_predictions (game_id FK)

players (player_id PK)
    ← tracking_frames (player_id FK)
    ← shots (player_id FK)
    ← player_identity_map (player_id FK)
```

**Indexes:** `game_date`, `team_id`, `player_id`, `season` — optimized for dashboard queries, lineup lookups, and model backtests.

---

## 9b. Multi-Sport Platform Corpora -- `data/domains/<sport>/`

The sport-blind platform stores one parquet per corpus stem named in
`domains/<sport>/ingest_manifest.py`. Each source carries a `leak_class` (when it
becomes known relative to the event) and an `sla_minutes` freshness target. These
are the provenance contract -- a builder asserts a feature only ever reads a
`pre_game` / `reference` source.

### Leak classes (the as-of contract)

| leak_class | Meaning | May feed a pregame feature? |
|---|---|---|
| `pre_game` | known before tip/first-pitch/kickoff | yes |
| `reference` | slowly-updated static (e.g. park factor, player registry) | yes |
| `in_game` | revealed during play (e.g. per-quarter linescores) | in-game conditioning only |
| `post_game` | only known after the event (final box, settlement) | NO -- training labels only |

`asof_*` corpora are derived from `post_game` raw box but are themselves
`pre_game` **by construction** (snapshot-before-update; see
`scripts/platformkit/asof_common.py`). The label columns (`home_win`,
`target_home_win`, `target_over25`, `winner`) are `post_game` labels, never
features.

### Per-sport corpus stems (file = `data/domains/<sport>/<stem>.parquet`)

| Sport | pre_game / reference stems | post_game / in_game stems |
|---|---|---|
| `basketball_nba` | games, odds, asof_features, asof_box_extra, asof_runvar | linescores (in_game), player_boxscores, espn_boxscores, postmortem |
| `mlb` | games, games_current, odds, pitchers, asof_features, asof_park (ref) | player_gamelogs, espn_boxscores, postmortem |
| `soccer` | matches, odds, asof_features, asof_xg_proxy, espn_club_priors (ref) | match_stats, espn_matchstats, espn_player_stats, postmortem |
| `tennis` | matches, wta_matches, odds, asof_features, asof_hold, asof_return, players (ref) | match_stats, postmortem |

### Normalized team-odds event -- `OddsEvent` (`odds_provider/base.py`)

| Field | Type | Description |
|---|---|---|
| `event_id` | str | venue-native id (ESPN event id / Kalshi `event_ticker` / Polymarket id) -- NOT the NBA `game_id` |
| `sport` | str | sport key (nba / mlb / soccer / soccer_intl / tennis) |
| `home`, `away` | str | team / player display names |
| `commence_time` | str | ISO start (or venue close_time) -- the key for true-close certification |
| `prices` | dict | `{venue: {home, away, [spread], [total]}}`; decimal odds > 1.0 |
| `source` | str | provider name (espn / kalshi / polymarket) |
| `as_of` | str | ISO-8601 UTC capture timestamp |

### Normalized player prop -- `PropLine` (`odds_provider/prop_base.py`)

| Field | Type | Description |
|---|---|---|
| `sport`, `event_id`, `match` | str | sport key, venue event id, match label |
| `player`, `team` | str | player name, team (nullable) |
| `stat` | str | canonical stat (via `canon_stat()`; unknown labels pass through) |
| `line` | float | over/under line value |
| `over_price`, `under_price` | float | DECIMAL odds (> 1.0) -- both `None` for DFS pick'em |
| `payout_type` | str | `"sportsbook"` (true two-sided) or `"dfs_pickem"` (flat multiple) |
| `source`, `as_of` | str | provider name, ISO-8601 UTC capture timestamp |

### Price-history tick schemas -- `data/cache/`

**Pregame line tick** (`line_history/<sport>/<date>.jsonl`, via
`snapshot.write_quotes`): the captured `MarketQuote` rows carry `game_id`,
`market_type`, `side`, `odds` (decimal), `devigged_prob` (Shin no-vig fair prob),
`captured_at` (ISO UTC), `commence_time`, and an `is_true_close` flag set when the
tick landed inside the 30-min lock window before tip.

**In-play tick** (`inplay_history/<sport>/<date>.jsonl`, canonical flat YES-prob):

| Field | Type | Description |
|---|---|---|
| `sport` | str | sport key |
| `game_id` | str | venue-native game id |
| `venue` | str | kalshi / polymarket / espn |
| `market_type` | str | "moneyline" (default) etc. |
| `side` | str | which team/outcome the YES prob is for |
| `ticker` | str | venue contract ticker |
| `prob` | float | implied probability in `[0, 1]` (out-of-range -> skipped) |
| `ts` | str | ISO-8601 UTC capture timestamp |
| `phase` | str | always `"in_play"` |

A `_freshness.json` sidecar per sport carries `{last_capture_ts, last_n_ticks}`,
advanced only on a successful poll.

---

## 10. Live Data Feeds

The intervals are targets from the design. A scheduled job is not proof of an update: capture had outages, DraftKings was blocked
when last checked in June 2026, and the paid odds service used at first was dropped on 2026-07-22
([KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)).

| Feed | File | Target interval | Contents |
|------|------|-----------|----------|
| Injuries (NBA official) | in-memory + cache | 6h | Player injury status, expected return |
| Injuries (Rotowire) | in-memory + cache | 30min | Injury/lineup news feed |
| Prop lines (DK/FD) | in-memory + cache | 15min | Current player prop O/U + juice |
| Betting lines (opening/current) | in-memory + cache | 1h | Spread + total opening vs. current |
| Referee assignments | in-memory + cache | 24h | Tonight's ref crew + historical tendencies |


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
