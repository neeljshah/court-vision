# Documentation Index -- the whole system, link by link

> **Repository layout note (2026-09-17).** The public repository is the evidence surface: the analytics site, the documentation, the evidence artifacts, the eval gate and the sport-blind kernel. The production engine, adapters, API, operational tooling and bulk corpora (`src/`, `api/`, `domains/` except its four public hypothesis ledgers, most of `scripts/` and `tests/`, `data/`) are kept in a private repository; reviewers can request read access. A path cited below that is not in this tree resolves there at tag `pre-minimize-2026-09-17`.

> **This is the map.** Land here from the [README](../README.md) and you can reach every
> aspect of the system by following links -- from the raw data feeds, through the models, the
> simulator, the calibration gates, the line-shopping and execution layer, the live in-game
> repricer, the autonomous self-improvement loop, and the agentic pipeline that built it all.
>
> Everything linked here is **tracked and published**. Honesty rails are non-negotiable: every
> prediction number is calibration / sharpness (Brier / RMSE / ECE), **never a dollar edge**, and
> the single truth-source for any number is
> [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

## Pick your path

| You are a... | Read in this order |
|--------------|--------------------|
| **Recruiter / quant reviewer** | [QUANT_BRIEF (one page, desk terms)](QUANT_BRIEF.md) -> [README](../README.md) -> [EVIDENCE index](../EVIDENCE.md) -> [CAPABILITIES (the whole system on one page)](CAPABILITIES.md) -> [live analytics site](https://neeljshah.github.io/court-vision/) ([site guide](ANALYTICS_SITE.md)) -> [JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md) -> [PREDICTOR_PLATFORM](PREDICTOR_PLATFORM.md) -> [PROOFS](PROOFS.md) -> [KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) |
| **Engineer / architect** | [ARCHITECTURE](../ARCHITECTURE.md) -> [PLATFORM](PLATFORM.md) -> [architecture/system-overview](architecture/system-overview.md) -> [ML_MODELS](ML_MODELS.md) -> [API](API.md) |
| **Quant / methodology** | [quant-methodology](quant-methodology.md) -> [backtest-methodology](backtest-methodology.md) -> [research/validation-methodology](research/validation-methodology.md) -> [MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md) |
| **Market-efficiency researcher** | [MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md) -> [quant-methodology](quant-methodology.md) -> [JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md) -> [KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) |
| **Operator / deployer** | [PRODUCTION_RUNBOOK](PRODUCTION_RUNBOOK.md) -> operations/data-pipeline *(private repository)* -> [LIVE_OPERATOR_RUNBOOK](LIVE_OPERATOR_RUNBOOK.md) -> [DEPLOY_RAILWAY](DEPLOY_RAILWAY.md) |
| **Tracking reviewer** | [where each sport stands](TRACKING.md#where-each-sport-stands) -> [football sample](FOOTBALL_TRACKING.md) -> [checks and limits](FOOTBALL_TRACKING_QA.md) -> [basketball checks](BASKETBALL_TRACKING.md) -> [the September 2026 audit](TRACKING.md#the-september-2026-audit-frozen) |
| **Curious how AI built it** | [BUILT_WITH_CLAUDE](BUILT_WITH_CLAUDE.md) |
| **Want the long-form tour** | [SYSTEM_TOUR](SYSTEM_TOUR.md) and [part 2](SYSTEM_TOUR_PART2.md) (the pre-2026-09-17 README, kept in two parts) |

New to the vocabulary? Keep the [GLOSSARY](GLOSSARY.md) open in a tab (CLV, leak-free,
walk-forward, Shin devig, Brier, Kelly, devig, parity, ...).

## Every part of the system, and the public files that show it

The public repository holds the evidence, the site and the checking code. Most of the engine is private, so for several
parts below the public file is a description or a saved result, not the code. "Private" means reviewers can ask for read access.
Some private experiments have no public description and are not listed.

| Part | Where it stands | Public files that show it | What stays private |
|---|---|---|---|
| **Forecasts before the game** | No model scored better than the closing price. MLB and soccer trail it; the NBA sample is too small to tell | [paper](papers/PREGAME_VS_CLOSE_2026.md), [scores and intervals](evidence/pregame/DM_RECOMPUTE_2026-09-24.md), [soccer forecasts, match by match](evidence/pregame_vs_close/README.md), [model cards](evidence/model_cards/INDEX.json), [a different set of forecasts and results, game by game, for four sports, without prices](evidence/S202_two_way_neff_2026-09-04/) | model code, training data, the NBA and MLB closing prices, game by game |
| **Forecasts during the game** | The MLB model is behind the live market price | [paper](papers/INGAME_VS_MARKET_2026.md), [cleaned MLB comparison](evidence/harness/S541_gate_a0_rederive_2026-09-29.md), [design](LIVE_ENGINE_V2.md) | model code, price recordings |
| **NBA player projections** | Error measured; no comparison with a market price | [evidence page](evidence/player-props.md), [model card](evidence/model_cards/nba_player_props.md) | model code and data |
| **Tennis, WNBA, NPB and KBO forecasts** | Tennis is behind the closing price in the recorded comparison (7,374 matches). The other three rest on much less data | [comparison](MARKET_EFFICIENCY_PROOF.md), [coverage by sport](SPORTS_COVERAGE.md) | model code and data |
| **NFL and college football games** | On the paper desk only: 4 NFL and 17 college games, 2026-10-06 to 2026-10-22. Too few for a result | [counts by day, packet section 5](JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23) | private, apart from those counts and the desk's nightly receipts |
| **Game simulator** | Built for NBA possessions | [design](architecture/possession-simulator.md), [evidence page](evidence/possession-simulator.md) | simulator code |
| **Signal search and its gate** | 60 signal classes tested, none shipped | [list of 60](../scripts/platformkit/eval_gate/spa_catalog_report.txt), [what that count can and cannot say](evidence/MULTIPLICITY_MEMO_2026-09-22.md), [scoring and split code](../scripts/platformkit/eval_gate/), [idea ledgers by sport](../domains/README.md) | the search loop, and the ship gate itself |
| **Data and price capture** | Described as of July 2026 | [sources](DATA.md), [capture jobs](INGEST_PIPELINES.md), [licence of each source](evidence/LICENCE_LEDGER.md), [known defects in each corpus](evidence/CORPUS_DATA_CARDS_2026-09-22.md) | raw data and capture code |
| **Player and team knowledge** | Descriptive; no measured forecast gain is claimed | [guide](INTELLIGENCE.md), [card atlas](ATLAS.md), [code that checks the facts](../scripts/platformkit/intel_validation/) | the 151 files of the layer |
| **Question answering** | Refuses a question it has no source for | [rules](AI_CONSUMER_CONTRACT.md), [evidence page](evidence/answer-engine.md), [public version](https://neeljshah.github.io/court-vision/analytics/ask/) | the full server |
| **Shared core and sport adapters** | The core is partly filled; most shared code is still outside it | [core](../kernel/), [reference](kernel/README.md), [design](PLATFORM.md) | the four adapters |
| **Football tracking** | Runs on full broadcasts. The map had 45 of 586 sampled outfield player sightings (8%); a player's position error is not measured | [page](https://neeljshah.github.io/court-vision/soccer-tracking/), [numbers in depth](https://neeljshah.github.io/court-vision/soccer-tracking/details/), [the players](https://neeljshah.github.io/court-vision/soccer-tracking/players/), [match by match](https://neeljshah.github.io/court-vision/soccer-tracking/matches/), [write-up](FOOTBALL_TRACKING.md), [questions](FOOTBALL_TRACKING_QA.md), [sample coordinates](../webapp/public/soccer-tracking/sample_output.csv) | tracking code, networks, footage |
| **Basketball tracking** | A new version is in development, with no full-game result. The earlier one is paused | [every check](https://neeljshah.github.io/court-vision/tracking/basketball/), [write-up](BASKETBALL_TRACKING.md), [checks one by one](BASKETBALL_TRACKING_CHECKS.md), [questions](BASKETBALL_TRACKING_QA.md), [earlier audit](TRACKING.md) | tracking code, networks, footage |
| **Tennis and baseball tracking** | The current method has not been tried on either. In the audit of earlier tries, no game was accepted for positions | [plan by sport](https://neeljshah.github.io/court-vision/tracking/), [earlier audit](TRACKING.md) | earlier code and footage |
| **American football tracking** | Earlier tries only; the field could not be placed in the frames tried | [earlier audit](TRACKING.md), [yard-number report](evidence/tracking/FOOTBALL_WAVE6H_OCR_REPORT.md) | earlier code and footage |
| **The site** | Static pages, built from files in this repository | [source](../webapp/), [page-by-page map](ANALYTICS_SITE.md), [build workflow](../.github/workflows/deploy-demo.yml), [site checks](../.github/workflows/webapp-qa.yml) | the live dashboard it grew from |
| **Evidence records** | One row can be recomputed here; the others need private data | [claim index](../EVIDENCE.md), [evidence packet](JOB_EVIDENCE_PACKET.md), [evidence pages](evidence/README.md), [withdrawn figures](evidence/retraction-story.md), [recompute command](../scripts/platformkit/eval_gate/verify_public.py), [saved-result checks](../REPRODUCE.md) | inputs of the other rows |
| **Paper desk** | Paper only. No verdict in the published window, 2026-10-06 to 2026-10-22 | [record](JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23), [day by day](PAPER_DESK_RECORD.md), [nightly receipts](evidence/forward/nights/), [nights it missed](evidence/DESK_UPTIME_2026-10-20.md), [order and fee code](../scripts/platformkit/execution/), [conditions before any real order](GO_LIVE_GATES.md) | desk runner, price recordings |
| **Build pipeline** | AI agents write most of the code; I direct them and decide what ships | [how it works](BUILT_WITH_CLAUDE.md), [evidence page](evidence/agent-fleet-direction.md), [claims check](../scripts/platformkit/eval_gate/claim_consistency.py), [guard on what goes public](../scripts/hooks/prepush_guard.py) | agent prompts and work logs |
| **Running it unattended** | Described; whether it runs now is not checked here | [background jobs](DAEMONS.md), [evidence page](evidence/operations-reliability.md), [API](API.md) | service code |

## The three papers

| Paper | Question | Sample | Read this first | What a reader can check |
|---|---|---|---|---|
| [Pregame pricing against the close](papers/PREGAME_VS_CLOSE_2026.md) | Can a model built from public results match the closing price? | MLB 13,992 games, soccer 7,558, NBA 372 | The soccer forecasts are provisional: they could use results from earlier the same day | The soccer row, in [one command](../README.md#verify-it-yourself). MLB and NBA need private data |
| [In-game models against the live price](papers/INGAME_VS_MARKET_2026.md) | During play, is my model or the market's mid price closer to the result? | MLB 177 games after cleaning | The first corpora failed a data check. After cleaning, MLB is still behind; soccer has 11 games and no verdict | The saved results only; the price recordings are private |
| [How stale is the in-play view](papers/INPLAY_LATENCY_2026.md) | How far behind the game does my recording run? | 20 nights, 2026-09-24 to 2026-10-16 | Only MLB has enough nights to pool: a median delay of 17.0 to 24.0 seconds a night | The tables, from public files (section 7 of the paper). Its check now prints `STALE`, because later nights were added after the paper |

## Where to start in the large folders

| Folder | What it holds | Open first |
|---|---|---|
| [evidence/forward/](evidence/forward/) | The paper desk's own files, one per day and step. A schedule names the games, a qualification file judges the records, a scoreboard compares the forecasts, a night receipt says what ran | [The desk day by day](PAPER_DESK_RECORD.md), then one night: [22 October](evidence/forward/nights/2026-10-22.json) |
| [evidence/harness/](evidence/harness/) | Dated work records of forecasting checks, in internal shorthand. An `S` number is a task number | [The cleaned MLB comparison](evidence/harness/S541_gate_a0_rederive_2026-09-29.md) |
| [evidence/tracking/](evidence/tracking/) | Records of the earlier tracking work, mostly September 2026. The football and basketball work of December is not here | [Where each sport stands](TRACKING.md) |
| [webapp/public/data/](../webapp/public/data/) | The files the site's pages read | [The table of pages and their files](ANALYTICS_SITE.md#1-site-map) |
| [webapp/public/demo-data/](../webapp/public/demo-data/) | A frozen export behind the games and paper trading pages | the same table |

These files are dated records. Many name private inputs, and some links in them point to private files.

## The whole system as one funnel

Every stage feeds the next; one calibrated win-probability anchors every market, and a single
seam propagates a model change coherently to moneyline, spread, total, props, and the in-game
reprice. Follow the links to go as deep as you want at any stage.

```
  DATA  ->  SIGNALS  ->  MODELS  ->  ENGINES  ->  PREDICTIONS  ->  EXECUTION  ->  SELF-IMPROVE
```

| Stage | What happens | Go deep |
|-------|--------------|---------|
| **1. DATA** | Keyless, leak-free, as-of-stamped ingest across four sports (ESPN, MLB StatsAPI, Sackmann, football-data) + prediction markets (Kalshi, Polymarket) + DFS prop feeds (Underdog, PrizePicks, FanDuel, DraftKings) | [DATA](DATA.md) - [data_schema](data_schema.md) - operations/data-pipeline *(private repository)* |
| **2. SIGNALS** | Leak-safe per-entity features + priors: team ratings (Elo / EW-Poisson / serve-hold), per-player per-exposure rates, ~190-feature NBA prop stack, 48 private atlas-section builders (30 player, 18 team), playstyle archetypes | [signal-inventory](signal-inventory.md) - [models/feature-inventory](models/feature-inventory.md) - [INTELLIGENCE](INTELLIGENCE.md) - [PLAYER_INTELLIGENCE](PLAYER_INTELLIGENCE.md) |
| **3. MODELS** | One calibrated win-probability per sport (the anchor) + per-player count distributions (Poisson / Negative-Binomial, dispersion-calibrated) | [ML_MODELS](ML_MODELS.md) - [models/model-registry](models/model-registry.md) - [models/calibration](models/calibration.md) |
| **4. ENGINES** | JointDistribution (coherent score matrix) + possession Monte-Carlo sim (emergent teammate correlation) + the live repricer (conditions on realized state) | [architecture/possession-simulator](architecture/possession-simulator.md) ([joint probabilities](architecture/possession-simulator-joint.md)) - [LIVE_ENGINE_V2](LIVE_ENGINE_V2.md) |
| **5. PREDICTIONS** | One seam -> the full market surface (ML / totals / spreads / 1X2 / BTTS / correct-score / prop ladders / SGP), pregame and in-game | [PREDICTOR_PLATFORM](PREDICTOR_PLATFORM.md) - [PREDICTOR_QUICKSTART](PREDICTOR_QUICKSTART.md) |
| **6. EXECUTION** | Line-shopping across books -> Shin-devig -> EV -> tier floors (A/B/C) -> CLV-flat-unit + capped quarter-Kelly, units only, never $; below floor = no bet; paper-only | [EXECUTION_GUIDE](EXECUTION_GUIDE.md) - [BETTING](BETTING.md) - [architecture/execution-engine](architecture/execution-engine.md) - [risk-framework](risk-framework.md) - [decisions](decisions.md) |
| **7. SELF-IMPROVE** | Autonomous discovery -> 5-gate ratchet -> reject-ledger -> recalibration, replication-gated, versioned artifacts + auto-rollback | [BUILT_WITH_CLAUDE](BUILT_WITH_CLAUDE.md) |

## Full document tree

### Front door / orientation
- **[CourtVision site](https://neeljshah.github.io/court-vision/)** -- **the live product**: the calibration scoreboard, paper desk record, research, evidence and Ask Scout in one site; 77 measurement modules and 1,549 atlas cards (1,462 of them for entities), with artifact paths on the measurement pages ([site guide](ANALYTICS_SITE.md))
- Site pages added 2026-12-30: [questions a reviewer asks](https://neeljshah.github.io/court-vision/faq/), [check a result yourself](https://neeljshah.github.io/court-vision/verify/) and [what changed, release by release](https://neeljshah.github.io/court-vision/changelog/)
- [INDEX](INDEX.md) -- this documentation map
- [docs/README](README.md) -- the shorter landing page GitHub shows for the docs directory
- [README](../README.md) -- the funnel narrative end-to-end with honest numbers
- [START_HERE](START_HERE.md) -- three reading paths: five minutes, thirty minutes, a code review
- [FAQ](FAQ.md) -- fifteen reviewer questions, each with its source
- [USE_WITH_CLAUDE](USE_WITH_CLAUDE.md) -- local fail-closed Claude client setup
- [ARCHITECTURE](../ARCHITECTURE.md) -- end-to-end technical map (root); [part 2: the paused basketball video pipeline and the module list](ARCHITECTURE_PART2.md)
- [VISION](../VISION.md) -- the long-form thesis: what it is, what it is not
- [CLAUDE](../CLAUDE.md) / [AGENTS](../AGENTS.md) -- agent-onboarding (how an AI picks up the repo cold)
- [PROJECT_INDEX](PROJECT_INDEX.md) -- the older role-based doc hub (this INDEX supersedes it)
- [repository_structure](repository_structure.md) -- what the public repository holds today, then the March 2026 plan; [the redundancies listed then](repository_structure_redundancies.md)
- [ROADMAP](ROADMAP.md) -- the development roadmap, with the phase log of the earlier work
- [SYSTEM_OVERVIEW](SYSTEM_OVERVIEW.md) -- one-screen summary of the private tree, superseded by ARCHITECTURE
- [GLOSSARY](GLOSSARY.md) -- every term defined once
- [CHANGELOG](../CHANGELOG.md) -- version history

### Honesty truth-sources (read these before trusting any number)
- [AI_CONSUMER_CONTRACT](AI_CONSUMER_CONTRACT.md) -- binding answer-envelope and refusal contract for LLM clients
- [ANALYTICS_CONTRACT](ANALYTICS_CONTRACT.md) -- binding verification contract for the analytics layer
- [JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md) -- **the single truth-source**: every number's proof + the do-not-claim list
- [HONESTY_SYSTEM](HONESTY_SYSTEM.md) -- the discipline stack itself: lint -> gates -> independent validators -> preregistration -> retraction list -> ops detectors -> git guards, with a worked REJECT; [one rejected model, and what the checks cost](HONESTY_SYSTEM_EXAMPLE.md)
- [KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) -- open gaps, unproven claims, honest nulls
- [PROOFS](PROOFS.md) -- the proof index: each claim -> its leak-free proof module (most need private inputs)
- [MARKET_EFFICIENCY_PROOF](MARKET_EFFICIENCY_PROOF.md) -- held-out pregame forecasts against the close: the NBA moneyline gap is not resolved (372 games, underpowered), MLB moneyline and soccer over/under 2.5 trail
- [INGAME_PROOF](INGAME_PROOF.md) -- in-game conditioning lowers Brier against a static pregame prior; the cleaned MLB model still trails the live price
- [CALIBRATION_DIAGRAM](CALIBRATION_DIAGRAM.md) -- reliability table + Murphy Brier decomposition (self-checked), worked on a withdrawn MLB in-game corpus
- [EVAL_PLATFORM_MAPPING](EVAL_PLATFORM_MAPPING.md) -- the existing gates mapped to the eval primitives Braintrust/Galileo/Arize productize
- [CEILING](CEILING.md) -- the realistic bounds on edge claims
- [GO_LIVE_GATES](GO_LIVE_GATES.md) -- six pre-registered conditions before any real order; none is claimed as met
- [CLV_AND_MARKOUT](CLV_AND_MARKOUT.md) -- the methods page for closing-line comparison, CLV and maker markout
- [KALSHI_NOTE](KALSHI_NOTE.md) -- Kalshi fees, maker versus taker, and why the desk is paper only
- [CALIBRATION_RECORD](CALIBRATION_RECORD.md) -- per-sport calibration audit
- [RECEIPTS](../RECEIPTS.md) -- one retrospective batch of benchmark rows read from recorded artifacts and rounded for display; verdicts include losses

### Evidence pages (claim -> receipt -> reproduce, one per claim family)
- [evidence/README](evidence/README.md) -- **the evidence hub**: all pages grouped (honesty / calibration-market / engineering / frontier), each with its strongest receipt, plus the one-command `check_all.py` proof
- [evidence/model_cards](evidence/model_cards/INDEX.json) -- one model card per forecaster a public number comes from (intended use, data, validation, measured result, limits, artifact sha256); `python -m scripts.platformkit.eval_gate.model_card_check` checks them, and on the public tree of 2026-12-29 it fails (exit 1): the sha256 pinned on the forward desk card for `walkforward.py` no longer matches the file. The card describes [the version of 2026-09-07](https://github.com/neeljshah/court-vision/blob/7f44e33f49e7ee4f6ab6c8e91950ec60416236e9/scripts/platformkit/eval_gate/walkforward.py). It also skips artifacts that are private
- [evidence/SESSION_2026-09-01_INDEX](evidence/SESSION_2026-09-01_INDEX.md) -- public-safe session index: tracking audit, harness hardening, and paper-execution receipts
- [evidence/retraction-story](evidence/retraction-story.md) -- the flagship: the instruments that refuted my own headline numbers
- [evidence/ingame-conditioning](evidence/ingame-conditioning.md) -- a static-to-conditional calibration finding, market-comparison losses stated plainly
- [evidence/agent-fleet-direction](evidence/agent-fleet-direction.md) -- directing an agent fleet under fail-closed gates (the large majority agent-authored, disclosed)
- [evidence/devig-stack](evidence/devig-stack.md) -- four devig methods from scratch; the Shin-devigged close as the honest yardstick
- [evidence/leak-instruments](evidence/leak-instruments.md) -- the leakage-catching instruments (walk-forward guard, truncation invariance, multi-corpus gate, ship gate)
- [evidence/cross-corpus-replication](evidence/cross-corpus-replication.md) -- the two-corpora discipline: one corpus is an anecdote, two is a finding; replicated claims shown both directions, single-fold artifacts kept and labelled FAILED_REPLICATION
- [evidence/cv-pipeline](evidence/cv-pipeline.md) -- broadcast video to court coordinates on a consumer GPU, with the not-demonstrated list stated
- [evidence/calibration-decomposition](evidence/calibration-decomposition.md) -- our Brier gap vs the market decomposed (reliability vs resolution) + the ranked worst-bucket list
- [evidence/mcp-live-demo](evidence/mcp-live-demo.md) -- three real MCP envelopes captured live: receipt-backed answers, the caveat ladder, and the system disclosing when the market is sharper
- [evidence/market-disagreement](evidence/market-disagreement.md) -- when we disagree with the market, who wins -- bucketed by disagreement size, over time
- [ANALYTICS_CATALOG](ANALYTICS_CATALOG.md) -- every analytic the system computes: artifact path, chart, honest caveat, in one catalog
- [ATLAS](ATLAS.md) -- the card-atlas gallery: 1,549 floor-gated `DESCRIPTIVE_ONLY` cards (1,462 entities, 61 pitch populations, 26 calibration) across 7 packs (NBA players/teams, MLB pitching/batters, calibration, tennis, soccer), served by the MCP `atlas_card` resolver
- [evidence/industry-metrics](evidence/industry-metrics.md) -- the industry player-metric landscape mapped: three honest approximations built, RAPM-family declared out of reach
- [evidence/player-props](evidence/player-props.md) -- the 7-stat projection stack measured two ways, each number bound to its label
- [evidence/answer-engine](evidence/answer-engine.md) -- the fail-closed answer engine: one resolver per question, refusals measured (125/125 edge-language refused)
- [evidence/data-layer](evidence/data-layer.md) -- keyless, leak-safe, self-auditing data platform (statcast 693k, claims corpus 103k, matchup matrix 291k)
- [evidence/possession-simulator](evidence/possession-simulator.md) -- possession Monte Carlo whose teammate correlation emerges from mechanics, graded by state cell
- [evidence/operations-reliability](evidence/operations-reliability.md) -- unattended systems that fail visibly: sentinels, watchdog, and the health readout that honestly reports RED
- [evidence/knowledge-engine](evidence/knowledge-engine.md) -- sports folklore in, recorded verdicts out: 129 of 256 testable ledger rows confirmed (50.4%) in the 2026-07-22 snapshot, where repeat runs can count more than once; nulls published
- [evidence/execution-honesty](evidence/execution-honesty.md) -- the paper-execution stack with no path to a real order, whose audit publishes its own nulls
- [evidence/novel-analytics](evidence/novel-analytics.md) -- frontier measurements with adversarial prior-art checks attached: information-arrival, overreaction spectrum, mechanism survival, comeback atlas, kernel transfer -- honest prior-art verdicts included (three INCREMENTAL, one ALREADY_DONE_ON_CORE_METHOD, one N/A), and the market beating our in-game model stated in numbers
- [evidence/ai-engineering](evidence/ai-engineering.md) -- the five 2026 AI-eng hiring skills mapped to committed artifacts: evals, fail-closed answers, MCP, guardrails, cost-aware routing
- [evidence/entity-atlas](evidence/entity-atlas.md) -- 1,549 analytics cards (1,462 per-entity, 61 pitch-population, 26 calibration) with declared floors and manifest-verified counts, served fail-closed by the atlas_card resolver
- [evidence/true-intelligence](evidence/true-intelligence.md) -- the counterfactual/context/microstructure/claim-scoreboard/cross-sport wave: what-if, why, when, who-grades-the-graders, with not_buildable verdicts shown beside the wins (July 11, 2026 scoreboard of 259 families: 121 verified, 134 null or worse, 4 provisional)
- [evidence/analytical-depth](evidence/analytical-depth.md) -- the July 2026 recorded-analytics inventory as evidence: 23 modules, the claims-corpus generated-vs-validated split, the Statcast base, tick microstructure, fail-closed QA coverage

### Method and data memos (dated records)
- [evidence/CORPUS_DATA_CARDS_2026-09-22](evidence/CORPUS_DATA_CARDS_2026-09-22.md) -- one card per data set, and the known defects in each
- [evidence/POWER_PAGE_2026-09-22](evidence/POWER_PAGE_2026-09-22.md) -- the smallest gap each market comparison could have detected
- [evidence/MULTIPLICITY_MEMO_2026-09-22](evidence/MULTIPLICITY_MEMO_2026-09-22.md) -- what 0 of 60 signal classes means, and why the 60 cannot be tested as one family
- [evidence/REPRODUCE_AUDIT_2026-10-20](evidence/REPRODUCE_AUDIT_2026-10-20.md) -- every published command run on a fresh clone: what ran, what failed, what needs private inputs
- [evidence/LICENCE_LEDGER](evidence/LICENCE_LEDGER.md) -- the licence reading of each data source
- [evidence/RESULTS_LEDGER_SYSTEM](evidence/RESULTS_LEDGER_SYSTEM.md) -- the running log of landed results, written in internal shorthand

### Product / platform
- [PREDICTOR_PLATFORM](PREDICTOR_PLATFORM.md) -- full product: thesis, scorecards, architecture
- [PREDICTOR_QUICKSTART](PREDICTOR_QUICKSTART.md) / PREDICTIONS_QUICKSTART *(private repository)* -- how a prediction is run (private tree)
- [PLATFORM](PLATFORM.md) -- kernel + adapter multi-sport architecture; [modules, build program and data census](PLATFORM_MODULES.md)
- [PLATFORM_TOOLING](PLATFORM_TOOLING.md) -- the platformkit CLI + proof-module surface
- [PLATFORM_HARNESS](PLATFORM_HARNESS.md) -- the platformkit build/test/gate harness underneath the CLI
- [PRODUCT_ONE_PAGER](PRODUCT_ONE_PAGER.md) -- one-page pitch
- [DEMO](DEMO.md) -- deterministic walkthrough (environment, CLIs, API, CV); [part 2: the older NBA application and video pipeline](DEMO_NBA_LINEAGE.md)
- [PRODUCT_DEMO](PRODUCT_DEMO.md) -- the 15-minute path: system health, prediction, oracle receipt, composed board, honesty ledgers
- [PUBLIC_EVIDENCE](PUBLIC_EVIDENCE.md) -- short summary: headline numbers and their checks
- [HIRE_PACKAGE](HIRE_PACKAGE.md) / [SELL-READINESS](SELL-READINESS.md) -- portfolio framing

### Methodology / validation
- [quant-methodology](quant-methodology.md) -- walk-forward CV, leak guards, multi-corpus gate; [validation toolkit and gate rules](quant-methodology-gates.md)
- [backtest-methodology](backtest-methodology.md) -- leak-free backtest construction
- [research/validation-methodology](research/validation-methodology.md) -- CLV-over-ROI doctrine, null discipline
- [risk-framework](risk-framework.md) -- decision-layer guardrails (kill-switch, drawdown)

### Architecture deep-dives
- [architecture/system-overview](architecture/system-overview.md) -- core systems + interconnects
- [architecture/possession-simulator](architecture/possession-simulator.md) -- the Monte-Carlo engine
- [architecture/execution-engine](architecture/execution-engine.md) -- bet selection + sizing
- [architecture/cv-pipeline](architecture/cv-pipeline.md) -- broadcast-video CV internals
- [architecture/dashboard-spec](architecture/dashboard-spec.md) -- front-end spec
- [architecture](architecture.md) -- alternate architecture narrative

### Models & signals
- [ML_MODELS](ML_MODELS.md) -- measured metrics (Brier / MAE / ECE) per sport + model; [inventory, file by file](ML_MODELS_INVENTORY.md); [how the two main NBA models work](ML_MODELS_DEEP_DIVE.md)
- [models/model-registry](models/model-registry.md) -- artifact inventory
- [models/calibration](models/calibration.md) -- Platt / isotonic / temperature / Shin devig
- [models/feature-inventory](models/feature-inventory.md) -- ~190 enumerated columns, with walk-forward verdicts per candidate block (not per feature)
- [signal-inventory](signal-inventory.md) -- atlas sections (48 private builders) + trained-signal catalog
- [INTELLIGENCE](INTELLIGENCE.md) -- guide to the private 151-file intelligence layer; it catalogs an early subset; [file-by-file inventory and the claim query layer](INTELLIGENCE_INVENTORY.md)
- [PLAYER_INTELLIGENCE](PLAYER_INTELLIGENCE.md) -- per-player dossier showcase
- [MEMORY_GRAPH](MEMORY_GRAPH.md) -- the knowledge-graph structure; [code and folder layout](MEMORY_GRAPH_LAYOUT.md)

### Execution / betting
- [EXECUTION_GUIDE](EXECUTION_GUIDE.md) -- from a prediction to a paper bet; [the older video reprocessing guide](EXECUTION_GUIDE_REPROCESSING.md) is separate
- [BETTING](BETTING.md) -- line-shopping, arb, EV, CLV ledger, paper loop; [part 2: prices, a worked example and closing line value](BETTING_PRICES_AND_CLV.md)
- [decisions](decisions.md) -- decision-engine logic, tier floors, no-bet policy; [execution logic](decisions-execution.md)
- [label_strategy](label_strategy.md) -- prop labeling (reliable / thin / reject), CLV tiering
- [live calibration scoreboard](https://neeljshah.github.io/court-vision/) -- model against the devigged close, with intervals and receipts ([EVIDENCE.md](../EVIDENCE.md) section A)
- [scoreboard](scoreboard.md) -- the main results in four short tables, each with its source
- [PAPER_TRADING_STACK](PAPER_TRADING_STACK.md) -- the paper-trading ledger + fill-sim + analytics stack (never real money); [the paper desk, 6 to 22 October 2026: what ran and what it showed](PAPER_DESK_RECORD.md)

### Live / in-game
- [IN_GAME_SHOWCASE](IN_GAME_SHOWCASE.md) -- honest pregame and in-game model evidence and limitations
- [LIVE_ENGINE_V2](LIVE_ENGINE_V2.md) -- in-game repricer architecture; [troubleshooting, tests and files](LIVE_ENGINE_V2_REFERENCE.md)
- [LIVE_ENGINE_V2_WEB](LIVE_ENGINE_V2_WEB.md) -- web surface for live predictions
- [LIVE_OPERATOR_RUNBOOK](LIVE_OPERATOR_RUNBOOK.md) / [operator_runbook](operator_runbook.md) -- live ops; [incidents and tool list](operator_runbook_incidents.md)

### Data & outputs
- [DATA](DATA.md) -- sources, schemas, freshness
- [DATA_OUTPUTS](DATA_OUTPUTS.md) -- parquet snapshots, feature store, artifacts
- [data_schema](data_schema.md) -- parquet / feature-store schemas; [video files, database, other sports and live feeds](data_schema_platform.md)
- [DATA_DEPTH](DATA_DEPTH.md) -- the per-sport data census, the census->diff->factory loop, and the NBA lineup-reconstruction keystone
- [INGEST_PIPELINES](INGEST_PIPELINES.md) -- per-source ingest jobs, cadence, and keyless-capture recipes
- [SPORTS_COVERAGE](SPORTS_COVERAGE.md) -- per-sport matrix: data on disk, cadences, VERIFIED claims, vs-close verdict, biggest gap; [American football, WNBA, NPB and KBO](SPORTS_COVERAGE_OTHER.md)

### Serving / API / front-end
- [API](API.md) -- the FastAPI surface (endpoints, contracts)
- [ASK_SURFACES](ASK_SURFACES.md) -- the question-answering layer: ask() families, composers, trait profiles (VERIFIED claims only, honest UNANSWERABLE), and paper analytics, which reads a separate ledger
- [MCP_QUICKSTART](MCP_QUICKSTART.md) -- connect the fail-closed MCP server (private distribution) to Claude Code / Desktop; what works without the data lake and what returns NO_DATA
- [MCP_TOOLS](MCP_TOOLS.md) -- per-tool reference for the MCP tools (9 main, 5 read-only extras) + the envelope contract (ok / no_data / not_supported / refused); [similar players, matchups, win probability, injuries](MCP_TOOLS_MATCHUPS.md); [receipts, maintenance, health](MCP_TOOLS_SYSTEM.md)
- [MCP_SERVER](MCP_SERVER.md) -- MCP server overview, entry point, and client setup
- [FRONTEND_OVERVIEW](FRONTEND_OVERVIEW.md) -- the dashboard surfaces

### Operations / deployment
- [PRODUCTION_RUNBOOK](PRODUCTION_RUNBOOK.md) -- launch, bootstrap, monitor, troubleshoot
- [DEPLOY_RAILWAY](DEPLOY_RAILWAY.md) -- Railway deploy
- [daily_workflow_cron](daily_workflow_cron.md) -- scheduled jobs
- [DAEMONS](DAEMONS.md) -- the always-on background daemons (governors, reapers, capture loops) and what each one guards
- operations/ *(private repository)* -- data-pipeline, deployment, full-game-production, RunPod runbooks, backfill

### Tracking: current football work and the earlier basketball pipeline
- [Football tracking page](https://neeljshah.github.io/court-vision/soccer-tracking/) and [write-up](FOOTBALL_TRACKING.md) -- football broadcast tracking work sample: how it works, spot checks, limits (first published 2026-12-14; text updated 2026-12-29)
- [FOOTBALL_TRACKING_QA](FOOTBALL_TRACKING_QA.md) -- football tracking questions and answers: checks, failures, what carries to a new match (first published 2026-12-14; text updated 2026-12-29)
- Three more football pages: [the numbers in depth](https://neeljshah.github.io/court-vision/soccer-tracking/details/), [the players](https://neeljshah.github.io/court-vision/soccer-tracking/players/) (both line-ups of five matches, player by player) and [match by match](https://neeljshah.github.io/court-vision/soccer-tracking/matches/) (each broadcast, minute by minute); the last two added 2026-12-30
- [Basketball tracking page](https://neeljshah.github.io/court-vision/tracking/basketball/), [write-up](BASKETBALL_TRACKING.md), [checks one by one](BASKETBALL_TRACKING_CHECKS.md) and [questions](BASKETBALL_TRACKING_QA.md) -- the new basketball version, in development: each check, passed or failed
- [TRACKING](TRACKING.md) -- where each sport stands (first table, 2026-12-30), then the frozen September 2026 audit of the earlier generation: coordinate contract, status by sport, demo evidence
- [CV_TRACKING](CV_TRACKING.md) -- the earlier basketball broadcast-video CV pipeline internals (paused since 2026-09-17)
- [tracking_pipeline](tracking_pipeline.md) -- the tracking orchestrator

### How AI built this (the factory)
- [BUILT_WITH_CLAUDE](BUILT_WITH_CLAUDE.md) -- the Opus-orchestrator / Sonnet-executor pipeline in depth

### Guides and references
- [guide/README](guide/README.md) -- the system end to end, in eleven short chapters: [overview](guide/00_OVERVIEW.md), [architecture](guide/01_ARCHITECTURE.md), [what the AI does](guide/02_WHAT_THE_AI_DOES.md), [predictions](guide/03_PREDICTIONS.md), [paper trading](guide/04_PAPER_TRADING.md), [execution and lines](guide/05_EXECUTION_AND_LINES.md), [how it gets better](guide/06_HOW_IT_GETS_BETTER.md), [run and monitor](guide/07_RUN_AND_MONITOR.md), [live stack](guide/08_LIVE_STACK_INDEPENDENCE.md), [data and signals](guide/09_DATA_AND_SIGNALS.md), [honest limits](guide/10_HONEST_LIMITS.md). Five chapters continue on a second page: [01b](guide/01b_SERVING_AND_STACK.md), [02b](guide/02b_SIMULATION_AND_LIVE.md), [04b](guide/04b_PAGES_AND_FILES.md), [05b](guide/05b_SIZING_AND_GATES.md), [07b](guide/07b_SERVING_AND_FILES.md)
- [kernel/README](kernel/README.md) - [platformkit/README](platformkit/README.md) - [domains/README](domains/README.md) - [models/README](models/README.md) -- per-subsystem references
- Short READMEs added 2026-12-30: [the kernel in short](kernel/short-version.md), and beside the code [analytics_showcase](../scripts/platformkit/analytics_showcase/README.md), [benchmarks](../scripts/platformkit/benchmarks/README.md), [execution](../scripts/platformkit/execution/README.md), [intel_validation](../scripts/platformkit/intel_validation/README.md)
- [kernel/module-reference](kernel/module-reference.md) - [models/calibration-and-validation](models/calibration-and-validation.md) - [models/possession-simulators](models/possession-simulators.md) - [models/pregame-props](models/pregame-props.md) - [models/signal-factory-and-ratings](models/signal-factory-and-ratings.md) -- the longer pages behind them
- [analytics/README](analytics/README.md) / [analytics/ANSWER_RULES](analytics/ANSWER_RULES.md) -- the analytics answer rules, sport by sport: [NBA](analytics/nba.md), [MLB](analytics/mlb.md), [soccer](analytics/soccer.md), [tennis](analytics/tennis.md), [WNBA](analytics/wnba.md)
- [SECURITY](../SECURITY.md) -- how to report a vulnerability

### Research
- [papers/PREGAME_VS_CLOSE_2026](papers/PREGAME_VS_CLOSE_2026.md) -- pregame pricing from public data versus the devigged close
- [papers/INGAME_VS_MARKET_2026](papers/INGAME_VS_MARKET_2026.md) -- in-game state models against the live venue price
- [papers/INPLAY_LATENCY_2026](papers/INPLAY_LATENCY_2026.md) -- a latency readout from committed ledgers
- [evidence/DESK_UPTIME_2026-10-20](evidence/DESK_UPTIME_2026-10-20.md) -- how many scheduled nights the paper desk scored, from tracked receipts only
- [research/validation-methodology](research/validation-methodology.md) -- the CLV-over-ROI validation doctrine
- [experiments](experiments.md) -- historical model-experiment log; [shot and matchup models](experiments-shots-matchups.md)
- [improvements](improvements.md) -- historical CV/tracking improvement log

*(Other internal research -- competitive landscape, market microstructure, edge taxonomy, the organization-sprint and betting-product folders -- is kept LOCAL-ONLY and gitignored, so it is intentionally not linked from this public index.)*

## Contributing
- [CONTRIBUTING](../CONTRIBUTING.md) -- dev setup, branch/PR workflow, ML ship-gate, repo hygiene

---

*Honesty rail (applies to every linked doc): all prediction numbers are calibration / sharpness,
never a dollar edge; candidate signals are tiered HYPOTHESIS (untested) -> CALIBRATION-PROVEN (lower out-of-sample error than the line) -> CLV-PROVEN (positive forward closing-line value),
and no tier permits a real order: the system is paper only, and all six [go-live gates](GO_LIVE_GATES.md) must pass before a
separate human decision. Truth-source: [JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md).*
