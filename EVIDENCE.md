# Evidence index

Every claim this project makes, in one table: the number, the verdict, the file that proves it,
the command that re-checks it, and the live page that shows it.

**Live analytics site:** https://neeljshah.github.io/court-vision/

Ground rules for this page:

- **Calibration only.** Nothing here is a dollar, ROI, or betting-edge claim. The documented
  central result is that the market is efficient.
- **Losses are listed.** `MARKET_SHARPER_PROVISIONAL`, `TRAILS_CLOSE`, `BEHIND`, `UNDERPOWERED`, `REJECT`, and `RETRACTED`
  rows are part of the record, not footnotes.
- **Power is stated before results.** The minimum detectable effect of every market-relative
  row -- which rows could have answered their question at all -- is on
  [docs/evidence/POWER_PAGE_2026-09-22.md](docs/evidence/POWER_PAGE_2026-09-22.md). That page is dated: its NBA pregame verdict was superseded on 2026-09-24 (section A below), and its line numbers refer to the 2026-09-22 version of this file.
- **The corpora are documented before the results.** Data cards and the defect register are on [docs/evidence/CORPUS_DATA_CARDS_2026-09-22.md](docs/evidence/CORPUS_DATA_CARDS_2026-09-22.md).
- **Multiplicity is accounted for in writing.** The 0-of-60 result, its family, K and null are on [docs/evidence/MULTIPLICITY_MEMO_2026-09-22.md](docs/evidence/MULTIPLICITY_MEMO_2026-09-22.md).
- **No row without an artifact.** Numbers are transcribed from the cited file; the audited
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

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Pregame team-strength forecasts are within noise of the devigged close on NBA moneyline (underpowered) and trail it by small, interval-resolved margins on MLB moneyline and soccer O/U; nothing beats the close | per-corpus Brier / BSS table | `MATCHES_CLOSE` (NBA) / `TRAILS_CLOSE` (MLB, soccer) | [docs/MARKET_EFFICIENCY_PROOF.md](docs/MARKET_EFFICIENCY_PROOF.md), [docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md) | recorded |
| NBA pregame win probability, held-out half vs the Shin-devigged close | Brier 0.1735 model vs 0.1666 close, gap +0.0069, 95% CI [-0.0038, +0.0175], DM p 0.20, n=372 scored (743 in the overlap; the first half is the fit) | `MATCHES_CLOSE` (CI includes 0; underpowered: MDE 0.0152) | [docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md), [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section 3 | `python -m scripts.platformkit.eval_gate.dm_recompute_pregame` (private corpora) |
| MLB moneyline and soccer O/U 2.5, held-out half vs the devigged close, game-clustered intervals attached to the proof-page rows | MLB gap +0.0039 [+0.0028, +0.0051], DM p 3.6e-12, n=13,992; soccer gap +0.0076 [+0.0059, +0.0092], DM p 1.1e-19, n=7,558 | `TRAILS_CLOSE` (small, measurable; the proof page's MATCH was a fixed-threshold label) | [docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md) | same command (private corpora); test `python -m pytest scripts/platformkit/eval_gate/test_dm_recompute_pregame.py -q` |
| NBA win probability, 3-fold walk-forward | Brier 0.1930 (std 0.0084), n=1,473 | no market baseline in artifact | [results/winprob_walk_forward_results.json](results/winprob_walk_forward_results.json) | [RECEIPTS.md](RECEIPTS.md) row |
| MLB total runs, pregame CRPS vs market | 2.9331 vs 2.8808, delta -0.0523 [-0.1657, 0.0482], n=300 | `UNDERPOWERED` | [last_run_mlb.json](scripts/platformkit/benchmarks/crps_market/last_run_mlb.json) | [RECEIPTS.md](RECEIPTS.md) row |
| Per-sport reliability curves (NBA, MLB, soccer, tennis) | every pregame bin with its game count and gap (intervals are given only for the in-game curves) | descriptive (no verdict) | [docs/evidence/calibration/](docs/evidence/calibration/) | [live: calibration, in-game MLB and international soccer only](https://neeljshah.github.io/court-vision/analytics/calibration/) |
| Calibration decomposition (reliability / resolution / uncertainty) | per-sport table | descriptive (no verdict) | [docs/evidence/calibration-decomposition.md](docs/evidence/calibration-decomposition.md) | recorded |
| NBA player-prop accuracy, production-model chronological holdout | MAE: PTS 4.83, REB 1.92, AST 1.39, FG3M 0.89 (20,354 player-games) | accuracy, no market comparison | [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section 3 | recorded |

## B. In-game conditioning

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| NBA in-game win probability vs market, end of Q1 | Brier 0.2006 vs 0.1922, delta -0.0084 [-0.0161, -0.0008], n=1,592 | `MARKET_SHARPER_PROVISIONAL` | [last_run_ingame_nba_winprob_ALLGAMES_v3.json](scripts/platformkit/benchmarks/crps_market/last_run_ingame_nba_winprob_ALLGAMES_v3.json) | [RECEIPTS.md](RECEIPTS.md) row |
| NBA halftime / end of Q3 / Q4 under 5:00 | deltas -0.0040 / +0.0011 / +0.0019, all CIs include 0, n=1,593 | `UNDERPOWERED` | same artifact | [RECEIPTS.md](RECEIPTS.md) rows |
| MLB total runs, end of innings 6 / 7 / 8, CRPS vs market | deltas 0.6392 [0.3174, 0.9632] / 0.7327 [0.4131, 1.0810] / 1.4201 [0.9659, 1.8977], n=54 / 55 / 49 | `MODEL_SHARPER_PROVISIONAL` (small-sample retrospective diagnostic, not evidence of market outperformance; checkpoint times come from the tick corpus that later failed the join-integrity check in section C, and the row has not been re-run on the segmented corpus) | [last_run_ingame_mlb.json](scripts/platformkit/benchmarks/crps_market/last_run_ingame_mlb.json) | [RECEIPTS.md](RECEIPTS.md) rows |
| Soccer home-win probability, minute 60 / 75 | Brier deltas -0.0931 / -0.1075 (market closer), n=22 / 17 | `UNDERPOWERED` (the model price, the market price and the outcome all come from the soccer tick corpus that later failed the join-integrity check in section C; not re-run on the segmented corpus) | [last_run_ingame_soccer.json](scripts/platformkit/benchmarks/crps_market/last_run_ingame_soccer.json) | [RECEIPTS.md](RECEIPTS.md) rows |
| Conditioning on realized game state sharpens the forecaster against a STATIC pregame prior | NBA Brier 0.209 to 0.159; MLB 0.241 to 0.126; the score alone accounts for about 73% of the NBA gain and about 99% of the MLB gain. A stricter re-run on 2026-09-04 kept the order but did not reproduce these values: NBA 0.219 to 0.163 (1,313 games), MLB 0.249 to 0.128 (23,279 games); in the re-run the score alone accounts for about 84% of the NBA gain ([S261](docs/evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)) | sharpness vs static, not vs the market | [docs/INGAME_PROOF.md](docs/INGAME_PROOF.md), [docs/evidence/ingame-conditioning.md](docs/evidence/ingame-conditioning.md) | recorded (the commands printed on these pages run in the private tree only) |

## C. Rejects, retractions, and the instruments that caught them

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Gate A-0: in-game models against the contemporaneous Kalshi in-play price, paired ticks, game-clustered bootstrap | MLB Brier 0.2377 vs 0.2067, delta +0.0310 [0.0170, 0.0454], 227 games; soccer 0.2279 vs 0.1427, 51 games | `BEHIND` (measured 2026-09-14 on a corpus that later failed the project's own join-integrity check; the per-game segmented MLB revision -- 178 games / 27,351 ticks, Brier 0.1668 vs 0.1510 -- is published on the site with a regeneration receipt, and the market reference is still closer; a later check found that this segmentation also drops some legitimate ticks, which does not change the verdict ([CHANGELOG](CHANGELOG.md) 0.19.0); soccer kept 27 of 51 files and its verdict has not been re-established) | [docs/evidence/ingame/GATE_A0_2026-09-14.md](docs/evidence/ingame/GATE_A0_2026-09-14.md), [mlb-ingame-regeneration.json](webapp/public/data/audits/mlb-ingame-regeneration.json) | [live: join-integrity finding](https://neeljshah.github.io/court-vision/analytics/findings/ingame-join-integrity/) |
| Gate B: prior-season player-tracking aggregates added to the per-game prop model | overall `CEILING_ZERO` for pts, reb and ast (pooled rule); the nine stat-by-season cells are mixed (4 positive, 3 zero, 2 negative; all three stats are positive only in 2025-26, the one season where the per-game defender-matchup columns could be tested) | `REJECT` | [q06_gate_b_tracking_ablation_summary.json](docs/evidence/props/q06_gate_b_tracking_ablation_summary.json) | recorded |
| Per-game prop model + defender-matchup features | trained on the prior season, tested on 2025-26: all three stats ahead (ast not seed-stable); within-season check: reb ahead, pts underpowered, ast behind, none seed-stable | `HOLD` on all three (the artifact's verdict: not shipped) | [q15c_prop_game_model_matchup_summary.json](docs/evidence/props/q15c_prop_game_model_matchup_summary.json) | recorded |
| Win-probability feature challenger | Brier 0.2161 challenger vs 0.1808 Elo vs 0.1647 close, 265 test games (re-run on refreshed tables, 2026-09-14) | `BEHIND` (both Elo and the close) | [Q16_WINPROB_FEATURE_CHALLENGER_2026-09-14.md](docs/evidence/pregame/Q16_WINPROB_FEATURE_CHALLENGER_2026-09-14.md) | recorded |
| Signal discovery: 60 candidate signal classes through the leak-free gate | 0 of 60 shipped (verdicts only: per-signal statistics were not archived, so the family-wide SPA test is `NOT_EVALUABLE`); separately, 513 REJECT / DEFER verdicts in a private ledger (an earlier count, NBA and MLB only; the published ledger export holds 628 reject rows across reruns) | `REJECT` (the expected shape of honest discovery) | [retro_correction_report.txt](scripts/platformkit/eval_gate/retro_correction_report.txt), [spa_catalog_report.txt](scripts/platformkit/eval_gate/spa_catalog_report.txt), [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section G | recorded |
| The retracted headline figures, what was wrong with each, and how each was caught | six figures | `RETRACTED` | [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section 4 (all six), [docs/evidence/retraction-story.md](docs/evidence/retraction-story.md), [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) | [live: retraction finding](https://neeljshah.github.io/court-vision/analytics/findings/retraction/) |
| Leak instruments: per-fold date assertion, truncation invariance, staged-path leak guard | the staged-path guard's test runs here; the other two are recorded (their code is in the private tree) | engineering control | [docs/evidence/leak-instruments.md](docs/evidence/leak-instruments.md), [tests/platform/test_no_leak_paths_staged.py](tests/platform/test_no_leak_paths_staged.py) | `python -m pytest tests/platform/test_no_leak_paths_staged.py -q` |

## D. Intelligence layer

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Derived intelligence layer between raw data and models | 151 files, manifest per sport | descriptive (no verdict) | [docs/INTELLIGENCE.md](docs/INTELLIGENCE.md), [docs/evidence/intelligence/](docs/evidence/intelligence/) | recorded |
| Fact-claims corpus, generated vs re-verified split | 103,048 generated; 101,864 recompute from their declared source and formula (provenance, not predictive accuracy) | descriptive (no verdict) | [claims_corpus_meta.json](scripts/platformkit/analytics_showcase/out/claims_corpus_meta.json) | `python -m scripts.platformkit.analytics_showcase.claims_corpus_meta --check` |
| Entity atlas | 1,549 entity cards | descriptive (no verdict) | [webapp/public/data/showcase/](webapp/public/data/showcase/) | [live site](https://neeljshah.github.io/court-vision/) |

## E. The analytics site

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Every committed showcase artifact re-verifies on a bare clone | 0 FAIL is the bar | CI-enforced | [check_all_report.json](scripts/platformkit/analytics_showcase/out/check_all_report.json) | `python scripts/platformkit/analytics_showcase/check_all.py` |
| Research papers, each with evidence paths checked against the published artifacts | see site | CI-enforced | [webapp/public/data/papers/](webapp/public/data/papers/) | [live: papers](https://neeljshah.github.io/court-vision/analytics/papers/) |
| Published JSON is scrubbed and receipt-checked before deploy | every file | CI-enforced | [webapp/scripts/verify-public-json.mjs](webapp/scripts/verify-public-json.mjs) | runs in [deploy-demo.yml](.github/workflows/deploy-demo.yml) |

## F. Engineering discipline

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| Two site gates: the deploy job fails if edge or betting-result wording appears in the analytics pages or their published data ([deploy-demo.yml](.github/workflows/deploy-demo.yml)), and the site QA run fails if one of five retracted figures appears in the exported pages outside retraction framing (the sixth is not checked by this grep, because its digits also occur in ordinary statistics) | every push that changes `webapp/` (Markdown files such as this one are not covered) | CI-enforced (the QA run does not block the deploy job) | [webapp-qa.yml](.github/workflows/webapp-qa.yml), [docs/HONESTY_SYSTEM.md](docs/HONESTY_SYSTEM.md) | push |
| Walk-forward harness, leak guard, calibration and deflated-metric code | readable source | engineering sample | [scripts/platformkit/eval_gate/](scripts/platformkit/eval_gate/), [kernel/](kernel/) | `python -m pytest scripts/platformkit/eval_gate/test_leak_contract.py -q` |
| Order-lifecycle code has no reachable live path; tested against a mock exchange | two gates plus a hard refusal in the code | engineering control | [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section G | recorded |
| Football broadcast tracking: work sample; spot checks by a separate vision model; position accuracy in metres not scored; code is private | no number | work sample | [football page](https://neeljshah.github.io/court-vision/soccer-tracking/), [docs/FOOTBALL_TRACKING.md](docs/FOOTBALL_TRACKING.md) | not reproducible here (private code) |


## G. Execution discipline (paper only -- no live order path exists)

Read this section with its caveat: these rows show *discipline*, not a working trading system.
The execution modules below are published as readable source; their wider import closure lives in the
private tree, so they are not runnable from this repository.
The forward paper series has run since 2026-10-06 (last row below and
[JOB_EVIDENCE_PACKET.md section 5](docs/JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23)); it has no
calibration verdict as of 2026-10-23, and it skips days when the host laptop is off. The in-game models trail the live
market reference (section C). Both facts are part of the record.

| Claim | Number | Verdict | Artifact | Reproduce |
|---|---|---|---|---|
| A complete order lifecycle (submit, ack, partial, fill, cancel/replace, settle) with the live path deliberately unreachable: an explicit `live=True`, an environment flag that is deliberately never set, and a final hard refusal in the code | two gates plus a hard refusal in the code | engineering control | [executor/lifecycle.py](scripts/platformkit/execution/executor/lifecycle.py) | read the module header |
| Pre-registered thresholds with their registration date (the spread and divergence caps also name their source measurement); a threshold moved after seeing its own result is treated as curve-fitting | every constant dated | engineering control | [execution/thresholds.py](scripts/platformkit/execution/thresholds.py) | read the module |
| A venue fee model that fails closed (raises on a unit error rather than returning a zero fee) and names what it could not verify | tested against golden numbers | engineering control | [execution/venue_fees.py](scripts/platformkit/execution/venue_fees.py) | recorded |
| Guards against fabricated closing-line value: off-market prices are filtered at read time without mutating the ledger | two-condition rule | engineering control | [clv_ledger.py](scripts/platformkit/clv_ledger.py) | recorded |
| The circuit breaker gates on the median, not the flattering fat-tailed mean | pre-registered 2026-07-15 | engineering control | [execution/circuit_breaker.py](scripts/platformkit/execution/circuit_breaker.py) | recorded |
| The paper-execution audit publishes its own nulls: every logged paper bet is `executed=False`, and realized closing-line value is null where no independent close feed exists | see artifact | descriptive (no verdict) | [docs/evidence/execution-honesty.md](docs/evidence/execution-honesty.md), [paper_execution_audit.json](scripts/platformkit/analytics_showcase/out/paper_execution_audit.json) | recorded |
| A check-then-append race in the ledger writer, closed and proven by a test that races two real OS processes | test passes | engineering control | [clv_ledger_io.py](scripts/platformkit/clv_ledger_io.py), [test_clv_ledger_io.py](scripts/platformkit/test_clv_ledger_io.py) | `python -m pytest scripts/platformkit/test_clv_ledger_io.py -q` |
| The bar for any real order is fixed in advance: six gates, including 8 weeks of fee-netted shadow markout with an interval excluding 0 on two market families; no gate may be weakened after its own result | pre-registered 2026-09-17; G6 has not started as of 2026-10-19 (zero weeks collected: the paper desk runs, but fill realism is counts-only, every fee-netted markout cell in its receipts is INSUFFICIENT, and no qualifying series exists yet; last row of this table) | pre-registration | [docs/GO_LIVE_GATES.md](docs/GO_LIVE_GATES.md) | read the page |
| An integrity checker that fails the project's own headline in-game corpus, shipped with the finding it produced | exit 1 on the original corpus | engineering control | [check_ingame_join_integrity.py](scripts/platformkit/check_ingame_join_integrity.py) | [live: join-integrity finding](https://neeljshah.github.io/court-vision/analytics/findings/ingame-join-integrity/) |
| Forward paper record 2026-10-06 to 2026-10-22 (no schedule on 10-11, 10-17 or 10-18): 130 games served on prospective schedules, 13 night receipts (4 COMPLETE, 9 PARTIAL), every scoreboard cell INSUFFICIENT, 0 of 61 judged games qualified | as of 2026-10-23, before that day's rerun of night 10-20, which is COMPLETE | descriptive (no verdict) | [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) section 5 (these counts), [cumulative/2026-10-22.md](docs/evidence/forward/cumulative/2026-10-22.md) (a longer window that starts 2026-09-22, so its totals are larger) | recorded |

---

**Navigate:** [README](README.md) - [Receipts](RECEIPTS.md) - [Reproduce](REPRODUCE.md) - [Job Evidence Packet](docs/JOB_EVIDENCE_PACKET.md) - [Doc map](docs/INDEX.md)
