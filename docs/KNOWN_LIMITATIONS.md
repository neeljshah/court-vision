# Known Limitations

**Status:** current; last corrected 2026-12-30. Known gaps of CourtVision. Operational observations date from June 2026 unless marked otherwise; later dates are corrections to the text, and current service status was not checked. Changelog 2026-10-20: stale 2026-06 operational statements re-dated or corrected (daemon count, polarity-bug CLV estimate, scraper status, CV counts); sections not re-measured since 2026-06-11 are marked as such. This file is kept honest so
that the README and ARCHITECTURE don't have to litter their headline sections with caveats.
Audit trail of fixes: [`../CHANGELOG.md`](../CHANGELOG.md). Live operational state:
`CLAUDE-state.md` *(private repository)*.

The philosophy: surface the gaps explicitly so external readers (interviewers, collaborators,
future contributors) can calibrate trust. Nothing is hidden; nothing is sugar-coated.

**On this page:** [Retracted numbers — the discipline headline](#retracted-numbers--the-discipline-headline) - [Validation gaps](#validation-gaps) - [Data coverage limits](#data-coverage-limits) - [Model limitations](#model-limitations) - [Open technical gaps](#open-technical-gaps) - [Operational fragility](#operational-fragility) - [Commercial readiness](#commercial-readiness) - [Communication policy](#communication-policy)

---

## Retracted numbers — the discipline headline

These are the most important entries in this file. The validation harnesses were built to
*refute* the headlines, not confirm them. When they didn't survive, the honest version was
written here and the inflated one was retired.

| Retracted | Root cause | Honest version |
|---|---|---|
| **+18.38% ROI vs real closing lines** | Market-follow grading artifact: grader bets the market's own devigged direction, never reads the model; priced at flat -110 fiction; filters in-sample tuned | The NBA moneyline Brier gap to the devigged close is not resolved (372 games, underpowered); MLB moneyline and soccer over/under 2.5 trail the close. The assists claim was RETRACTED 2026-07-21 as regime-dependent. No return figure is claimed (this cell earlier gave a break-even-minus-vig range of ~-2% to -5%, which cites no run and is withdrawn) |
| **endQ3 Brier 0.1191 "Pinnacle-class"** | Two features computed from Q4 data (`halftime_pace_shift`, `trailing_team_q4_usg_hhi`) cause the model to peek at the quarter it predicts; cited source file actually reads 0.1354 | Leak-free ~0.141 after removing the Q4-derived features (a walk-forward estimate from the leak investigation, not the 0.1233 fixed-checkpoint row in [RECEIPTS.md](../RECEIPTS.md)) |
| **In-play +54% ROI and 78% hit rate on 55,073 bets** | Settled against an L5 rolling-average line proxy, not real sharp closes | L5-proxy model-quality ceiling only; no realized-ROI estimate quoted (no closing-line-value reading existed as of 2026-10-23; [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 5) |
| **Full-season spread/total edge** | Full-season WF backtest (truncation-invariance tested): CLV ≈ 0 (corr-with-outcome = 0.001; explains 0.13%/0.29% of the move; private June 2026 run, no public row-level artifact) | That June comparison did not reproduce; use the September held-out Brier results ([recompute](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)). Every candidate, including assists, was rejected or retracted — no ROI edge claimed |
| **In-series win-prob edge** | PBP Finals replay (G1–G3): pooled win-prob Brier **0.34–0.40** (worse than a coin flip) | Three games in progress, with no market comparison. It says nothing about pregame (this cell earlier read a ~47–50% pregame coin flip into it; withdrawn) |

Full proof artifacts and source-code root causes: **[JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)**.

---

## Validation gaps

### Soccer over/under 2.5: same-day results reached the forecast (found 2026-12-27, not yet rerun)

In the walk-forward run behind the soccer row, the model's league goal average was updated match by match, so a forecast could use results of matches played earlier on the same day. The same run used one goal average for all six divisions. A private diagnostic of 2026-12-27 that removes this moved the model's Brier score by -0.0002 (95% interval -0.0008 to +0.0004); the gap to the close stayed at about +0.0074 (7,558 matches, intervals drawn by match day). The verdict does not change: the model trails the close. The published row and the per-game file still hold the first run; a corrected run replaces them when it is done. A per-division goal average measured worse in the same diagnostic and is not adopted.

### Sharp-book CLV — no reading yet (as of 2026-10-23)

I found no public archive of historical Pinnacle closing lines. The Pinnacle scraper daemon
(`scripts/pinnacle_scraper.py`) was built to accumulate closes from Oct 2026; no Pinnacle-close reading existed as of 2026-10-23. The forward paper series
started on 2026-10-06 and, as of 2026-10-23, computes no closing-line value, and every fee-netted
markout cell in its receipts is INSUFFICIENT ([JOB_EVIDENCE_PACKET.md section 5](JOB_EVIDENCE_PACKET.md)). A reading would not be
enough for a real order either: all six [go-live gates](GO_LIVE_GATES.md) must pass, and then a person decides.

What exists at real closes (partial-season, DK/FD/MGM/BetRivers archives via public repos):
8,360 walk-forward bets were reported, not a multi-season sample, and no return reading is drawn from them.
The two windows in the [changelog](../CHANGELOG.md) (0.16.0: 4,337 and 4,210) sum to 8,547; no public filter explains
the difference, so no combined count is asserted here. The report `data/models/gate1_results_summary.json`, the
source CSVs and the residuals are private.

### L5 line proxy ≠ real closes

The 55,073-bet in-play backtest settles against an **L5 rolling-average line proxy**, not real
Pinnacle/DK closes. L5 lines are softer than sharp closes, so the paper figure is a
model-quality ceiling, not a deployment forecast. No realized-ROI estimate is quoted:
nothing counts until it is graded against real closing lines (no such reading existed as of 2026-10-23).

### Market efficiency (the honest finding)

The pregame model **does not beat the close**: on NBA moneyline, 372 held-out games could not resolve the gap,
and an interval that includes zero shows neither a match nor calibration (June 2026 full-season figures: season Brier 0.208 vs close Brier 0.198; CORRECTION 2026-09-14: that pair has no artifact and did not reproduce -- the reproducible artifact gives Brier 0.1735 model vs 0.1666 Shin-devigged close, n=372 scored, 95% CI [-0.0038, +0.0175] includes 0, MATCHES_CLOSE under the written rule but underpowered (MDE 0.0152); see JOB_EVIDENCE_PACKET section 3). The same June run read
spread/total pregame CLV ≈ 0, with 0.13%/0.29% of the line move explained (private, no public row-level
artifact). An earlier version also said that openers taken before news reach ~58% ATS; that figure cites no
run and is withdrawn.

### Possession sim: structure checked, betting edge NOT claimed

The player-level possession Monte Carlo and its same-game-parlay layer (`sgp_from_sim.py`)
are checked on **structure**, not profit:

- Teammates share scoring chances in the simulation, so a negative correlation comes from the mechanics (an
  early build gave ρ ≈ −0.10; no receipt file carries that number). The private `validate_joint_calibration`
  compares joint outcomes at the simulated median lines on historical games.
- **No SGP ROI is claimed.** The repo has no real same-game-parlay price capture to grade
  against, so SGP prices are untested.
- **Team totals run high.** The player-level scoring pie over-allocates slightly, so read simulated
  team totals with care (earlier advice here to trust one side is withdrawn).

---

## Data coverage limits

### CV coverage (counts as of 2026-06-11; the earlier basketball pipeline, paused since 2026-09-17; [football sample](FOOTBALL_TRACKING.md))

- **~85 games tracked** in `data/tracking/` (YOLOv8 + SIFT + OSNet output): a local folder count from June 2026,
  without a public inventory, and not the 241 games in the feature database
- **7 games with full feature extraction** at that date (defender_distance / spacing / fatigue end-to-end)
- **Target at the time: 80 CLEAN** for the production CV-feature gate (Tier 3/4 model retrain). It was an extraction
  target, not a coordinate-quality result, and the pipeline has been paused since 2026-09-17
- Some games had `ball_valid_pct = 0%` because `ball_track_suspended` stayed True — a resume
  probe was added to the code in May 2026; no re-run of those games is recorded here
- **Per-player CV attribution: ~4%, an earlier estimate with no published scored sample** — slot identities not stable across long
  occlusions; aggregate team-level / position-level CV features are not validated either
  (the later frozen audit accepted no game as coordinate-quality evidence, [CV_TRACKING.md](CV_TRACKING.md))

### <a id="cv-signal-lift-in-production--shap--0"></a>Forecast lift from tracking features: not measured

I found no measured forecast lift from CV features. Earlier text gave this as **SHAP importance ≈ 0.0** for every CV
feature; the private lift file it cites (`cv_lift_report.json: has_cv_data: false`) says that no CV data was present,
which is not a per-feature importance reading. The retrain that was to test the lift did not run, and the pipeline is paused.

### Sportsbook scraper coverage (status as of 2026-06-11; not re-verified)

| Book | Live scraper status |
|------|---------------------|
| Pinnacle | Built; no close reading as of 2026-10-23 |
| Bovada | Running |
| FanDuel | Running |
| PrizePicks | Running |
| DraftKings | IP-blocked in production |
| Caesars | IP-blocked in production |
| BetMGM | IP-blocked (live); historical closes used in Gate 1 archives |

### Free-archive coverage gap

Not found in the free public archives I used (an undated earlier note put a paid feed at ~$30/mo; not re-checked):
- Full 2024-25 regular season
- Early 2025-26 (Oct 2025 – Jan 28 2026)
- 2025 NBA playoffs

The 8,360-bet historical sample is **partial-season**, not multi-season.

### NBA data feeds

This list describes the earlier setup; the feeds were not re-checked.

- `nba_api`: box / PBP / lineups; depth varies by source ([DATA_DEPTH.md](DATA_DEPTH.md); an earlier note said 30 seasons)
- `cdn.nba.com`: live boxscore + PBP — available
- ESPN injury feed + NBA official injury report — available
- Lineup-projection feed: **partial** — `nba_lineup_daemon` runs but coverage is uneven
  (some games miss starting lineups until tip)

---

## Model limitations

### Underprediction bias

On walk-forward out-of-fold player-games, points predictions averaged about 0.45 points below the
outcome. That is a residual against results; it says nothing about the other stats or a betting line. Calibration layer is scaffolded (`src/prediction/quantile_calibration.py`) but
not yet trained on enough real-close data to apply asymmetrically per stat.

### `sim_win_prob` polarity inversion (unpatched)

This section reports a private audit of 2026-05-27. Its current status and impact are not verified, and no public replay
backs its figures.

`sim_win_prob` (used as `pregame_win_prob` feature) was found **polarity-inverted at the source**.
`PossessionSimulator.simulate_game()` produces essentially random output (~50/50 for any
matchup); `_SIM_CACHE` freezes the first noisy result; corr(sim_win_prob, home_won) = **−0.194**.

- **v1 LGB models** — the audit read them as having learned to flip the input during training; the earlier wording here, "fine in production", is withdrawn as unchecked.
- **v2/v3 in-play heads blend 85% raw inverted signal × 15% model output** (2026-05-27 audit) → a defect in the in-play heads' inputs. It is not the measurement artifact retracted in packet section 4 (the +18.38% pregame figure was a market-follow artifact).
- **CLV impact of a patch: not measured.** No closing-line-value reading existed as of 2026-10-23 ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 5); the earlier unmeasured estimate was removed 2026-10-20.
- **Why unpatched:** patch requires coordinated v1-LGB retrain cascade, gated behind that work.
- Full audit: `vault/Models/Polarity Bug Audit 2026-05-27.md` (local-only vault).

Surfacing this publicly because it is a real, unfixed bug in the in-play heads' inputs (as of the 2026-05-27 audit; not re-checked since).

### AST candidate edge RETRACTED (2026-07-21)

The strongest candidate edge (assists) was stress-tested and **RETRACTED 2026-07-21 as
regime-dependent** — it broke in playoffs, and the in-series PBP replay (Finals G1–G3)
had a win-probability Brier worse than a coin flip over three games (no market comparison, so it is
not evidence about the market either way). Under the no-edge-claims rail, no ROI/dollar edge
is claimed anywhere; this stands as an honest reject, not a live edge.

### Recency vs volume

The documented win-probability sweep preferred two seasons to four (walk-forward Brier 0.198 against 0.206,
[ML_MODELS.md](ML_MODELS.md)). One sweep shows neither the cause nor a general rule for the other models.
Current stack uses 2023-24 + 2024-25 by default. This is intentional but means ~2 seasons of
training data — more sensitive to regime changes than a longer-window model.

### Quantile coverage

q10/q90 bands are scaled toward an 80% coverage target. Measured coverage varies by stat and window: 0.74-0.78 in
the May 2026 table ([changelog](../CHANGELOG.md) 0.14.0), while a later private probe read points at 82.87%, a little too
wide (commit `df0ba7494`). Coverage also drifts
on small-N stats (BLK/STL) where the q10 floors at zero.

---

## Open technical gaps

### Fresh-clone verify drift

- `verify_production_mae.py` and `verify_winprob.py` failed on a fresh clone until they were fixed on
  2026-07-20 (packet section 4). Both live in the private repository and need private data.
- What a public clone can run is `python scripts/platformkit/analytics_showcase/check_all.py`; see
  [REPRODUCE.md](../REPRODUCE.md). It re-checks committed artifacts, not the private corpora.
- Training data is gitignored.

### Kelly correlation penalty has no effect <a id="kelly-correlation-matrix-unpopulated"></a>

The saved correlation matrix (`data/models/prop_corr_matrix.json`, private, 2026-06-07) holds seven by seven values, but the bet selector calls the sizing function in `src/prediction/betting_portfolio.py` without the open exposure, so the penalty is multiplied by zero
and Kelly sizing treats selections as independent. Until 2026-12-30 this section said the matrix was empty and named a script that does not exist; a reading of the code that day corrected it.
How far, and in which direction, that misstates risk on correlated slates is not measured (this line earlier said it
overstates max-loss risk).

### Tennis cross-tour test: the two directions carried each other's name (corrected 2026-12-30)

The published tennis file named its two cross-tour results the wrong way round: the script that writes it read each direction from the other one's block. Trained on the men's tour and tested on 14,559 women's match states,
adding the pregame rating moves the Brier score from 0.1550 to 0.1432. Trained on the women's tour and tested on 40,516 men's match states, it moves from 0.1698 to 0.1597. No score and no verdict changed, only the names.
The dated record [cross-corpus replication](evidence/cross-corpus-replication.md) and its row in the [evidence list](evidence/README.md) are kept as written and still show the old names.
Source: `scripts/platformkit/analytics_showcase/out/tennis_showcase.json`; its script now fails its own check if the names and the tour sizes disagree.

---

## Operational fragility

### Daemon stability

Of the 9 long-running daemons under a watchdog (as of 2026-10-19; listed in [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 2B), **some went red intermittently at the last check in 2026-06** (Railway deploy in rollback
loop; scraper heartbeats go stale on IP rotation events; not re-measured since). A recorded July 2026 health
check returned `OVERALL: RED` ([operations](evidence/operations-reliability.md)). Current uptime is not verified, and deployment is a known weakness.

Known fragile services:

- `vault_dashboard_daemon` — depends on Railway deploy health
- `clv_tracker_daemon` — requires Pinnacle archive (not yet available)
- `bov_scraper`, `fd_scraper`, `pinnacle_scraper` — go yellow on IP rotation events
- `line_move_detector` — depends on three-book consensus; partial during off-season

### Test surface gaps

- **About 7,400 tests collected** ([capability list](CAPABILITIES.md), Serving and operations, as of 2026-10-19); the ~97–98% local pass rate is a 2026-06-11 figure, not re-run.
- Two separate private runs of late May 2026: critical path 48/48 passed (gate1, devig, kelly, clv, calibration), and
  in-play subset 63/63 passed. They do not establish a current pass rate.
- In the same period some suites failed on Windows (cp1252 encoding) and RunPod (missing pyarrow on
  fresh pods).
- No formal CI end-to-end integration gate (CV → features → predict → place); each stage has
  unit tests only.

---

## Commercial readiness

- **Zero real money placed.** By design. All six pre-registered [go-live gates](GO_LIVE_GATES.md) must pass, and then a person decides.
- **No SLA, no on-call rotation.** Solo build; uptime guarantees are premature.
- **API contract is unstable** — endpoints can change between releases; not versioned for external consumers.
- **Onboarding flow** is internal-only — no turnkey "drop in your bankroll, get bets" surface.

---

## Communication policy

When discussing CourtVision publicly:

- **No absolute claims.** "Guaranteed edge", "always profitable", "perfect calibration" are off-limits.
- **Public metrics carry a source.** Some can be re-checked from committed files; others summarize private runs
  recorded in the evidence packet. If a source disagrees with the README, the README is wrong.
- **Caveat scope.** Real-money L5-proxy gap, Pinnacle-archive gap, partial-season validation,
  CV-depth gap, and market-efficiency finding are all disclosed in headline sections — not buried
  in footnotes.
- **No real money has been placed.** Zero. No single metric changes that; see [GO_LIVE_GATES.md](GO_LIVE_GATES.md).

---

*Last verified: 2026-06-11 (header, retraction table and Sharp-book CLV section re-dated 2026-10-20; NBA close comparison, markout and fresh-clone entries corrected 2026-12-22; claims audit applied 2026-12-29). Audit trail: [`../CHANGELOG.md`](../CHANGELOG.md).*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
