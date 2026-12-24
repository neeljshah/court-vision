# CourtVision

**Calibrated multi-sport forecasting, audited in public -- with the rejects and retractions left in.**

**New, December 2026:** [football broadcast tracking](#tracking-from-tv-footage-new-december-2026) -- TV footage to player positions on the pitch, a work sample with its checks and limits.

**What it is.** A four-sport forecasting system (NBA, MLB, soccer, tennis) with a leak-guarded walk-forward
harness and a paper-only execution layer. Pregame probabilities match or trail the devigged close; the in-game
model is behind the live market; honest rejects and six retractions are published. Nothing here is a
betting-edge claim. The engine is private; this repository is the evidence surface.

**Start here**

- [Site home](https://neeljshah.github.io/court-vision/) -- the whole public record
- [About](https://neeljshah.github.io/court-vision/about/) -- scope and how built
- [Calibration](https://neeljshah.github.io/court-vision/analytics/calibration/) -- verdicts with n and intervals
- [Football tracking](https://neeljshah.github.io/court-vision/soccer-tracking/) -- broadcast video to player positions, a work sample
- [Retractions](https://neeljshah.github.io/court-vision/evidence/retractions/) -- six withdrawn figures, reasons
- [Paper record](https://neeljshah.github.io/court-vision/paper-trading/) -- simulated fills, PAPER ONLY

Claim-by-claim reproduce index: [EVIDENCE.md](EVIDENCE.md).

**Who it is for.** Quant research, pricing and sports-analytics teams, and ML or data hiring managers who want
to see a forecasting system measured against the market with its negative results kept in.

**Reading this as a trading desk or quant team?** Start with the one-page
[desk brief](docs/QUANT_BRIEF.md): pricing quality against the devigged close and the live market,
what exists and what it is evidence of, and what is not shown.

[![Deploy analytics site](https://github.com/neeljshah/court-vision/actions/workflows/deploy-demo.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/deploy-demo.yml)
[![Honesty gate + webapp QA](https://github.com/neeljshah/court-vision/actions/workflows/webapp-qa.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/webapp-qa.yml)
[![Proof harness](https://github.com/neeljshah/court-vision/actions/workflows/proof.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/proof.yml)

## Tracking from TV footage (new, December 2026)

![One frame of the football tracking output](docs/assets/football_tracking_map.svg)

A football broadcast goes in and player positions on the pitch come out, with teams, shirt numbers, names and the ball. Seven full Premier League broadcasts have gone through it. Every network was trained from random weights. Position accuracy in metres has not been scored yet, and positions cover part of each broadcast.

The camera and shirt checks use frames and tracks picked at random, judged by a separate vision model that was not shown what the system said. None of it was checked by hand.

| Spot check result | What was checked |
|---|---|
| 92% | of people found in wide shots (511 of 556), a once-only test on 45 held-out frames from 2 matches |
| 82 of 90 | camera spot checks right on the painted lines, three main matches; the other 8 were close and none were off |
| 165 of 167 | readable shirt numbers matched, three main matches |

[Football tracking page](https://neeljshah.github.io/court-vision/soccer-tracking/) | [Tracking plan by sport](https://neeljshah.github.io/court-vision/tracking/) | [Write-up](docs/FOOTBALL_TRACKING.md) | [Questions and answers](docs/FOOTBALL_TRACKING_QA.md)

The plan is the same chain for each sport: football has a working sample, the earlier basketball pipeline is paused and a new one is in development, with its first checks on the tracking plan page, and tennis and baseball are planned.

[![CourtVision home: pregame verdict rows against the devigged close, the PAPER ONLY forward status, and what is not claimed](docs/img/analytics_home.png)](https://neeljshah.github.io/court-vision/)

## Results at a glance

The central result is deliberately unglamorous: **against real closing lines the market is efficient.**

Every row links to its proof in **[EVIDENCE.md](EVIDENCE.md)** (claim -> number -> verdict ->
artifact -> reproduce command).

| Question | What the record says | Verdict |
|---|---|---|
| How does the pregame model compare with the devigged close? | NBA held-out Brier 0.1735 vs 0.1666 for the devigged close (n=372 scored, CI includes 0, underpowered); MLB moneyline and soccer O/U trail by 0.0039 and 0.0076 Brier with intervals excluding 0; totals and ATP trail by more (recomputed 2026-09-24) | TRAILS_CLOSE on MLB moneyline and soccer O/U; MATCHES_CLOSE (underpowered) on NBA; no row scores better than the close |
| Does in-game state help? | vs a static pregame prior: NBA Brier 0.209 to 0.159, MLB 0.241 to 0.126; the score alone accounts for about 73% of the NBA gain and about 99% of the MLB gain; a stricter re-run on 2026-09-04 kept the order but did not reproduce these values: NBA 0.219 to 0.163, MLB 0.249 to 0.128; in the re-run the score alone accounts for about 84% of the NBA gain ([S261](docs/evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)) | sharper than static |
| How does it compare with the live market? | NBA end-Q1: market sharper (n=1,592, as of 2026-07-22). Later checkpoints: underpowered. Kalshi paired ticks (2026-09-14): model behind on MLB (Brier 0.2377 vs 0.2067, 227 games) and soccer (0.2279 vs 0.1427, 51 games); both corpora later failed the project's own join check, after which the MLB verdict held on 178 games (that segmentation also drops some legitimate ticks, which does not change the verdict; [CHANGELOG](CHANGELOG.md) 0.19.0) and soccer was not re-established | BEHIND on the Kalshi ticks; MARKET_SHARPER_PROVISIONAL at NBA end-Q1. One small retrospective MLB run-total check (49-55 games) reads the other way and is not treated as evidence of outperformance |
| How many discovered signals shipped? | 0 of 60 candidate classes shipped: each was rejected at the gate (verdicts only; the per-signal statistics were not archived, so the family-wide test cannot be computed); the [reject ledger](https://neeljshah.github.io/court-vision/graveyard/) holds 804 recorded verdict rows across reruns, 628 of them reject rows, with 68 distinct signals currently rejected (last reject row 2026-07-18) | the gate rejects, by design |
| What got retracted? | six headline figures, each root-caused to a leak or a grading artifact by the project's own harnesses | [the retraction record](docs/evidence/retraction-story.md); all six are listed in [packet section 4](docs/JOB_EVIDENCE_PACKET.md) |
| Player-prop accuracy | PTS MAE 4.83, REB 1.92, AST 1.39 on a 20,354-row chronological holdout (re-measured 2026-07-20) | accuracy only |

Brier: mean squared error of a probability forecast, lower is better. Devigged close: the closing market price with
the bookmaker margin removed.

The strongest signal in this repository is not a metric. It is that the same person who built
the system also built the instruments that caught his own overclaims, and published the result.

## How far it goes

One person directing an agentic build pipeline. This public repository held 6,556 commits from 2026-03-09 to
commit 4f033b5a5 (`git rev-list --count 4f033b5a5`, counted 2026-10-21; 1,620 of them, 24.7%, carry a Claude or Codex Co-Authored-By trailer), most of them agent-authored under direction; the audited count in the
private repository was 5,504 at 2026-09-07 (packet section 4) and has grown since. Counts below are read
from committed artifacts or the audited [evidence packet](docs/JOB_EVIDENCE_PACKET.md); the layer-by-layer
map is **[docs/CAPABILITIES.md](docs/CAPABILITIES.md)**.

| Layer | Scale |
|---|---|
| Sports covered by per-sport adapters on one shared contract | NBA, MLB, soccer, tennis |
| Analytics site (public, static, CI-gated) | 29 research papers, 77 measurement modules, 16 findings plus the retraction record (as of 2026-12-14), 10 interactive inspectors, 1,549 entity cards, 1,653 searchable records |
| Intelligence layer between raw data and models | 151 files; a 291,625-pair player-vs-player matchup matrix; 1,249 player dossiers across 28 categories |
| Signal discovery under a gate built to refute | 60 candidate signal classes, 0 shipped; 628 reject rows across reruns, 68 distinct signals currently rejected (last reject row 2026-07-18); 291 hypothesis-ledger rows in the published files (synced 2026-09-17) with every NULL kept ([the ledgers are public](domains/)) |
| Fact-claims corpus | 103,048 generated claims, 101,864 re-verified from their declared source and formula |
| Simulation | possession-level Monte Carlo where the negative teammate correlation emerges from a shared scoring pie instead of a hand-tuned matrix |
| Engine (private repository, not runnable here) | FastAPI serving layer, about 99 routes across 12 routers ([API reference](docs/API.md), [capability map](docs/CAPABILITIES.md)), 9 long-running daemons under a watchdog, a 430-module codebase, about 7,400 tests (about 97-98% passing locally, with the failures documented); read access on request |
| Football broadcast tracking (work sample, December 2026) | Own detector, tracker, team sorting, camera solve from the pitch lines, shirt-number reader and ball network, run on seven full Premier League broadcasts; position accuracy in metres not yet scored; [page](https://neeljshah.github.io/court-vision/soccer-tracking/) |
| Basketball computer vision (paused) | An earlier pipeline that detected and tracked players, fitted the court lines and tried to identify players (YOLOv8n, SIFT homography, Kalman + Hungarian tracker, OSNet re-ID). Status: paused since 2026-09-17; the frozen audit accepted no game as coordinate-quality evidence, and tracked features carry no measured forecast lift. Code is in the private repository; the audit and design notes are [TRACKING.md](docs/TRACKING.md) and [CV_TRACKING.md](docs/CV_TRACKING.md) |
| Execution | paper only, behind [six pre-registered go-live gates](docs/GO_LIVE_GATES.md); the order lifecycle has no reachable live path; a forward paper desk started on 2026-10-06 and skips days when its host laptop is off (published record through 2026-10-22, as of 2026-10-23: 130 games served on in-game markets, night receipts under `docs/evidence/forward/`, every scored cell below its 30-game floor -- [forward record, packet section 5](docs/JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23)) |

## What is on the site

[![Calibration page](docs/img/analytics_calibration.png)](https://neeljshah.github.io/court-vision/analytics/calibration/)

- **[Calibration](https://neeljshah.github.io/court-vision/analytics/calibration/)** -- every reliability bin with a game-cluster bootstrap interval.
- **[Papers](https://neeljshah.github.io/court-vision/analytics/papers/)** -- research write-ups whose evidence paths are machine-checked against the published artifacts before deploy.
- **Inspectors** -- state reliability, residual anatomy, blowout timing, pitch sequencing, score decomposition, cross-sport comparability.
- **Experimental measurements, the measurement lab, Compare, the entity library (1,549 cards), and Ask Scout** -- every answer cites its artifact and `as_of` date, or returns `NO_DATA`.
- **[The retraction finding](https://neeljshah.github.io/court-vision/evidence/retractions/)** -- what was claimed, what was wrong, how it was caught.
- **Tracking pages** -- [football tracking](https://neeljshah.github.io/court-vision/soccer-tracking/) and the [tracking plan by sport](https://neeljshah.github.io/court-vision/tracking/); [the write-up](docs/FOOTBALL_TRACKING.md).

The site is a static export built from [`webapp/`](webapp/) on every push; published JSON is
scrubbed and receipt-checked in CI before it ships. Page-by-page map, data lineage and the CI gates:
**[docs/ANALYTICS_SITE.md](docs/ANALYTICS_SITE.md)**.

## Papers, model cards and the desk record

- **[Pregame vs the close](docs/papers/PREGAME_VS_CLOSE_2026.md)** -- the pregame Brier comparison against the devigged close, with the 2026-09-24 recompute.
- **[In-game vs the market](docs/papers/INGAME_VS_MARKET_2026.md)** -- Gate A-0, the cleaned MLB corpus, six Model 2.0 probe families (three rejected, three with too few games to judge) and the staleness backstop: MLB trails the venue mid, and on no resolved cell was a model closer to the outcome than a fresh mid.
- **[In-play capture latency](docs/papers/INPLAY_LATENCY_2026.md)** -- capture-leg latency recomputed from 20 committed nightly ledgers (no venue latency, no pricing claim).
- **[Model cards](docs/evidence/model_cards/INDEX.json)** -- one card per forecaster the pages cite: intended and not-intended use, inputs, validation, measured performance with as-of dates, failure modes and the retraction record; `scripts/platformkit/eval_gate/model_card_check.py` fails on a missing card, field or hash.
- **[Desk uptime](docs/evidence/DESK_UPTIME_2026-10-20.md)** -- how many scheduled nights the paper desk actually scored, from tracked receipts only.

## Verify it yourself (no private data, about 5 minutes)

```bash
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
pip install "numpy>=1.24" "pandas>=2.0" "matplotlib>=3.8"
python scripts/platformkit/analytics_showcase/check_all.py
```

Each showcase module re-verifies its own committed artifact; **0 FAIL is the bar**. Details and
scope limits: [REPRODUCE.md](REPRODUCE.md). Generated receipts, one row per measurement:
[RECEIPTS.md](RECEIPTS.md).

Audit trail of retractions and fixes (needs the full history, a much larger download that the shallow
clone above leaves out): `git fetch --unshallow`, then `git log -i --grep="retract\|revert" --oneline`.

Five more cross-page checks (figure consistency, devig, fee schedule) are in the
[desk brief, section 6](docs/QUANT_BRIEF.md) (three of them also need `pip install pytest`); the methods are defined on [CLV_AND_MARKOUT.md](docs/CLV_AND_MARKOUT.md) and [KALSHI_NOTE.md](docs/KALSHI_NOTE.md).

## How it is built

```mermaid
flowchart LR
  D["DATA<br/>keyless leak-free ingest<br/>4 sports, as-of stamped"] --> S["SIGNALS<br/>ratings, per-player rates<br/>151-file intelligence layer"]
  S --> M["MODELS<br/>one calibrated win prob per sport<br/>count distributions for props"]
  M --> E["ENGINES<br/>possession Monte Carlo<br/>in-game repricer"]
  E --> P["PREDICTIONS<br/>moneyline, spread, total, props<br/>pregame and in-game, coherent"]
  P --> X["EXECUTION - paper only<br/>no reachable live order path"]
  P --> V["EVIDENCE SURFACE<br/>analytics site, receipts<br/>EVIDENCE.md"]
  L["AGENTIC LOOP<br/>propose -> walk-forward gate<br/>-> permutation control -> ship or reject"] -. re-validates every stage .-> S
  L -.-> M
  V -. retractions and rejects recorded .-> L
  classDef pub fill:#0b3d2e,stroke:#2ea043,color:#ffffff;
  classDef priv fill:#1f2937,stroke:#6b7280,color:#ffffff;
  class V pub;
  class D,S,M,E,P,X,L priv;
```

Green is published here; grey runs in the private engine, though some of its source (the validation gate and some execution modules) is readable in this repository. The full capability map, layer by
layer with scale numbers, status and a public place to verify each one, is
**[docs/CAPABILITIES.md](docs/CAPABILITIES.md)**.

One calibrated win probability per sport anchors the moneyline, spread, total and the in-game
reprice, so the markets are coherent reads off one engine rather than independent models that can
disagree. The design is a sport-blind kernel with one adapter per sport. Today [`kernel/`](kernel/) holds the
configuration schemas, the conformance and golden-set kit and the proof metrics; its other packages are
empty placeholders for code that has not been moved there yet. Candidate signals are proposed automatically and must survive walk-forward folds, a
null-shuffle permutation control, ablation against the full model, and a multiple-comparisons
correction before they ship. Most do not.

The code that enforces this is readable here: the walk-forward harness, leak guard, calibration
and deflated-metric modules in [`scripts/platformkit/eval_gate/`](scripts/platformkit/eval_gate/),
and the conformance and golden-set kit in [`kernel/testing/`](kernel/testing/).

Longer reads: [ARCHITECTURE.md](ARCHITECTURE.md) -
[the full system tour](docs/SYSTEM_TOUR.md) -
[how the honesty gates work](docs/HONESTY_SYSTEM.md) -
[how the agentic build pipeline works](docs/BUILT_WITH_CLAUDE.md) -
[the MCP answer-engine interface](docs/MCP_QUICKSTART.md) (documentation only; the server is private)

## Repository map

| Path | What is there |
|---|---|
| [EVIDENCE.md](EVIDENCE.md) | the claim-by-claim evidence index |
| [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md) | the adversarially audited account, including the retired-figures list |
| [docs/evidence/](docs/evidence/) | per-claim pages, calibration artifacts, in-game and props gate results, written memos |
| [webapp/](webapp/) | the analytics site (Next.js static export) and its published data |
| [scripts/platformkit/analytics_showcase/](scripts/platformkit/analytics_showcase/) | the generators and committed artifacts behind the site |
| [scripts/platformkit/eval_gate/](scripts/platformkit/eval_gate/) | walk-forward, leak guard, calibration, multiplicity correction |
| [kernel/](kernel/) | sport-blind configuration schemas, conformance and golden-set kit, proof metrics; the other packages are empty placeholders |
| [docs/INDEX.md](docs/INDEX.md) | the full documentation map |

This repository is the public evidence surface. The production engine, sport adapters, API,
operational tooling, bulk raw corpora, model artifacts and the working ledgers are kept in a private
repository (the hypothesis ledgers under `domains/` are published);
reviewers can request read access. What is public is chosen by one reviewed allowlist
([scripts/hooks/public_allowlist.txt](scripts/hooks/public_allowlist.txt)) that the push guard enforces.

## What this is not

- Not a betting-edge or ROI product. No dollar figure on this repository is a result.
- Not third-party reproduced. `check_all.py` is self-serve *artifacts evaluated -- functional*;
  the private corpora behind recorded rows are not in a fresh clone.
- Not copyleft-clean: the computer-vision lineage depends on Ultralytics YOLO (AGPL-3.0). The
  repository's own code is proprietary and published for evaluation ([LICENSE](LICENSE)).

## Related public repos

Single-concept repos distilled from this platform, each runnable on its own: [shin-devig](https://github.com/neeljshah/shin-devig) (four de-vig methods incl. Shin 1992; the Shin-devigged NBA close used in [EVIDENCE.md section A](EVIDENCE.md) is the 0.1666 figure), [calibration-gate](https://github.com/neeljshah/calibration-gate) (Brier decomposition, ECE, recalibration, two-corpus acceptance), [walkforward-guard](https://github.com/neeljshah/walkforward-guard) (leak-proof time-series CV; the demo plants two leaks and catches both), [prereg-cards](https://github.com/neeljshah/prereg-cards) (pre-registration workflow), [sdv-calibration-audit](https://github.com/neeljshah/sdv-calibration-audit) (a calibration audit of a published sports-model probability column).

## Contact

Built by Neel Shah, who has three years of data-science coursework at the University of Iowa, directing an
agentic build pipeline. Open to quant research, ML
engineering and founding-engineer roles, and to conversations about the system itself.

- Start with the [desk brief](docs/QUANT_BRIEF.md) or the [evidence index](EVIDENCE.md)
- Resume: [docs/assets/NeelShahResume.pdf](docs/assets/NeelShahResume.pdf)
- Portfolio: [neelshahportfolio.netlify.app](https://neelshahportfolio.netlify.app)
- Email: [neeljshah22@gmail.com](mailto:neeljshah22@gmail.com)

---

*All forecasting numbers are calibration and sharpness measures (Brier, CRPS, MAE, ECE). Retracted figures
appear only in explicit retraction context in [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md)
and [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md), never here.*
