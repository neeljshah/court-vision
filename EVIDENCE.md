# Evidence index

The project's main claims in one place: the number, the verdict, the file behind it and what a
reader can re-check. Some rows have a public check; others summarize private runs or cite a
recorded artifact, and each row says which.

**Live analytics site:** https://neeljshah.github.io/court-vision/

Ground rules for this page:

- **Calibration only.** Nothing here is a dollar, ROI, or betting-edge claim. The documented
  central result is that the market is efficient.
- **Losses are listed.** `MARKET_SHARPER_PROVISIONAL`, `TRAILS_CLOSE`, `BEHIND`, `UNDERPOWERED`, `REJECT`, and `RETRACTED`
  rows are part of the record, not footnotes.
- **Power is stated before results.** The minimum detectable effect of the market-relative
  rows is on [docs/evidence/POWER_PAGE_2026-09-22.md](docs/evidence/POWER_PAGE_2026-09-22.md) where it could be
  computed; that page marks the others unknown. It is dated: for the pregame comparisons use the 2026-09-24 recomputation (section A below), and its line numbers refer to the 2026-09-22 version of this file.
- **The corpora are documented before the results.** Data cards and the defect register are on [docs/evidence/CORPUS_DATA_CARDS_2026-09-22.md](docs/evidence/CORPUS_DATA_CARDS_2026-09-22.md).
- **Multiplicity is accounted for in writing.** The 0-of-60 result, its family, K and null are on [docs/evidence/MULTIPLICITY_MEMO_2026-09-22.md](docs/evidence/MULTIPLICITY_MEMO_2026-09-22.md).
- **No row without a source.** Numbers are transcribed from the cited file (a public artifact, or the packet's record of a private run); the audited
  narrative and the do-not-claim list live in
  [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md), and every generated receipt in
  [RECEIPTS.md](RECEIPTS.md).
- **Reproduce** = a command that runs on a fresh clone with no private data
  ([REPRODUCE.md](REPRODUCE.md)), unless the cell says it needs private corpora. Rows marked
  *recorded* or *RECEIPTS.md row* are read from a committed artifact: you can check the number
  against that file, but not re-run it, because the corpus behind it is private.

Verdict vocabulary (the packet's, as listed in `webapp/lib/packetVerdicts.ts`): `MATCHES_CLOSE` / `TRAILS_CLOSE` /
`MARKET_SHARPER_PROVISIONAL` / `MODEL_SHARPER_PROVISIONAL` / `BEHIND` / `UNDERPOWERED` / `INSUFFICIENT` / `HOLD` (mixed result, not shipped; from the prop-gate artifact, not the packet) / `REJECT` / `RETRACTED`.
Rows marked *descriptive (no verdict)* report a measurement and draw no verdict.

---

## A. Pregame calibration against the closing line

In this table a gap is model minus close on a lower-is-better score, so a positive gap means the model is worse.

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Pregame team-strength forecasts are within noise of the devigged close on NBA moneyline (underpowered) and trail it by small, interval-resolved margins on MLB moneyline and soccer O/U; nothing beats the close | per-corpus Brier / BSS table | `MATCHES_CLOSE` (NBA) / `TRAILS_CLOSE` (MLB, soccer) | [docs/MARKET_EFFICIENCY_PROOF.md](docs/MARKET_EFFICIENCY_PROOF.md), [docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md) | recorded |
| NBA pregame win probability, held-out half vs the Shin-devigged close | Brier 0.1735 model vs 0.1666 close, gap +0.0069, 95% CI [-0.0038, +0.0175], DM p 0.20, n=372 scored (743 in the overlap; the first half is the fit) | `MATCHES_CLOSE` (CI includes 0; underpowered: MDE 0.0152; with the proportional devig the same games give a close Brier of 0.1672 and the interval also includes 0; the price comes from saved ESPN odds, and it is not established that it is the final one) | [docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md), [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section 3 | `python -m scripts.platformkit.eval_gate.dm_recompute_pregame` (private corpora; also needs the private forecast builders, and prints `CORPUS MISSING` here) |
| MLB moneyline and soccer O/U 2.5, held-out half vs the devigged close, game-clustered intervals attached to the proof-page rows | MLB gap +0.0039 [+0.0028, +0.0051], DM p 3.6e-12, n=13,992; soccer gap +0.0076 [+0.0059, +0.0092], DM p 1.1e-19, n=7,558 | `TRAILS_CLOSE` (small, measurable; the proof page's MATCH was a fixed-threshold label). Soccer has a known fault, found 2026-12-27 and not yet rerun: a forecast could use results of matches played earlier on the same day, so read the soccer row as provisional ([known limitations](docs/KNOWN_LIMITATIONS.md)) | [docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md) | [Rescore the public soccer holdout](docs/evidence/pregame_vs_close/README.md) (one command, NumPy only; [its card](docs/evidence/pregame_vs_close/soccer_ou25_holdout_CARD.md) says whether the source's terms cover this derived file is still open), or compare it with the stated figures: `python -m scripts.platformkit.eval_gate.verify_public`. MLB, and a full rebuild of either, need private code and data. To test the method on synthetic rows: `python -m pytest scripts/platformkit/eval_gate/test_dm_recompute_pregame.py -q` |
| Tennis (ATP) match winner vs the devigged Pinnacle close | Brier 0.2177 model vs 0.2028 close, gap +0.0149, n=7,374; no interval was computed | `BEHIND` | [docs/MARKET_EFFICIENCY_PROOF.md](docs/MARKET_EFFICIENCY_PROOF.md) section 1, [docs/SPORTS_COVERAGE.md](docs/SPORTS_COVERAGE.md#tennis-atp--wta) | recorded (private corpus) |
| NBA win probability (pregame stack), 3-fold walk-forward | Brier 0.1930 (std 0.0084), n=1,473 | no market baseline in artifact | [results/winprob_walk_forward_results.json](results/winprob_walk_forward_results.json) | [RECEIPTS.md](RECEIPTS.md) row |
| MLB total runs, pregame CRPS vs market | 2.9331 vs 2.8808, delta -0.0523 [-0.1657, 0.0482], n=300 | `UNDERPOWERED` | [last_run_mlb.json](scripts/platformkit/benchmarks/crps_market/last_run_mlb.json) | [RECEIPTS.md](RECEIPTS.md) row |
| Per-sport reliability curves (NBA, MLB, soccer, tennis) | every pregame bin with its game count and gap (intervals are given only for the in-game curves) | descriptive (no verdict) | [docs/evidence/calibration/](docs/evidence/calibration/) | [live: calibration, in-game MLB and international soccer only](https://neeljshah.github.io/court-vision/analytics/calibration/) |
| Calibration decomposition (reliability / resolution / uncertainty) | per-sport table | descriptive (no verdict) | [docs/evidence/calibration-decomposition.md](docs/evidence/calibration-decomposition.md) | recorded |
| NBA player-prop accuracy, production-model chronological holdout | MAE: PTS 4.83, REB 1.92, AST 1.39, FG3M 0.89 (20,354 player-games) | accuracy, no market comparison | [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section 3 | recorded |

## B. In-game conditioning

In the market rows of this table a delta is market minus model, so a negative delta means the model scored worse.

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| NBA in-game win probability vs market, end of Q1 | Brier 0.2006 vs 0.1922, delta -0.0084 [-0.0161, -0.0008], n=1,592 | `MARKET_SHARPER_PROVISIONAL` | [last_run_ingame_nba_winprob_ALLGAMES_v3.json](scripts/platformkit/benchmarks/crps_market/last_run_ingame_nba_winprob_ALLGAMES_v3.json) | [RECEIPTS.md](RECEIPTS.md) row |
| NBA halftime / end of Q3 / Q4 under 5:00 | deltas -0.0040 / +0.0011 / +0.0019, all CIs include 0, n=1,593 | `UNDERPOWERED` (a fixed-checkpoint market benchmark; not the walk-forward end-Q3 estimate in the packet) | same artifact | [RECEIPTS.md](RECEIPTS.md) rows |
| MLB total runs, end of innings 6 / 7 / 8, CRPS vs market | deltas 0.6392 [0.3174, 0.9632] / 0.7327 [0.4131, 1.0810] / 1.4201 [0.9659, 1.8977], n=54 / 55 / 49 | `MODEL_SHARPER_PROVISIONAL` (small-sample retrospective diagnostic, not evidence of market outperformance; checkpoint times come from the tick corpus that later failed the join-integrity check in section C, and the row has not been re-run on the segmented corpus) | [last_run_ingame_mlb.json](scripts/platformkit/benchmarks/crps_market/last_run_ingame_mlb.json) | [RECEIPTS.md](RECEIPTS.md) rows |
| Soccer home-win probability, minute 60 / 75 | Brier deltas -0.0931 / -0.1075 (market closer), n=22 / 17 | `UNDERPOWERED` (the model price, the market price and the outcome all come from the soccer tick corpus that later failed the join-integrity check in section C; not re-run on the segmented corpus) | [last_run_ingame_soccer.json](scripts/platformkit/benchmarks/crps_market/last_run_ingame_soccer.json) | [RECEIPTS.md](RECEIPTS.md) rows |
| Conditioning on realized game state sharpens the forecaster against a STATIC pregame prior | Stricter re-run of 2026-09-04: NBA Brier 0.219 to 0.163 (1,313 games), MLB 0.249 to 0.128 (23,279 games); the model prior on top of the score alone takes off 0.0091 (NBA) and 0.00023 (MLB), so the score alone accounts for about 84% of the NBA gain ([S261](docs/evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)). The first published values did not reproduce: NBA 0.209 to 0.159, MLB 0.241 to 0.126, with the score alone at about 73% and 99% of the gain | sharpness vs static, not vs the market | [docs/INGAME_PROOF.md](docs/INGAME_PROOF.md), [docs/evidence/ingame-conditioning.md](docs/evidence/ingame-conditioning.md) | recorded (the commands printed on these pages run in the private tree only) |

## C. Rejects, retractions, and the instruments that caught them

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Gate A-0: in-game models against the contemporaneous Kalshi in-play price, paired ticks, game-clustered bootstrap | MLB Brier 0.2377 vs 0.2067, delta +0.0310 [0.0170, 0.0454], 227 games; soccer 0.2279 vs 0.1427, 51 games | `BEHIND` (measured 2026-09-14 on a corpus that later failed the project's own join-integrity check; the per-game segmented MLB revision -- 178 games / 27,351 ticks, Brier 0.1668 vs 0.1510 -- is published on the site with a regeneration receipt, and the market reference is still closer; these segmented figures are descriptive, no paired verdict exists on that corpus, and an estimate of the legitimate ticks it drops was withdrawn ([CHANGELOG](CHANGELOG.md) 0.19.0). A separately cleaned paired MLB test on 177 games still favours the market: 0.0170 Brier, 95% interval 0.0083 to 0.0254 ([S541](docs/evidence/harness/S541_gate_a0_rederive_2026-09-29.md)); the cleaned soccer test has 11 games and is underpowered, so soccer has no current verdict) | [docs/evidence/ingame/GATE_A0_2026-09-14.md](docs/evidence/ingame/GATE_A0_2026-09-14.md), [mlb-ingame-regeneration.json](webapp/public/data/audits/mlb-ingame-regeneration.json) | [live: join-integrity finding](https://neeljshah.github.io/court-vision/analytics/findings/ingame-join-integrity/) |
| Gate B: prior-season player-tracking aggregates added to the per-game prop model | pooled over all seasons, no gain above the pre-set threshold for pts, reb or ast (`CEILING_ZERO`); the nine stat-by-season cells are mixed (4 positive, 3 zero, 2 negative; all three stats are positive only in 2025-26, the one season where the per-game defender-matchup columns could be tested) | `REJECT` | [q06_gate_b_tracking_ablation_summary.json](docs/evidence/props/q06_gate_b_tracking_ablation_summary.json) | recorded |
| Per-game prop model + defender-matchup features | trained on the prior season, tested on 2025-26: all three stats ahead (ast not seed-stable); within-season check: reb ahead, pts underpowered, ast behind, none seed-stable | `HOLD` on all three (the artifact's verdict: not shipped) | [q15c_prop_game_model_matchup_summary.json](docs/evidence/props/q15c_prop_game_model_matchup_summary.json) | recorded |
| Win-probability feature challenger | Brier 0.2161 challenger vs 0.1808 Elo vs 0.1647 close, 265 test games (re-run on refreshed tables, 2026-09-14) | `BEHIND` (both Elo and the close) | [Q16_WINPROB_FEATURE_CHALLENGER_2026-09-14.md](docs/evidence/pregame/Q16_WINPROB_FEATURE_CHALLENGER_2026-09-14.md) | recorded |
| Signal discovery: 60 candidate signal classes through the leak-free gate | 0 of 60 shipped (verdicts only: per-signal statistics were not archived, so the family-wide SPA test is `NOT_EVALUABLE`); separately, 513 REJECT / DEFER verdicts in a private ledger (an earlier count, NBA and MLB only; the published ledger export holds 628 reject rows across reruns, 68 distinct sport-and-signal pairs, [reject_graveyard.json](scripts/platformkit/analytics_showcase/out/reject_graveyard.json)) | `REJECT` (the expected shape of honest discovery) | [retro_correction_report.txt](scripts/platformkit/eval_gate/retro_correction_report.txt), [spa_catalog_report.txt](scripts/platformkit/eval_gate/spa_catalog_report.txt), [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section G | recorded |
| The retracted headline figures, what was wrong with each, and how each was caught | six figures | `RETRACTED` | [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section 4 (all six), [docs/evidence/retraction-story.md](docs/evidence/retraction-story.md), [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) | [live: retraction finding](https://neeljshah.github.io/court-vision/evidence/retractions/) |
| Leak instruments: per-fold date assertion, truncation invariance, staged-path leak guard | the staged-path guard's test runs here; the other two are recorded (their code is in the private tree) | engineering control | [docs/evidence/leak-instruments.md](docs/evidence/leak-instruments.md), [tests/platform/test_no_leak_paths_staged.py](tests/platform/test_no_leak_paths_staged.py) | `python -m pytest tests/platform/test_no_leak_paths_staged.py -q` (without a Git index only the classifier test runs) |

## D. Intelligence layer

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Derived intelligence layer between raw data and models | 151 files in the private tree (counted 2026-09-03); the public guide lists an early subset, and the sport briefs summarize reports | descriptive (no verdict) | [docs/INTELLIGENCE.md](docs/INTELLIGENCE.md), [docs/evidence/intelligence/](docs/evidence/intelligence/) | recorded |
| Fact-claims corpus, generated vs re-verified split | 103,048 generated; 101,864 verified in a sample of 101,865, as recorded in July 2026 (provenance, not predictive accuracy). The public command reads that recorded tally; it does not recompute the claims | descriptive (no verdict) | [claims_corpus_meta.json](scripts/platformkit/analytics_showcase/out/claims_corpus_meta.json) | `python -m scripts.platformkit.analytics_showcase.claims_corpus_meta --check` (read the sample size from `generated_vs_validated.n_claims_sampled_for_validation` in the linked JSON) |
| Card atlas | 1,549 cards: 1,462 for entities, 61 for pitch populations, 26 for calibration | descriptive (no verdict) | [webapp/public/data/showcase/](webapp/public/data/showcase/) | [live site](https://neeljshah.github.io/court-vision/) |

## E. The analytics site

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Showcase modules that have a self-check pass it on a bare clone | [October 20 public audit](docs/evidence/REPRODUCE_AUDIT_2026-10-20.md): 110 module files, of which 96 contain a `--check` flag and pass, 0 fail, 14 have none. One of the 96 was a shared helper that only mentioned the flag (`_clone_safe.py`); the runner then stopped counting it, so the [GitHub run of 2026-12-30](https://github.com/neeljshah/court-vision/actions/runs/52664485528) reads 110 files, 95 pass, 0 fail, 15 without a check; with the checks added later that day [the next run](https://github.com/neeljshah/court-vision/actions/runs/52680768241) reads 111 files, 100 pass, 0 fail, 11 without a check. The saved report, of 2026-10-20, counts one extra private module (97 of 111) | CI-enforced | [check_all_report.json](scripts/platformkit/analytics_showcase/out/check_all_report.json) | `python scripts/platformkit/analytics_showcase/check_all.py` |
| Research papers, each with evidence paths checked against the published artifacts | see site | CI-enforced | [webapp/public/data/papers/](webapp/public/data/papers/) | [live: papers](https://neeljshah.github.io/court-vision/analytics/papers/) |
| Published JSON is checked before deploy | every file must parse and hold only finite numbers; selected files have further rules | CI-enforced | [webapp/scripts/verify-public-json.mjs](webapp/scripts/verify-public-json.mjs) | runs in [deploy-demo.yml](.github/workflows/deploy-demo.yml) |

## F. Engineering discipline

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Two site gates: the deploy job fails if edge or betting-result wording appears in the analytics pages or their published data ([deploy-demo.yml](.github/workflows/deploy-demo.yml)), and the site QA run fails if one of five retracted figures appears in the exported pages outside an allow-list of retraction and methodology routes (the sixth is not checked by this grep, because its digits also occur in ordinary statistics) | deploy: pushes to `master` that change `webapp/`; QA: pushes to `master` or `main` and pull requests that change `webapp/` (Markdown files such as this one are not covered) | CI-enforced (the QA run does not block the deploy job) | [webapp-qa.yml](.github/workflows/webapp-qa.yml), [docs/HONESTY_SYSTEM.md](docs/HONESTY_SYSTEM.md) | push |
| The one results row that public files allow is recomputed on every push to `master` (soccer over/under 2.5) | 1 row recomputed and equal, 5 listed as not recomputable ([run of 2026-12-30](https://github.com/neeljshah/court-vision/actions/runs/52664487641)). It rescores saved forecasts; it does not rebuild them | CI-enforced | [verify.yml](.github/workflows/verify.yml), [verify_public.py](scripts/platformkit/eval_gate/verify_public.py) | `python -m scripts.platformkit.eval_gate.verify_public` |
| Walk-forward harness, leak guard, calibration and deflated-metric code | readable source | engineering sample | [scripts/platformkit/eval_gate/](scripts/platformkit/eval_gate/), [kernel/](kernel/) | `python -m pytest scripts/platformkit/eval_gate/test_leak_contract.py -q` |
| Order-lifecycle code has no reachable live path; tested against a mock exchange (that test needs the private tree) | two gates plus a hard refusal in the code | engineering control | [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section G | recorded |
| Football broadcast tracking: work sample. Seven full broadcasts went through; one failed the camera check and is left out. AI readers and code scored the checks, no person did, mostly on matches also used for tuning. How far a dot is from the player's true spot is not measured; code is private | on six matches the map is on for 99.2 of 587 minutes (17%), with at least one person placed; five have ball marks, shirt numbers and names; in sampled wide shots the map had 45 of 586 outfield player sightings (8%) | work sample | [football page](https://neeljshah.github.io/court-vision/soccer-tracking/), [docs/FOOTBALL_TRACKING.md](docs/FOOTBALL_TRACKING.md) | not reproducible here (private code) |


<details>
<summary>Review the code behind the numbers</summary>

1. [Rescore the soccer forecasts](scripts/platformkit/eval_gate/score_vs_close.py): checks identities and values, refuses bad input, takes the paired difference before rounding.
2. [See a known answer and a deliberately broken input](scripts/platformkit/eval_gate/test_score_vs_close.py): fixed Brier scores, a duplicate match, refusal exit codes.
3. [See which past games the model can use](scripts/platformkit/eval_gate/walkforward.py): the time comparison, the exclusion windows and the optional strict field list.
4. [Watch late features get rejected](scripts/platformkit/eval_gate/test_leak_contract.py): same-day leakage, and one case under optimized Python.
5. [Check a known gap on held-out rows](scripts/platformkit/eval_gate/test_dm_recompute_pregame.py): plants a gap, then spoils only the fit half.
6. [See why a flat forecast can look calibrated](scripts/platformkit/eval_gate/test_eval_core.py): calibration against resolution, grouped against independent observations.
7. [Compare sports with and without a clock](kernel/testing/fixtures.py): two small example sports built in memory.
8. [See all adapter errors together](kernel/testing/conformance.py): collects every problem and lists them in one exception.
9. [Read a question the data could not answer](domains/soccer/knowledge/validation_ledger.jsonl): line 1; no player took a penalty in both halves of the season, so effect and p-value stay empty.
10. [Check what the staged-file filter catches](tests/platform/test_no_leak_paths_staged.py): examples that must be blocked and examples that must pass.

</details>

## G. Execution discipline (paper only -- no live order path exists)

Read this section with its caveat: these rows show *discipline*, not a working trading system.
The execution modules below are published as readable source; part of what they import lives in the
private tree, so most do not run here. The ledger race test in the table below does; the lifecycle test does not.
The published window of the forward paper series is 2026-10-06 to 2026-10-22 (last row below and
[JOB_EVIDENCE_PACKET.md section 5](docs/JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23)); it has no
calibration verdict as of 2026-10-23 (the last published summary), and it skips days when the host laptop is off. On MLB the in-game model trails the live
market price; soccer has no usable verdict (section C). Both facts are part of the record.

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| A complete order lifecycle (submit, ack, partial, fill, cancel/replace, settle) with the live path deliberately unreachable: an explicit `live=True`, an environment flag that is deliberately never set, and a final hard refusal in the code | two gates plus a hard refusal in the code | engineering control | [executor/lifecycle.py](scripts/platformkit/execution/executor/lifecycle.py) | read the module header |
| Pre-registered thresholds with their registration date (the spread and divergence caps also name their source measurement); a threshold moved after seeing its own result is treated as curve-fitting | every constant dated | engineering control | [execution/thresholds.py](scripts/platformkit/execution/thresholds.py) | read the module |
| A venue fee model that raises on a unit error rather than returning a zero fee (an unparseable price does return zero) and names what it could not verify | tested against golden numbers | engineering control | [execution/venue_fees.py](scripts/platformkit/execution/venue_fees.py) | recorded |
| Guards against fabricated closing-line value: off-market prices are filtered at read time without mutating the ledger | two-condition rule | engineering control | [clv_ledger.py](scripts/platformkit/clv_ledger.py) | recorded |
| The circuit breaker gates on the median, not the flattering fat-tailed mean | pre-registered 2026-07-15 | engineering control | [execution/circuit_breaker.py](scripts/platformkit/execution/circuit_breaker.py) | recorded |
| The paper-execution audit publishes its own nulls: every logged paper bet is `executed=False` (the audit counts no filled order), and realized closing-line value is null where no independent close feed exists | see artifact | descriptive (no verdict) | [docs/evidence/execution-honesty.md](docs/evidence/execution-honesty.md), [paper_execution_audit.json](scripts/platformkit/analytics_showcase/out/paper_execution_audit.json) | recorded |
| A check-then-append race in the ledger writer, closed and proven by a test that races two real OS processes | test passes | engineering control | [clv_ledger_io.py](scripts/platformkit/clv_ledger_io.py), [test_clv_ledger_io.py](scripts/platformkit/test_clv_ledger_io.py) | `python -m pytest scripts/platformkit/test_clv_ledger_io.py -q` |
| The bar for any real order is fixed in advance: six gates, including 8 weeks of fee-netted shadow markout with an interval excluding 0 on two market families; no gate may be weakened after its own result | pre-registered 2026-09-17; G6 has not started as of 2026-10-19 (zero weeks collected: the paper desk runs, but fill realism is counts-only, every fee-netted markout cell in its receipts is INSUFFICIENT, and no qualifying series exists yet; last row of this table) | pre-registration | [docs/GO_LIVE_GATES.md](docs/GO_LIVE_GATES.md) | read the page |
| An integrity checker that fails the project's own headline in-game corpus, shipped with the finding it produced | exit 1 on the original corpus, which is private (on a public clone it exits 2, no data) | engineering control | [check_ingame_join_integrity.py](scripts/platformkit/check_ingame_join_integrity.py) | [live: join-integrity finding](https://neeljshah.github.io/court-vision/analytics/findings/ingame-join-integrity/) |
| Forward paper record 2026-10-06 to 2026-10-22 (no schedule on 10-11, 10-17 or 10-18): 130 games served on prospective schedules, 13 night receipts (4 COMPLETE, 9 PARTIAL), every scoreboard cell INSUFFICIENT, 0 of 61 judged games qualified | as of 2026-10-23, before that day's rerun of night 10-20, which is COMPLETE | descriptive (no verdict) | [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section 5 (these counts), [docs/PAPER_DESK_RECORD.md](docs/PAPER_DESK_RECORD.md) (day by day), [cumulative/2026-10-22.md](docs/evidence/forward/cumulative/2026-10-22.md) (a longer window that starts 2026-09-22, so its totals are larger) | recorded |

---

**Navigate:** [README](README.md) - [Receipts](RECEIPTS.md) - [Reproduce](REPRODUCE.md) - [Job Evidence Packet](docs/JOB_EVIDENCE_PACKET.md) - [Doc map](docs/INDEX.md)
