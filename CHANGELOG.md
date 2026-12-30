# Changelog

All notable changes to this project will be documented in this file. Format: [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)

> **⚠️ Retraction note (2026-06-09):** earlier entries cite headline numbers
> (+18.38% pre-game ROI, endQ3 Brier 0.119, +54% in-play ROI, +8.94pp CLV) that a
> later self-audit **retracted** as measurement artifacts. Honest versions:
> no return figure against real closes is claimed (an earlier version of this note said
> "break-even-minus-vig"); pregame, the NBA moneyline Brier gap to the close is not resolved
> (underpowered), and MLB moneyline and soccer over/under 2.5 trail the close (the "assists
> ~+4–5% durable edge" cited in historical entries below was itself RETRACTED
> 2026-07-21 as regime-dependent), leak-free endQ3 Brier ~0.141, and the +54% is an
> L5-proxy ceiling — not realized edge. No other ROI, beat-rate or CLV figure in the entries below
> is a current result or an expectation, whether it was graded on proxy lines, measured on one
> window of real closes, or projected. These historical entries are kept as an honest
> record of what was claimed when. Full account: [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md).

## [Unreleased]

### Changed (prepared 2026-12-29 and 2026-12-30)
- **Front page shorter:** one results table with the difference and its 95% interval on each market row, what was withdrawn, and a contact section.
- **A result you can recompute:** the first command in the README scores the 7,558 published soccer forecasts against the closing price and prints the row in the table.
- **Football tracking page and write-up:** the opening now gives the weakest result (45 of 586 outfield player sightings on the map in sampled wide shots, 8%). On the plan by sport, the long basketball table is folded under a short summary.
- **Front documents corrected after a claims check:** figures that did not reproduce are relabelled, not removed. The first in-game figures (NBA 0.209 to 0.159, MLB 0.241 to 0.126) now stand beside the stricter re-run (0.219 to 0.163, 0.249 to 0.128).
- **Games page:** it opens on a sport that has games and prints full MLB team names. Eight MLB games are held back because the source data has home and away the wrong way round.
- **Dates that say what they are:** forecast and paper desk pages are labelled as a frozen export, with the day the data was captured.
- **Calibration and home tables:** laid out again so that a phone does not cut off columns.
- **Analytics:** `/analytics/` is now an index of every analytics page instead of a redirect. Two charts are redrawn: the cross-sport scoreboard has two panels with their own scales, and the comeback atlas says why cells are empty.
- **Saved-result checks count honestly:** a helper file without a check of its own no longer counts as one. The run of 2026-12-30 lists 110 scripts: 95 pass, 0 fail, 15 have no check (the earlier count was 96 and 14). Later that day four of those files got a check of their own and one new check file was added: 111 scripts, 100 pass, 0 fail, 11 have no check (five of them are test files).
- **Community files:** issue templates, pull request template, contributing guide, security page and citation file rewritten in plain words.
- **[Vision](VISION.md) rewritten:** each aim names the result that would show it is met, and says what has not been shown.
- **A check on every push:** a [workflow](.github/workflows/verify.yml) recomputes the soccer row of the README table, compares it with the stated figures and lists the five rows that need private data.
- **Four more tracking pages:** [football tracking in depth](https://neeljshah.github.io/court-vision/soccer-tracking/details/) and [basketball tracking, every check](https://neeljshah.github.io/court-vision/tracking/basketball/). [The players](https://neeljshah.github.io/court-vision/soccer-tracking/players/) shows both line-ups of five matches and how long each named player was on the map (92 cards for the 139 players who took part); [match by match](https://neeljshah.github.io/court-vision/soccer-tracking/matches/) shows each broadcast minute by minute. The [main football page](https://neeljshah.github.io/court-vision/soccer-tracking/) now opens every player row and draws five moments from the matches.
- **Three site pages (2026-12-30):** [questions a reviewer asks](https://neeljshah.github.io/court-vision/faq/), [check a result yourself](https://neeljshah.github.io/court-vision/verify/) and [what changed, release by release](https://neeljshah.github.io/court-vision/changelog/).
- **Analytics pages deeper (2026-12-30):** the [index](https://neeljshah.github.io/court-vision/analytics/) opens on four result pictures; the [calibration page](https://neeljshah.github.io/court-vision/analytics/calibration/) has a nine-column verdict table and twelve gaps on one axis; five game-state pages gained 21 charts; the Ask page loads its answers on first use instead of with the page.
- **Documents (2026-12-30):** the longest ones are split in two (the system tour, the model list, the tool reference, five guide chapters and others), four code folders have a README of their own, the kernel has a short page, the paused basketball video pipeline and the module list moved from [ARCHITECTURE](ARCHITECTURE.md) to [part 2](docs/ARCHITECTURE_PART2.md), and the [documentation index](docs/INDEX.md) lists every new page.
- **Corrected (2026-12-30):** seven sentences said the correlation matrix behind bet sizing was empty. It is filled; the sizing call never passes the open exposure, so the penalty has no effect. Bets are sized as independent either way; the stated cause was wrong ([known limitations](docs/KNOWN_LIMITATIONS.md#kelly-correlation-matrix-unpopulated)). The published tennis file named its two cross-tour results the wrong way round. Trained on the men's tour and tested on the women's, adding the pre-match forecast takes the Brier score from 0.1550 to 0.1432; the other way round, from 0.1698 to 0.1597. No score changed, only the names ([known limitations](docs/KNOWN_LIMITATIONS.md#tennis-cross-tour-test-the-two-directions-carried-each-others-name-corrected-2026-12-30)).
- **Basketball tracking in writing:** a [write-up](docs/BASKETBALL_TRACKING.md) of every check with its pass mark, failures included, and [questions and answers](docs/BASKETBALL_TRACKING_QA.md). No full game has gone through it yet.
- **Front page and index after an outside review (2026-12-30):** the README now gives the tennis result, the paper desk's October record, what the football sample file holds, and names the NBA price as saved ESPN odds. The [index](docs/INDEX.md#the-three-papers) has a guide to the three papers and to the large folders.
- **For a first-time reviewer:** [fifteen questions and answers](docs/FAQ.md), a [start page](docs/START_HERE.md) with three reading paths, and a table in the [documentation index](docs/INDEX.md) of every part of the system with the public files that show it.

### Changed (2026-12-23 and 2026-12-24)
- **Football tracking pages rewritten (2026-12-24):** one results table that shows weak results beside strong ones (camera lines on two weaker matches, visible balls missed), and a map check in metres near the painted lines on tuning matches. Tottenham 5-3 Chelsea is left out of positions and minutes because its drawn pitch was mostly off the painted lines. A player's position error is still not measured.
- **Tracking plan page:** first checks of a new basketball pipeline, passed and failed (2026-12-23).

## [0.20.0] - 2026-12-14 -- Football tracking work sample

### Added
- **Football broadcast tracking work sample published:** two pages on the site (football tracking, tracking plan by sport) a write-up, [docs/FOOTBALL_TRACKING.md](docs/FOOTBALL_TRACKING.md), and questions and answers, [docs/FOOTBALL_TRACKING_QA.md](docs/FOOTBALL_TRACKING_QA.md).

### Changed
- Paused notices added to the older basketball tracking docs, and present-tense basketball tracking claims in the older strategy and capability docs scoped to the earlier pipeline (paused since 2026-09-17).

## [0.19.0] - 2026-09-17 -- The evidence surface

### Changed
- **The public repository is now the evidence surface.** One reviewed allowlist ([scripts/hooks/public_allowlist.txt](scripts/hooks/public_allowlist.txt)) decides what is public: the analytics site, the documentation, the evidence artifacts, the eval gate, the sport-blind kernel and the four per-sport hypothesis ledgers. The production engine, adapters, API, operational tooling and bulk corpora live in a private repository. The public tip went from 35,073 files to about 6,300 on that date; nothing was deleted, and no history was rewritten.
- **The pre-push guard enforces it** ([scripts/hooks/prepush_guard.py](scripts/hooks/prepush_guard.py)): a push to the public remote is refused when its tip tree holds any path outside the allowlist. Ten enumerated test cases.
- **README rewritten** to lead with the live analytics site, a results table, a rendered architecture diagram and a scale table. The previous README is kept whole as [docs/SYSTEM_TOUR.md](docs/SYSTEM_TOUR.md).

### Added
- [EVIDENCE.md](EVIDENCE.md): the main claims with number, verdict, artifact and, where one exists, a reproduce command, rejects and retractions included, plus an execution-discipline section with its dormant-series caveat.
- [docs/CAPABILITIES.md](docs/CAPABILITIES.md): the whole system on one page, public and private layers, with scale, status and a public place to verify each row.
- [docs/ANALYTICS_SITE.md](docs/ANALYTICS_SITE.md): page-by-page data lineage and the CI gates behind the site.
- [docs/GO_LIVE_GATES.md](docs/GO_LIVE_GATES.md): six pre-registered conditions that must all hold before any real order. None is claimed as met.
- `CITATION.cff`, `SECURITY.md`.

### Fixed
- The proof harness (`python scripts/platformkit/analytics_showcase/check_all.py`) was red in CI for several days (stale pins after the revision-2 in-game regeneration, drive-absolute atlas card paths, a banned word in one artifact's prose, a missing search record). It passed on a bare clone at this release (modules without a self-check are listed, not verified), and it now fails when a `--check` leaves a clean tracked file modified (the runner still rewrites its own tracked report); the 25 check scripts that did so by 2026-09-17 were made read-only. (That is the number repaired, not the number covered: the first run of 2026-12-30 lists 110 scripts, 95 with a passing check and 15 without one.)
- The risk kill switch and the in-play breaker fail CLOSED: an unreadable state file is treated as engaged, a garbled ledger refuses placement, and the mutating risk routes always require a token. The CLV page reports price units.
- Paper maker fills require a through-trade instead of filling against a zero-spread book; a fee-netted markout function exists (no series collected yet); the daily CLV readout ages off the real clock.
- Two L5-proxy figures in an older "Measured" block below are now explicitly framed as retracted.

### Measured (calibration only)
- A verification of the published in-game MLB corpus found the per-game segmentation anchors on the wrong timestamp and splits on a scoreboard clock wobble, dropping about 14 percent of legitimate ticks. The published verdict does not change on the corrected selection (the model trails the market reference by about +0.016 Brier, interval excluding 0). A revision-3 regeneration is queued; nothing is retracted. (Update: a 2026-09-22 audit could not reconcile the 14 percent figure with any tracked count and asks for it to be restated or withdrawn; see [the corpus data cards](docs/evidence/CORPUS_DATA_CARDS_2026-09-22.md), part 3.) (Withdrawn 2026-12-29: the 14 percent estimate, and the +0.016 margin quoted with it, which cites no artifact. The revision-3 step ran on 2026-09-21 and scored nothing. A separate cleaned MLB test on 177 games still trails the market reference by 0.0170 Brier, 95% interval 0.0083 to 0.0254, [S541](docs/evidence/harness/S541_gate_a0_rederive_2026-09-29.md). The paired re-run on the segmented corpora is still open.)

## [0.18.0] - 2026-06 — Multi-sport platform direction + in-game projector + self-improving loop

### Announced
- **Multi-sport platform direction** ([docs/PLATFORM.md](docs/PLATFORM.md)): the NBA engine (~430 modules) is being refactored into a sport-agnostic `kernel/` + `domains/<sport>/` adapter model. An estimate made at the time put ~38% of the codebase as already sport-agnostic (withdrawn: no module classification backs it); adding a second sport is intended to require only an adapter. No second-sport code shipped yet — this entry records the architecture decision. (True in early June 2026; MLB, soccer and tennis adapters have since been built, [docs/PLATFORM.md](docs/PLATFORM.md).)

### Shipped
- **Possession-level Monte Carlo simulator** (`src/sim/basketball_sim.py` + GPU `fast_sim.py`): player-level role-aware usage, real PBP assist network, defense-drives-predictions, shared-pie routing. Defense walk-forward checked in a private June 2026 run (+0.597 pts/team-game CI [+0.25, +0.93]; no public artifact).
- **In-game projector** (`src/prediction/live_engine.py`): per-player possession projector with walk-forward PBP replay validation over NYK/SAS Finals G1–G3. Ship baseline = foul-out-only adjustment (minute-share/heat/full-heat refuted; garbage-time untested). Pooled win-prob Brier Q1–Q3: 0.34–0.40 (worse than a coin flip in-game, three games, no market comparison).
- **LLM-free signal-discovery loop** (`src/loop/discovery.py`): enumerates feature transforms → cheap screen → honest walk-forward gate decides ship/reject without LLM involvement. Wired into orchestrator behind `CV_LOOP_DISCOVERY` flag (default OFF). On current point-feature surface, it rejected the candidates (read at the time as "ceiling confirmed"; one search does not establish a ceiling). Real value is joint/in-game/freshness frontier.
- **LLM scheme-prior layer** (`src/sim/scheme_prior.py`, flag `CV_LLM_SCHEME`, default OFF): LLM emits bounded multipliers on existing sim knobs; sim computes all numbers. REJECTED for the betting number (leak-free scheme signal redundant with sim: corr-with-residual +0.005, p=0.87, from a private run; the public repository has no output of that test). Kept as scouting-only.
- **Full-market intelligence stack** (`scripts/team_system/market_intelligence.py`): one sim → 372 markets (every stat/combo/DD/TD/longshot), counted in a private June 2026 run. The `CV_MIN_VAR` layer was checked in the same private work (rank-remap for a median shift). No public artifact for either.
- **Full-season walk-forward backtest** (`project_season_backtest_2026-06-10`): truncation-invariance proven; well-calibrated (Brier 0.208 vs close 0.198; corrected 2026-09-14: no artifact, the pair did not reproduce) but does not beat the close. Spread/total pregame CLV ≈ 0 (private run). Judged the cleanest market-efficiency proof in June 2026; the current reading is the September held-out Brier comparison ([recompute](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md)).
- **PBP replay validation harness** (`scripts/team_system/pbp_replay.py`): replays any game's play-by-play through the in-game projector; RMSE+bias scored per player and pooled. 257 brain tests passed at the time (private run).

### Validated (honest discipline)
- Markets are efficient: pregame spread/total CLV explains 0.13%/0.29% of line movement; correlation with outcome 0.001 (private June 2026 run; no public row-level artifact).
- Every candidate edge was ultimately rejected or retracted by the gates; the strongest (assists ~+4-5% ROI) was RETRACTED 2026-07-21 as regime-dependent. No ROI/dollar edge is claimed anywhere.
- In-game win-prob Brier 0.34–0.40 (Q1–Q3): worse than a coin flip over three games, with no market comparison. No in-game edge is claimed.
- Zero real money placed. A first real CLV reading was planned for October 2026; none existed as of 2026-10-23 (the last published summary, [packet section 5](docs/JOB_EVIDENCE_PACKET.md)).

### Retracted (documented, not buried)
- +18.38% pre-game ROI: market-follow grading artifact
- endQ3 Brier 0.119: Q4 data leak; honest ~0.141
- +54% in-play ROI: L5-proxy ceiling, not realized edge
- assists ~+4-5% ROI "durable edge": regime-dependent (broke in playoffs); retracted 2026-07-21

## [Untagged] - 2026-06 to 2026-07 -- Proof Room and claims engine

### Shipped
- **Proof Room snapshot exporter** (`scripts/platformkit/showcase/`, commit `7b08626d2`): 8 receipt-backed rooms driven off a `SPEC.md` contract, fail-closed honesty lint. The commit records 102,847 fact claims, with 689 of a 715-claim sample re-validated. The other figures first given here (11/11 lint-clean, 45/45 fleet, 29.2M odds ticks, 21,201 cards) have no public artifact: the generated bundle and its lint output are not in this repository (in-game hero cites `docs/JOB_EVIDENCE_PACKET.md` numbers, not new ones).
- **Claims engine scale-up + bulk validation** (commit `97749579c`): scaled to 21k cards with autonomous bulk validation, building on the P5 consumer (shadow-route/trust-seg/proven-line) + P6 report layer.
- **Reserved-corpus independence discipline** (commit `80fbef8cf`): discovery now excludes a reserve slice so replication is independent by construction, not by convention.
- **Entry-timing execution study** (commits `fb4c5a9de`, `6816f8d99`): timing_policy artifact + Q1 entry-timing verdict — a mix of the middle two hypotheses, not the naive one. Execution-mechanics finding, not a pricing edge.
- **Public docs reframed around the funnel** (DATA→SIGNALS→MODELS→ENGINES→PREDICTIONS→INTELLIGENCE) and reconciled to the leak-free audited numbers; retracted +18.38%/endQ3-0.119/+54%-as-edge headlines corrected across README, ARCHITECTURE, START_HERE, AGENTS, VISION, PREDICTIONS_QUICKSTART, PLAYER_INTELLIGENCE, CEILING, PUBLIC_EVIDENCE, CLAUDE.
- **Gitignore hardened** to robustly exclude the data/ moat (intelligence layer, registry, all parquets) — `data/intelligence/` was documented as ignored but never actually was.

### Validated (honest discipline)
- The claims/showcase layer is a receipt/proof-room build, not a new edge claim. An earlier version said that every figure above traces to `docs/JOB_EVIDENCE_PACKET.md` or the exporter's lint; that is withdrawn, because the lint output is private.

## [0.17.0] - 2026-05-27 — In-play backtest + filter calibration + shadow logger

### Added
- **In-play backtest harness** (`scripts/run_backtest.py`) — drives a full replay → settle → report pipeline over historical games. Produces `vault/Reports/backtest_<date>.md` (private, not in this repository). First run on 50 finalized games yielded **90,846 evaluated bets** across endQ1/endQ2/endQ3 windows.
- **Shadow logger** (`src/prediction/shadow_logger.py`) — records every bet evaluation incl. blocked, with `gate_blocked_by` reason. CSVs at `data/shadow/<game_id>_<date>.csv`. This is the audit trail that makes post-hoc filter calibration *possible* rather than guesswork.
- **Settlement engine** (`src/prediction/settlement_engine.py`) — joins shadow log against cdn.nba.com finals to compute realized W/L/P + ROI nightly. Run via `python scripts/settle_day.py --date YYYY-MM-DD`.
- **Snapshot replay** (`src/prediction/snapshot_replay.py`) — streams historical games through the live projector so the backtest harness uses the exact same code path as the live engine.
- **Filter calibrator** (`scripts/calibrate_filters.py`) — sweeps per-quarter EV emit floor against shadow log. Produces `vault/Reports/filter_calibration_<date>.md` (private, not in this repository) and patches `src/prediction/decision_engine.py` with new thresholds.
- **Decision engine** (`src/prediction/decision_engine.py`) — gate chain (projection_sane, min_edge, three_book_consensus) + per-quarter EV floor + S/A/B/C tier classification. EV floor changed from **0.01 → 0.12** on 2026-05-27 (tuned on the retracted L5-proxy backtest below; decision thresholds vary by tier, [docs/BETTING.md](docs/BETTING.md)).
- **Daily ROI reporter** (`src/reporting/daily_roi.py`) — `python -m src.reporting.daily_roi --date YYYY-MM-DD` produces a per-day operator brief from shadow logs.
- **`/api/shadow` endpoint** (`api/live_v2_app.py`) — surfaces the shadow audit trail to the live dashboard.
- **Per-game ingest orchestrator** (`scripts/per_game_orchestrator.py`) — end-to-end orchestrator with pose imgsz knob for game ingestion.
- **Synergy PPP features** — per-player synergy points-per-possession wired into prop features.

### Measured at the time (RETRACTED 2026-06-09 -- L5-proxy backtest, NOT real closes)
> **Retracted.** All figures in this section are measurement artifacts of grading against an L5 proxy line instead of real closing prices. They are kept only as a record of what was claimed when; they are not results and no dollar/ROI edge is claimed. Honest account: [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md).
- ~~**Calibrated emit set (n=55,073)**~~ (RETRACTED artifact): 78.11% hit rate (Wilson [77.76%, 78.45%]), +54.57% ROI, t-stat 179, calibration RMSE 0.065, worst 100-bet drawdown −$1,682 on $100/bet flat.
- ~~**Tier S (EV ≥ 8%) at endQ3**~~ (RETRACTED artifact, same L5-proxy backtest): +78.7% ROI on 5,088 bets, 93% hit rate.
- **Pre-calibration aggregate ROI was −4.25%** (RETRACTED artifact, same L5-proxy backtest; the filter conclusions below were read from it and are withdrawn with it) (Tier C bets at EV < 0.04 dragged everything). The calibration story: three suspected over-blockers (`projection_sane`, `min_edge`, `three_book_consensus`) were tested on dropped bets; they were **correctly** blocking losers (−3.85% and −3.55% hypothetical ROI). The real fix was raising the EV floor 0.01 → 0.12.
- **Calibration honesty check** (same retracted L5-proxy backtest; it cannot show calibration at real closes): predicted-EV deciles map ±5% to realized return (decile 1: −0.890 pred / −0.884 real; decile 9: +0.799 pred / +0.794 real).

### Caveats
- The retracted +54.57% ROI uses an **L5 line proxy**, not real Pinnacle closing lines. It is a model-quality ceiling, not a deployment forecast, and no realized-ROI estimate is quoted — nothing counts until it is graded against real closing lines. A first real closing-line CLV reading was planned for October 2026; none existed as of 2026-10-23 (the last published summary).

### Verified
- 63/63 in-play tests passed in a private run of May 2026, not a current pass rate (shadow logger, settlement, snapshot replay, calibration, daily ROI, decision engine gates).
- 4,100+ tests collected total.

### Improved
- **README rewritten** to front-load the L5-proxy caveat directly next to the headline number, restructure with real-money-relevant validation leading and paper-ceiling second, add a "Load-bearing modules" table (kills the 120-module bloat impression), and add a "What I'd Tell You In The Interview" pre-empt section.
- **ARCHITECTURE.md refreshed**: decision engine + shadow logger + settlement engine + snapshot replay + in-play backtest harness + filter calibrator + daily ROI reporter added to component status table; CV game count corrected to 85 tracked / 7 full-feature.
- **`docs/KNOWN_LIMITATIONS.md` rewritten** with concrete operational state (replaces old vague disclaimer).

## [0.16.0] - 2026-05-26 — Gate 1 real-Vegas validation (multi-season)

### Added
- **Real-Vegas Gate 1 — 2024 playoffs** (4,337 bets, +4.19% ROI on L10 baseline vs DK/FD/MGM/BetRivers closing lines from reisneriv/NBA_Player_Props; superseded: one window, not a current result, see the note at the top of this file). Script: `scripts/run_gate1_playoffs2024.py`.
- **Real-Vegas Gate 1 — 2025-26 regular season** (4,210 bets vs DK/FD/MGM closes from benashkar/nba_gambling, walk-forward prod-stack OOF predictor). Beat rate 54.37%, AST +7.22% ROI (60.25% beat) and FG3M +0.34% ROI (58.37% beat) were read as edges at the time (RETRACTED 2026-07-21 as regime-dependent; see the retraction note at the top of this file); PTS/REB lose to vig at sharp closes. Scripts: `scripts/run_gate1_2025_26_prod.py` (prod-stack) + `scripts/run_gate1_2025_26.py` (L10 baseline for comparison).
- **NBA Stats game_id → date lookup** in `scripts/run_gate1.py` via `season_games_*.json` (NBA Stats format games can now join to date-keyed residuals).
- **Synthetic CLV mode** in `scripts/run_gate1.py` (`--mode ledger --audit-only`) reads `pnl_ledger_clv_synthetic.csv` directly.
- **`data/models/gate1_results_summary.json`** — consolidated machine-readable verification report (no longer in this repository: `data/` left public tracking on 2026-06-15).
- **`data/external/historical_lines/fetch_external_history.py` extended** with `fetch_benashkar()` + `fetch_lilswad()` for the two new public archives. `playoffs_2024_canonical.csv` + lilswad CSVs were committed for one-step reproducibility at the time; they left public tracking with `data/` on 2026-06-15.
- **`data/models/prop_residuals.json` rebuilt** via `build_historical_residuals.py` — 330,078 rows (private file, not checkable here) with proper `(player_id, game_date)` join keys (previous version had nulls). Old edge-history kept at `prop_residuals_edge_history.json`.

### Verified
- `verify_winprob.py`: accuracy 0.7094 / Brier 0.193 within tolerance.
- `verify_production_mae.py`: 6/7 stats within +/-0.01 of claim; PTS at 4.66 (+0.04 above 4.62 claim, still in honest range).
- 48/48 critical-path tests passed in that May 2026 private run (`gate1 + devig + kelly + clv + calibration`).
- 4,055 tests collected total.

### Improved
- **README rewritten** for hiring-manager scan: leads with the two-season real-Vegas table; per-stat ROI breakdown; honest negatives surfaced; reproducibility section with three-command flow (fetch archives → run gate1 scripts → done).

## [0.15.0] - 2026-05-25 — in-play prediction + execute_loop infra

> Historical private development notes. Health totals, coverage, fold passes, "SHIP" labels, feature counts and fit scores below come from May 2026 runs whose files are not in this repository, and they do not describe today's configuration. Current forecast measurements: [packet section 3](docs/JOB_EVIDENCE_PACKET.md).

### Added
- **Residual heads (pregame)** — `src/prediction/residual_heads.py`. Per-stat additive residual learners on top of base predictions; 6/7 stats SHIP at pregame (improve_loop R7, commit `b11bf2eaa`).
- **Residual heads (endQ1 + endQ2)** — period-specific residual layers wired into `live_engine.project_from_snapshot` (cycle 106a `80017a290`; improve_loop R3+R4 `43fc350ab`). EndQ3 residual REJECTED (cycle 109).
- **Learned Q4 minutes** — `src/prediction/minute_trajectory.py` end-of-Q3 minutes head: PTS -0.2312 MAE, 7/7 stats positive (cycle 110 `f9e5ece73`).
- **Live quantile bands** — `src/prediction/live_quantile_bands.py` calibrated toward an 80% coverage target on in-play projections (cycle 105c `4e027ce25`; recalibrated cycle 109).
- **Period-specific projection heads** — endQ1/endQ2 trained artifacts (cycle 105b `0530981f9`); endQ3 head rejected (2/7).
- **In-play foul_change residual head** — wired into `live_engine`; SHIP PTS -0.24 on foul stratum, 0.00 on non-foul, WF 4/4 (`60750612f`).
- **Blowout flip residual + heat_check shrinkage** — stratified dispatch (`d9bcfdb80`, `b95d1a2b2`).
- **Multitask MLP with live head** (back-compat opt-in, cycle 103c `d0949f333`).
- **In-game system end-to-end** — `probe_inplay_vs_pregame`, `live_inplay_daemon`, `recommend_endQ2_bets`, `live_engine` consolidated API, retro_inplay_mae_v2 (550-game retro; end-Q3 MAE 47% to 55% lower by stat than pregame, mostly because three quarters are already seen; this entry first said -43% to -53%, which does not match the table below).
- **execute_loop V1, a tested research prototype** — the commit records 39/40 layers "shipped" and 532/532 tests passed across 5 rounds (`e4d653901`), but nothing in the running system imports this tree and the deployment excludes it ([packet section 2B](docs/JOB_EVIDENCE_PACKET.md)). Order-management, multi-exchange (Kalshi/Polymarket/Sporttrade), cross-exchange EV, late-swap, live trader, hedger, edge-erosion + postmortem layers, cash + GPP optimizers, ownership/contests models, ledger/bankroll/CLV/alerts dashboard, market-making (R5 `6c8f924a0`).
- **Daily ops chain** — `daily_run.py` orchestrator (`--auto-lineups --auto-lines --kelly --bankroll N --report` morning; `--settle --report` post-game), `update_inactives.py`, `place_bet.py`, `live_dashboard.py`, A/B strategy framework (`b013cc8a4`).
- **Live data feeds** — `fetch_live_prop_lines` (DK/FD/Odds-API/Action Network), `fetch_dk_props` 3-tier scraper, `webhook_alerts` (Slack/Discord), `live_hedge` calculator, `pnl_ledger` + CLIs, CLV calculator, RLM scraper.
- **Gate 1 infrastructure** — `nba_data.db` schema + backfill + closing-line ingestion (`37e4db802`).
- **Swish Analytics demo materials** — `scripts/swish_demo.py` (end-to-end demo runnable on RunPod), `docs/SWISH_DEMO.md` interview cheat-sheet, `docs/system_metrics.html` visual KPI dashboard, `scripts/register_bankroll.py` (`bf15b3fe1`, `0ec2243ae`).
- **Health check** — `scripts/health_check.py` offseason-aware live system status (cycle 105e). At the time: 14 OK / 7 WARN / 1 ERROR.
- **operator_morning / operator_eod runbook scripts** + `docs/LIVE_OPERATOR_RUNBOOK.md` (`7163c5426`).

### Changed
- **Pre-game production MAE (post cycle 96a)**: PTS 4.6104 | REB 1.9075 | AST 1.3570 | FG3M 0.8941 | STL 0.7153 | BLK 0.4398 | TOV 0.8932. Against the cycle 40 table below, PTS and FG3M improved, REB and AST got worse, and STL, BLK and TOV are unchanged at the printed precision (this line first said "down on every stat").
- `_VRAM_FLUSH_INTERVAL` invariant re-asserted in CLAUDE.md (must be 3000, not 100).
- Pregame enrichment lift validated at endQ1/endQ2 (cycle 108a); period heads default off after endQ3 reject.
- T1-A garbage-time haircut shipped (PTS -0.0117 MAE).
- Player-quarter parquet expanded to 956 games with PF in boxscores; pregame_spreads to 1,316 rows; rest_travel to 2026-04; 800-pid positions; q1_*_l5 unlocked to 85% coverage.
- `team_advanced_stats` parquet + 16 opp_l5 features at 100% coverage.

### Fixed
- `swish_demo.py` Kelly% display (missing *100, commit `583ac6d0b`), Windows cp1252 encoding (`7cc45e438`, `ecf569586`).
- `model_roi.py` dashboard R² sort crash (cycle 107c `0598d40bd`).
- `home_spread` join coverage 13% → 99.9% (95a).
- 89a/89b schema + foul-table unification (live_factors canonical); 97a validator + silent-join audit (2 high-severity bugs found).

### Measured (in-play system, 550-game retro)
- **endQ3 MAE vs pre-game** (most of the drop is mechanical: three quarters are already seen): PTS 2.46 (-47%) | REB 1.00 (-47%) | AST 0.68 (-50%) | FG3M 0.42 (-53%) | STL 0.32 (-55%) | BLK 0.20 (-55%) | TOV 0.45 (-50%) — 7/7 stats win.
- **In-play betting ROI vs L5 proxy**: 7/7 stats win at threshold 1.0, ROI 0.70-0.89 (superseded: proxy line, not real closes; not a current result, see the note at the top of this file).
- RunPod RERUN (2026-05-25) covers five stats on 46 dated-model games; end-Q3 MAE was lower than pregame on all five (`7400bad9d`).
- RunPod pytest: 2,661 passed, ~26 failed (failures are tracking-suite + transient pyarrow-missing; judged not prediction-critical at the time, and not a current pass rate).

### Lessons captured (`vault/Improvements/`, private, not in this repository)
- At architecture/feature ceiling for pre-game. Remaining gains are DATA: live injury feeds, real sportsbook lines, CV defender_distance at scale, lineup projection.
- Residual heads + period-specific heads are the right architecture for in-play (additive layers on top of base pregame model).
- WF gate now requires 4/4 folds positive AND production single-split positive AND >=4/7 stats wins; cycle 105a (play_probability) failed >=4 ship gate despite WF 4/4 on 2/7 stats.

## [0.14.0] - 2026-05-24 — loop 5 prediction stack

> Historical private development notes, as for 0.15.0 above: the scores, coverage and pass labels are May 2026 readings without public run files, not the current configuration. Current forecast measurements: [packet section 3](docs/JOB_EVIDENCE_PACKET.md).

### Added
- **Quantile heads (q10/q50/q90)** for every prop stat. q50 is the *primary* predictor for REB/FG3M/STL/BLK/TOV — beat squared-error/Huber blends on MAE because sportsbook O/U lines score against the median, not the mean. Source: `src/prediction/prop_quantiles.py`.
- **Quantile interval calibration** (`src/prediction/quantile_calibration.py`) — per-stat scale factor moves q10/q90 toward an 80% coverage target (measured 0.74-0.78 across stats, below). Asymmetric branch for FG3M/STL/BLK/TOV where q10 floors at 0. Calibration weights at `data/models/quantile_calibration.json`.
- **Multitask MLP** for AST + STL (`src/prediction/multitask_props.py`) — 7-output MLPRegressor on shared representation. Both stats 4/4 walk-forward folds + production single-split positive.
- **Production CLIs**:
  - `scripts/predict_player.py` — single player vs single opponent, 7 stats with q10..q90 intervals + L5/L10 baselines + bet recommendation when |edge| > 0.5.
  - `scripts/predict_slate.py` — every rostered player in every game on a given date, sorted by predicted PTS. Works around `scoreboardv2` nba_api bug (raw HTTP + manual GameHeader parsing).
  - `scripts/compare_to_lines.py` — paste sportsbook lines CSV, get ranked EV + Kelly stakes using calibrated quantile probabilities.
- **Backtest harness**: `scripts/betting_backtest.py` (vs L5 line proxy) and `scripts/betting_backtest_smart_line.py` (vs L5 × opp_def × home_adj). ~~Model wins 25-32% ROI on selective bets vs smart line~~ (WITHDRAWN: graded on a proxy line, which cannot show performance at real closes). Real sportsbook closes are sharper; ~~realistic expected ROI is ~10-20% post-vig~~ (WITHDRAWN: graded on proxy lines; it did not hold against real closing lines).
- **5-way NNLS WinProb stack** (XGB + LGB + LR + 5-seed MLP + GaussianNB) replacing single XGBClassifier. NNLS weights interpretable per-fold.
- Walk-forward harnesses (`scripts/prop_pergame_walk_forward.py`) — every shipped change must clear 4/4 WF folds AND production single-split MAE strictly down.
- Dormant infra: synergy/hustle parquets, prior-season tracking, officials crew features, advanced boxscore v3, rest/travel parquet. All wired and tested; none shipped to production because walk-forward regressed.
- `PREDICTIONS_QUICKSTART.md` — top-level quickstart for the prediction CLIs.

### Changed
- **Loss surfaces, not features.** When additive features saturated (5+ failed wire-ins, see cycles 13-15), the wall broke on loss-surface changes: log1p label transform for 6 stats, sqrt+Huber for PTS, q50 pinball loss for 5 stats.
- **2-season default** for WinProb (cycle 19) — beats 3+ seasons; data recency > data volume.
- Honest holdout post-leak-fix (cycles 3 + 10 + 25 leak audits):
  - PTS  MAE 4.6442 → **4.6210** (−0.50%)
  - REB  MAE 1.9180 → **1.9023** (−0.82%)
  - AST  MAE 1.3735 → **1.3559** (−1.28%)
  - FG3M MAE 0.9205 → **0.8943** (−2.85%)
  - STL  MAE 0.7435 → **0.7153** (−3.79%)
  - BLK  MAE 0.5241 → **0.4398** (**−16.08%** — biggest single-stat win of the loop)
  - TOV  MAE 0.9089 → **0.8932** (−1.73%)
- WinProb leaked → honest: 0.7250 → 0.717 single-split / 0.7176 → 0.7094 walk-forward.

### Fixed
- WinProb primary + secondary leaks (cycles 3 + 10) — `_sim_features` no longer carry season-final aggregates as features for per-game predictions.
- `scoreboardv2` nba_api bug (`KeyError 'WinProbability'`) — `predict_slate.py` calls the raw HTTP endpoint and parses GameHeader manually.

### Lessons captured (`vault/Improvements/`, private, not in this repository)
- Walk-forward is the only honest gate — six cycles avoided regressions that single-split missed.
- The dual gate (4/4 WF folds positive AND production single-split MAE strictly down) is correct. Cycle 19 Huber-on-log1p had 4/4 WF for FG3M but single-split was wash — correctly rejected. Cycle 23 multitask MLP had 4/4 WF AND single-split positive for AST/STL — shipped.
- Season-level or prior-season features consistently regress walk-forward even when single-split looks fine.
- At the architecture/feature ceiling. Remaining gains are DATA problems (live injury feed, real sportsbook lines, CV defender_distance at scale, lineup projection).

### Measured (cycle-40 production, walk-forward + production single-split)
- 99,818 player-game rows (gamelog_full converter pulled in 4× more rows than the trainer was previously reading).
- Coverage_80 on calibrated intervals: 0.74-0.78 across stats (target 0.80).
- Betting backtest vs smart-line proxy: every stat +15-32% ROI at +0.5 edge threshold (superseded: proxy line, not real closes; not a current result, see the note at the top of this file).

## [Untagged] - 2026-04-21 -- Development notes (the [0.13.5] tag points to 2026-04-13)

> Historical private development notes. The fit scores below differ from the later model table in [docs/ML_MODELS.md](docs/ML_MODELS.md).

### Added
- Ingest system P1-P6 complete: SQLite work queue, yt-dlp fetcher, parallel processing workers, quality backfill, status dashboard, B2 sync
- `ingest_preflight.sh` + `launch_single_3090_pod.sh` for single-GPU pod runs
- CalibrationLayer: `win_prob()` + `train_win_prob()` methods
- 7 prop models registered (pts/reb/ast/fg3m/blk/tov/stl) with live API serving

### Changed
- `unified_pipeline.py`: fixed max_frames stride bug — `gameplay_frames` (decoded) vs `max_frames` (source units) mismatch caused 60fps games to never stop
- `fetch_games.py`: archive.org fallback (Pass 2.5), android player client for YouTube bot bypass, highlights `min_dur` raised to 1800s, PREFLIGHT retry loop reads `phase_g_processed.txt` at startup to skip already-done game IDs
- `_VRAM_FLUSH_INTERVAL` set to 3000 (was 100) — flushing every 100 frames caused GPU syncs stalling CPU stages ~10×

### Fixed
- H1: memory + connection hygiene for 3090 pod
- H2: cross-filesystem rename + symlink safety
- H3: parallel worker isolation + retry on claim race
- H4: pod preflight script
- H5: final verification + runbook update

### Measured (walk-forward temporal-CV holdout, source `data/models/model_registry.json`)
- Props R²: pts=0.41, reb=0.38, ast=0.36, fg3m=0.29, tov=0.22, stl=0.18, blk=0.16
- CV games ingested: 29 usable (9 CLEAN + 20 PARTIAL) of 75 attempted (target: 80 CLEAN). This is an ingest count, not coordinate quality: the frozen audit accepted no game for coordinates ([docs/CV_TRACKING.md](docs/CV_TRACKING.md))

### Projected (gated on paper-trading gate ≥50 settled bets — _not yet measured_)
- ~~CLV +14 bps/bet vs Pinnacle Shin-devigged close~~ (an April 2026 projection, not a result; withdrawn, see [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md))
- ~~ROI +3.8% on 1u-Kelly-fractional~~ (an April 2026 projection, not a result; withdrawn, same reference)
- No live bets placed; paper-trading harness in flight (Phase 3)

[0.20.0]: https://github.com/neeljshah/court-vision/releases/tag/v0.20.0
[0.19.0]: https://github.com/neeljshah/court-vision/releases/tag/v0.19.0
[0.13.5]: https://github.com/neeljshah/court-vision/releases/tag/v0.13.5

*An earlier footer said "last verified 2026-07-15"; it does not cover the later entries.*
<!-- nav-footer -->
**Navigate:** [Up: full doc map](docs/INDEX.md) - [Home](README.md) - [Glossary](docs/GLOSSARY.md)
