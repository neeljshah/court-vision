# Data and results for the other sports: American football, WNBA, NPB and KBO

> **Status (2026-12-30):** a companion to [SPORTS_COVERAGE.md](SPORTS_COVERAGE.md). The football section is from the October
> 2026 paper record. The other three are the inventory of 2026-07-10, moved here unchanged.
>
> **Repository layout note.** The data named here is private. None of these sports has a forecast scored against a
> closing price.

---

## NFL and college football

**What exists:** the paper desk followed 4 NFL and 17 college football games on Kalshi between 6 and 22 October 2026. That
is enough to test the recording, not to judge anything.

- **NFL:** my fitted model scored one game, on 6 October, and did very badly. Its Brier score was 0.9895 in the early,
  middle and late parts of the game (0 is best, 1 is worst). The middle of the market's bid and ask scored about 0.12,
  0.04 and 0.01. The model was scored at 327, 180 and 282 moments, fewer than the market. One game gives no verdict
  ([scoreboard](evidence/forward/scoreboard/2026-10-06.json)). On the other three games it scored nothing.
- **College football:** there is no forecasting model here, so only the market's own prices could be scored.

| Day | NFL | College football | What happened |
|---|---:|---:|---|
| 6 October | 1 | 0 | NFL game settled, and scored by the fitted model |
| 9 October | 1 | 0 | the judging step was stopped before it finished |
| 10 October | 0 | 9 | the judging step refused: college football was not yet a declared sport |
| 13 October | 1 | 0 | no scoreboard: the scorer hit its time limit |
| 15 October | 0 | 3 | the night's run did not take place |
| 16 October | 1 | 2 | complete run; no game had complete enough records |
| 20 October | 0 | 1 | game not settled |
| 22 October | 0 | 2 | games not settled: the laptop was off |

Counts: [schedules](evidence/forward/schedules/). Reasons: [nightly receipts](evidence/forward/nights/) and
[section 5 of the packet](JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23). Every game:
[PAPER_DESK_RECORD.md](PAPER_DESK_RECORD.md).

**Tracking from TV footage:** earlier tries only. The field could not be placed in the frames tried
([where each sport stands](TRACKING.md)).

---

## WNBA

**Data on disk:** the shallowest per-player footprint of any built sport -- no player boxscores
and no play-by-play on disk. `cdn_backfill_states.parquet` (504 rows, 3 checkpoints/game across
168 games) carries lineup strings, team fouls, bonus state, and run-momentum flags; scoreboard/
linescore data spans 2024-05..2026-07 (~770 rows); context tables cover injuries, referee-crew foul
rates, schedule density, and attendance.

**Capture cadence:** cross-sport market loops (`line/inplay/depth` history, 20k lines / 200k ticks
/ 1.6k depth entries, 2026-07, Kalshi) -- the CDN checkpoint capture itself is snapshot-based (3
checkpoints/game), not a continuous tick feed.

**Claims/intelligence:** 8 VERIFIED claim rows (`wnba_claims`). Small in count, but the underlying
family set is real and shipped: `elo_pregame_strength`, `referee_crew_foul_rates`,
`schedule_density`, and `foul_bonus_ingame_states` are all `BUILT`.

**Model + vs-close verdict:** not in the current beat-the-close scoreboard run (offseason cadence
at time of writing); the pregame Elo gate and in-game foul/bonus blend are the sport's shipped
calibration surfaces.

**Biggest gap:** no player boxscores and no play-by-play means player-trait profiles (the NBA
atlas equivalent) are not derivable at all from what's on disk -- lineups exist only as 3
checkpoints per game, not a continuous state. **Closed classes:** none.

---

## NPB (Nippon Professional Baseball)

**Data on disk:** results-only. `npb_results.parquet` (3,976 rows, 2022-03..2026-07) carries date,
teams, scores, home-win flag, and tie flag -- 8 columns total, no player-, pitch-, or lineup-level
data of any kind.

**Capture cadence:** cross-sport market loops only (12.9k lines / 46.8k ticks / 883 depth entries,
since 2026-07-04, Kalshi) -- the results corpus itself updates game-by-game, not live-tick.

**Claims/intelligence:** 4 VERIFIED claim rows (half of the shared `npb_kbo_claims` store: team
win%, run-diff/game, home win%, away win%, `full_asof`). `team_strength_pregame` and
`ingame_base_model` are `BUILT` on top of that team-level table.

**Model + vs-close verdict:** not in the current beat-the-close scoreboard run; the team-strength
pregame gate and post-fix in-game base model are the sport's shipped surfaces.

**Biggest gap:** below team-game grain there is nothing -- no player, pitch, or lineup data, and
odds history only starts 2026-07-04, so anything requiring a longer market history is blocked.
**Closed classes:** none.

---

## KBO (Korea Baseball Organization)

**Data on disk:** results-only, the same 8-column shape as NPB (`kbo_results.parquet`, 3,263 rows,
2022-04..2026-07). One live-capture recipe has been proven but not yet run continuously: a single
Naver relay probe (`naver_relay_live_sample_2026-07-05.json`) confirmed live inning/base/out state
is reachable through that feed.

**Capture cadence:** cross-sport market loops (10.8k lines / 57k ticks / 1.6k depth entries, since
2026-07-04, Kalshi) plus daily slate/close-report snapshots (`data/domains/kbo/slate_*.json`). The
Naver relay live-state feed is **recipe-proven, not yet accruing** a persistent corpus.

**Claims/intelligence:** 4 VERIFIED claim rows (the other half of `npb_kbo_claims`: team win%,
run-diff/game, home win%, away win%). `team_strength_pregame` and `ingame_base_model` are `BUILT`.

**Model + vs-close verdict:** not in the current beat-the-close scoreboard run; same shipped
surfaces as NPB (team-strength pregame gate, in-game base model verdict).

**Biggest gap:** results-only below team-game grain, same as NPB -- but KBO additionally has a
proven-but-unbuilt path to a live base-out state corpus (the platform's #5-ranked unbuilt family,
porting the MLB GUMBO state-machine pattern to a live-daily sport). **Closed classes:** none.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
