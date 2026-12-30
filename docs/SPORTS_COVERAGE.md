# What data and results exist for each sport

> **Status (2026-12-30): a dated inventory.** The data counts are from 2026-07-10 and were not taken again. The results
> table is corrected to the 2026-09-24 recompute.
>
> **Repository layout note.** The data and the programs named here are private, so nothing on this page runs on a public
> clone. What does run is in [REPRODUCE.md](../REPRODUCE.md).

**On this page:** [NBA](#nba) - [MLB](#mlb) - [soccer, clubs](#soccer-club) - [soccer, national teams](#soccer-international----world-cup--national-teams) -
[tennis](#tennis-atp--wta) - [summary](#cross-sport-summary). American football, WNBA, NPB and KBO:
[SPORTS_COVERAGE_OTHER.md](SPORTS_COVERAGE_OTHER.md).

| Sport | Forecast before the game scored against the close | Update during the game | Paper games served, 6 to 22 October 2026 |
|---|---|---|---:|
| NBA | winner, total points | yes | 39 |
| MLB | winner, total runs | yes | 16 |
| Soccer | over/under 2.5 goals | half-time | 24 |
| Tennis | ATP match winner | after set 1 | 30 |
| NFL | none | [one paper game, scored very badly](SPORTS_COVERAGE_OTHER.md#nfl-and-college-football) | 4 |
| College football | none | none | 17 |
| WNBA, NPB, KBO | none | base models only | 0 |

Paper games are counted from the public [schedules](evidence/forward/schedules/); none reached a verdict
([day by day](PAPER_DESK_RECORD.md)). The July inventory itself is a private file.

Coverage is uneven on purpose. NBA and MLB have the most data, because they have the richest public play-by-play. WNBA,
NPB and KBO have results or a few checkpoints per game. The "biggest gap" lines are copied from the inventory.

**Claim totals** are VERIFIED rows counted from every `*_validation.json` summary under
`data/cache/intel_claims/` and `data/frontend/ops/`, `verdict == "VERIFIED"` only (matches the
scale in [`docs/ASK_SURFACES.md`](ASK_SURFACES.md)). Total across all stores: **101,104 VERIFIED
claim rows** as of 2026-07-10 (nearly double the 52,381 counted on 2026-07-07). The latest tracked
tally is 101,864 (2026-07-22, `scripts/platformkit/analytics_showcase/out/claims_corpus_meta.json`);
the per-sport counts on this page are the older 2026-07-10 snapshot. VERIFIED means the number
recomputes from its source, not that it predicts anything.

---

## NBA

**Data on disk:** the deepest corpus in the platform. `player_boxscores.parquet` (51,237 rows,
2024-10..2026-04, full season backfill landed 07-07), `games/odds/linescores.parquet` (1.3k-4.8k rows, 2022-10..2026-04, rest/b2b/
travel/ml/total/spread/quarter splits), possession-level tables (39.5k + 508.9k rows, transition/
second-chance/ATO/clutch flags), defender-matchup states (37,395 rows), and full play-by-play with
substitutions for 196 2025-26 games (~605 actions/game -- `data/cache/team_system/pbp/*.json`) plus
6,275 quarter-box files (~1,569 games, 2024-25 + 2025-26).

**Capture cadence:** `scripts/platformkit/capture/capture_nba.py` (boxscore/schedule capture) plus
the cross-sport `line_history` / `inplay_history` / `depth_history` loops
(`data/cache/{line,inplay,depth}_history/nba/`). In-play tick and depth-history are currently
**empty stubs for NBA** (offseason) -- the market-side capture only comes alive in-season.

**Claims/intelligence:** ~61,665 VERIFIED claim rows -- dominated by `nba_player_box_rate`
(59,268 rows) and `nba_team_box_rate` (2,160), plus the shooter-quality/canonical-shooter/profile/
schedule/fit-ingredient families (`nba_shooting_claims`, `nba_canonical_shooter_claims`,
`nba_shooter_profile_claims`, `nba_schedule_claims`, `nba_fit_ingredient_claims`,
`nba_fit_sweep_claims`, `nba_context_shooting_claims`, `nba_quality_claims`). This is also the
sport with the deepest composer layer -- `compose_best`/`compose_profile`/`compose_fit` in
[docs/ASK_SURFACES.md](ASK_SURFACES.md) are all NBA-first.

**Model + vs-close verdict:** moneyline **not resolved** (Brier 0.1735 vs close 0.1672, n=372, gap
+0.0063 -- the 95% CI includes 0, but the test is underpowered; MOV-aware Elo). Totals (O/U) **BEHIND** (RMSE
19.172 vs close 18.114, n=372, gap +1.058; the model does not see injuries or line-ups, and how much that explains was
not isolated).

**Biggest gap:** full pbp with substitutions covers only 196 games of 2025-26; no multi-season
sub-level pbp or shot x/y outside them. The `lineup_reconstruction` family (walk substitution
actions into a per-possession lineup table) is `PARTIAL` and is the platform's #1-ranked unbuilt
family -- on/off splits, gravity proxies, lineup-vs-lineup matchups, and shot-location spacing all
block on it. **Closed classes (do not reopen):** `ingame_hot_night`, `ingame_scheme_fit`.

---

## MLB

**Data on disk:** Statcast pitch-level (`statcast_fuller__{2022,2023}.parquet`, ~721k rows/season,
release speed/spin/zone/launch data), in-game pitch and at-bat state tables (2021-2026, count/
runners/outs/leverage/SP-fatigue-adjacent fields), 123 games of GUMBO live-tick capture (~104
ticks/game, 2026), a pre-Statcast-era odds+pitchers corpus (~28k rows, 2010-2021), and injury/
framing context (`catcher_framing_index.parquet` etc).

**Capture cadence:** `data/domains/mlb/gumbo_live/<pk>.jsonl` -- the live diffPatch capture loop
that also seeds the KBO/NPB in-game push described below. Cross-sport market capture:
`data/cache/{line,inplay,depth}_history/mlb/` (3.5k lines / 260k ticks / 2.2k depth entries,
2026-06/07 -- the deepest in-play tick coverage of any sport in the platform).

**Claims/intelligence:** ~21,377 VERIFIED claim rows -- `mlb_bullpen_fatigue_chains` (9,060, now
`BUILT`), `mlb_batter_rate` (7,452), and `mlb_pitcher_rate` (4,434) dominate, plus `mlb_team_rate`
(186), `mlb_tto_claims` (times-through-order, 4), and single-row-but-live families:
`catcher_framing_claims`, `umpire_zone_claims`, `platoon_split_claims`, `mlb_plate_discipline_claims`,
`mlb_pitcher_claims`.

**Model + vs-close verdict:** moneyline **TRAILS** (Brier 0.2429 vs close 0.239, n=13,992, gap
+0.0039 -- walk-forward MOV-Elo, 95% CI [+0.0028, +0.0051]; the model does not see the starting pitcher, which
may be part of the gap). Totals (O/U) **BEHIND** (RMSE 4.719 vs close 4.441,
n=1,679, gap +0.2777; the run-rate model does not see park, weather, starting pitcher or line-ups).

**Biggest gap:** the odds corpus (2010-2021) and the pitch-level corpus (2022-2026) are disjoint
-- no historical odds exist on disk for the Statcast era, so pitch-derived families cannot be
market-joined historically. **Closed classes:** `ingame_sp_velo_fatigue` (velocity-decline
in-game class -- REJECT, both NOT_TESTABLE and honest-REJECT arms closed), `mlb_pregame_stack_L3`.

---

## Soccer (club)

**Data on disk:** 400 matches of StatsBomb open event data (2015-2021, ~3,490 events/match --
possession IDs, play patterns, formations), a 25,834-row match-stats corpus (2015-2026, shots/SOT/
corners/fouls/cards/referee), and a 16,322-row odds corpus.

**Capture cadence:** cross-sport market loops write `line_history/soccer` (5,940 rows, 2026-06/07);
club-level in-play tick history is an **empty stub** -- club soccer's live conditioning is not yet
capturing.

**Claims/intelligence:** `sot_ratio_xg_proxy` and `pressing_intensity` (10-minute cuts) are
`BUILT`/`PARTIAL`; `soccer_referee_card_foul_profiles` is now `BUILT` (2,736 VERIFIED claim rows
across the 25,834-match corpus, as of 2026-07-10). Possession-value xG chains and formation/lineup
effects remain `UNBUILT`.

**Model + vs-close verdict:** O/U-2.5 **TRAILS** (Brier 0.2465 vs close 0.239, n=7,558, gap
+0.0076, 95% CI [+0.0059, +0.0092] -- EW-Poisson + finishing + pooled-Platt calibration vs the devigged Pinnacle close). This row
is provisional: the published run let a forecast use same-day results ([known limitations](KNOWN_LIMITATIONS.md)). 1X2
is **absent by design**: the football-data corpus carries O/U-2.5 prices only, no 1X2 closing odds
exist locally to devig against.

**Biggest gap:** the 400-match StatsBomb event window ends in 2021 and never overlaps the
25,834-match odds corpus -- none of the priced matches have event-level data, and the club in-play
tick stub is empty. **Closed classes:** `home_sot_replication`.

---

## Soccer (international -- World Cup / national teams)

**Data on disk:** the platform's deepest historical footprint by calendar span -- `results.parquet`
(49,477 matches, 1872-2026, scores/tournament/venue/neutral), `travel_scouting.parquet` (98,954
per-team-match rows, miles flown + venue altitude), and live FotMob capture (330 live + 38
backfilled 2026 matches with xG/xGOT/SOT-diff/big-chance-diff/momentum/red-card-state).

**Capture cadence:** the FotMob live loop is the sport's distinctive in-game feed -- keyless,
xG-grade, and the basis for the `live_xg_repricing` claim family. Market capture: 52 pregame lines
/ 127k in-play ticks / 1.6k depth entries (2026-06/07, Kalshi World Cup markets).

**Claims/intelligence:** ~1,461 VERIFIED claim rows -- `soccer_intl_team_travel_rate` carries 1,458
of them (travel/altitude conditioning), with strength/form/h2h claim families each contributing a
handful more. `team_strength_form_h2h`, `travel_altitude_conditioning`, and `live_xg_repricing` are
all `BUILT`.

**Model + vs-close verdict:** not in the current 4-sport beat-the-close scoreboard run (see
[Cross-sport summary](#cross-sport-summary) below for the sports that are measured); the strength/
form/h2h pregame gate and the live xG-repricing calibration are the sport's shipped surfaces.

**Biggest gap:** no historical odds before 2026-06 (52 pregame rows total) and only 38 xG-backfilled
matches against a 49,477-match results corpus -- the vast majority of the historical record is
scores-only, with no market or shot-quality context to join against it. **Closed classes:** none.

---

## Tennis (ATP + WTA)

**Data on disk:** `matches.parquet` (30,616 matches, 2015-2025, surface/level/round/ranks/score/
retirement), `match_stats.parquet` (59,312 rows, per-match serve lines -- aces, double faults,
1st/2nd serve win%, break points), and a 33,952-row odds corpus (2015-2025, bet365 + Pinnacle).
Point-by-point data is **absent** -- `data/cache/sackmann_pbp/` is an empty directory.

**Capture cadence:** in-play market capture is the heaviest of any sport measured here -- 39k
pregame lines / 119k in-play ticks / 767 depth entries (2026-07, Kalshi + Pinnacle).

**Claims/intelligence:** ~13,677 VERIFIED claim rows -- `tennis_fatigue_schedule_density` (10,914,
now `BUILT`) dominates, followed by `tennis_p1_match_context` (1,312) and `tennis_p2_match_context`
(1,346), plus `tennis_claims_v3`/`v4`, `hold_claims`, `h2h_claims`, and `h2h_index_claims`.
`hold_return_surface_splits`, `set_detail`, and `playstyles_h2h` are `BUILT`.

**Model + vs-close verdict:** match-win **BEHIND** (Brier 0.2177 vs close 0.2028,
n=7,374 ATP, gap +0.0149 -- surface-Elo + Platt calibration vs the devigged Pinnacle close). WTA runs its own live recalibrator (temperature T=1.36, holdout ECE
0.045 -> 0.019) -- a calibration win, reported as calibration, not a market row.

**Biggest gap:** true pressure-point splits (deuce sequences, break-point-as-played, tiebreak
sequencing) are not derivable at all without point-by-point data -- only match-aggregate serve
lines exist, so `pressure_aggregate_bp` stays `PARTIAL` and any point-order claim is out of reach
until that corpus exists. **Closed classes:** none.

---

## Other sports

NFL, college football, WNBA, NPB and KBO are in [SPORTS_COVERAGE_OTHER.md](SPORTS_COVERAGE_OTHER.md).

---
## Cross-sport summary

| Market | Measure (lower is better) | Games | My model | Closing price | Difference (95% interval) | Verdict in the record |
|---|---|---:|---:|---:|---|---|
| NBA winner | Brier | 372 | 0.1735 | 0.1672 | +0.0063 (-0.0042 to +0.0168) | MATCHES_CLOSE: not resolved, sample too small |
| NBA total points | RMSE | 372 | 19.17 | 18.11 | +1.06 (no interval) | BEHIND |
| MLB winner | Brier | 13,992 | 0.2429 | 0.2390 | +0.0039 (+0.0028 to +0.0051) | TRAILS_CLOSE |
| MLB total runs | RMSE | 1,679 | 4.72 | 4.44 | +0.28 (no interval) | BEHIND |
| Soccer over/under 2.5 goals | Brier | 7,558 | 0.2465 | 0.2390 | +0.0076 (+0.0059 to +0.0092) | TRAILS_CLOSE, provisional |
| Tennis (ATP) winner | Brier | 7,374 | 0.2177 | 0.2028 | +0.0149 (no interval) | BEHIND |

A positive difference means my model is worse. Intervals: [recompute of 2026-09-24](evidence/pregame/DM_RECOMPUTE_2026-09-24.md), with the bookmaker's margin
removed proportionally. With Shin's method the NBA close is 0.1666 and the difference +0.0069 (-0.0038 to +0.0175).

**The soccer row is provisional.** The published run let a forecast use results of matches played earlier on the
same day. A private diagnostic that removes this still trails the close by about 0.0074. A corrected public run is
pending ([known limitations](KNOWN_LIMITATIONS.md)).

**The NBA closing price** comes from saved ESPN odds, and it is not established that it is the final one. With 372
games the sample cannot tell the two forecasts apart; that is not the same as showing they are equal.

Late information (injuries, line-ups, starting pitchers, weather) may explain part of the gaps on totals and tennis. No
test here isolated how much.
**Claim corpus by sport** (VERIFIED rows, `data/cache/intel_claims/*_validation.json` +
`data/frontend/ops/*validation*.json`, 2026-07-10):

| Sport | VERIFIED claims | Dominant store |
|---|---|---|
| NBA | ~61,665 | `nba_player_box_rate` (59,268) |
| MLB | ~21,377 | `mlb_bullpen_fatigue_chains` (9,060) + `mlb_batter_rate` (7,452) + `mlb_pitcher_rate` (4,434) |
| Tennis | ~13,677 | `tennis_fatigue_schedule_density` (10,914) + `tennis_p1/p2_match_context` (2,658 combined) |
| Soccer (club) | 2,736 | `soccer_referee_card_foul_profiles` (2,736) |
| Soccer (intl) | ~1,461 | `soccer_intl_team_travel_rate` (1,458) |
| WNBA | 8 | `wnba_claims` |
| NPB | 4 | `npb_kbo_claims` (NPB half) |
| KBO | 4 | `npb_kbo_claims` (KBO half) |
| Cross-sport (gate verdicts) | ~16 | `intel_verdict_claims` |

**Platform-wide top-10 unbuilt families** (from the census, ranked by leverage; as of 2026-07-10,
three families formerly on this list -- soccer `referee_card_foul_profiles`, MLB
`bullpen_fatigue_chains`, and tennis `fatigue_schedule_density` -- have shipped `BUILT` with
VERIFIED claim rows and are covered in their sport sections above, not repeated here): NBA
`lineup_reconstruction` (#1, keystone -- on/off, gravity, lineup-vs-lineup, and spacing all block
on it), NBA `on_off_splits` (#2), NBA `gravity_proxy` (#3), NBA `lineup_spacing_from_shot_xy` (#4),
KBO `naver_relay_state_accrual` (#5), cross-sport `depth_imbalance_descriptors` (#6), WNBA
`lineup_exposure_descriptors` (#7). NBA lineup reconstruction is the single highest-leverage build
because four other unbuilt families depend on it directly.

**Do-not-reopen list** (closed with a recorded honest REJECT, cited so a future pass does not
re-run the same test): NBA in-game hot-night/scheme-fit, MLB in-game SP-velocity fatigue, soccer
home-SOT replication, MLB pregame stack L3.

---

*Related: [`docs/INTELLIGENCE.md`](INTELLIGENCE.md) - [`docs/ASK_SURFACES.md`](ASK_SURFACES.md) - [`docs/MARKET_EFFICIENCY_PROOF.md`](MARKET_EFFICIENCY_PROOF.md) - [`docs/JOB_EVIDENCE_PACKET.md`](JOB_EVIDENCE_PACKET.md)*

*Data counts as of 2026-07-10; results text corrected 2026-12-30*

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
