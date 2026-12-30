# The system tour, part 2

> **Status (2026-12-30): superseded.** The second half of [SYSTEM_TOUR.md](SYSTEM_TOUR.md), split off for length. Read
> [README.md](../README.md) and the [document map](INDEX.md) instead.
>
> **Repository layout note.** Most code named here is private; what runs on a public clone is in [REPRODUCE.md](../REPRODUCE.md).

> **Read these corrections first.** The text below keeps its July to September 2026 wording.
>
> - Soccer over/under 2.5 is provisional: the published run let a forecast use same-day results. A corrected run is pending
>   ([known limitations](KNOWN_LIMITATIONS.md)).
> - "Freshness" (late news) is a possible reason for the gaps on totals and tennis. No test isolated it.
> - The win-probability figures 0.709 and 0.193 are optimistic: the blend weights were fitted on the scored games.
> - The current live comparison is 177 cleaned MLB games: model 0.1691, live price 0.1522, behind by 0.0170 (95% interval
>   0.0083 to 0.0254, [paired test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).
> - "SHAP ~ 0" for the earlier video tracking is not a reading: the private file it cites held no tracking data. No forecast
>   gain was shown, and the pipeline has been paused since 2026-09-17.
> - No market was shown to be beatable, whatever the words "edge" and "beatable" below suggest. None of the 60 candidate
>   signal classes shipped ([list](../scripts/platformkit/eval_gate/spa_catalog_report.txt)).

---

## The deep-intelligence layer

Beyond the models sits a living **edge-intelligence corpus** (151 markdown + structured files)
that makes the breadth and depth navigable and actionable -- the brain's own map of where to
push and where to stop:

- **Per sport:** an edge-map (every market tagged beatable vs efficient, with evidence), a
  data-source ledger (have / missing / how-to-acquire), the full market + prop surface, an
  inefficiency catalog (detection recipe + proof method per pocket), and a model-lever ledger
  (every lever with a SHIP / REJECT / PENDING verdict).
- **Cross-cutting:** edge theory + the cut-list of markets to stop spending on, proof standards
  (the leak-free / OOS / CLV bar and the overfit traps that fake edges), per-source scrape specs,
  a reusable method library (Poisson-vs-NegBinom, empirical-Bayes shrinkage, Shin devig, Kelly +
  correlation sizing, CLV computation, walk-forward leak guards), and one living edge-ledger of
  every candidate's evidence tier.

The scale under it is real and countable: a **291,625-pair player-vs-player matchup matrix** built
from 2,214 raw per-game tracking files across three seasons
(`data/cache/coverage_faced_allseasons.parquet`), feeding the 44 player/team atlases. Honest scope:
the descriptive/atlas intelligence is a scouting + correlation asset and a predict-time input the
funnel is still wiring in -- measured point-accuracy lift on the served model is ~0 today and is
reported as such. See [docs/INTELLIGENCE.md](INTELLIGENCE.md).

---

## The loop runs itself -- autonomy layer + the answer-engine oracle

Beyond the discovery loop (mine residuals -> validate behind the ship gate -> ship or
reject) sit the two autonomy stages that used to need a human: **self-shadowing**
forward-settles the loop's own not-yet-confirmed verdicts against real outcomes as they
land, and **self-proposal** generates and gates new hypotheses on a schedule with zero
LLM calls and zero human trigger. A **sentinel layer** watches the watchers -- disk
pressure, exception bursts, stalled heartbeats, tamper-evidence hashes on the
invariant-enforcing code itself -- and a **one-command system-liveness harness**
composes every gate/sentinel/ledger into a single readout that refuses to paper over a
down section: a run in July 2026 correctly reported `OVERALL: RED` with the specific
failing subsystem named (a stale scraper heartbeat, 8 census-drift entries), not a
decorative green.

On top of the funnel sits an **answer-engine oracle**: a "what affects what" **effect
graph** (555 nodes / 296 edges across NBA, MLB, soccer, and tennis; counted before a ledger
repair that found 94 of the 296 edges were duplicates, and not recounted here) built entirely from
rows the knowledge engine already adjudicated -- zero new statistics computed, only
labeled and linked -- plus a **resolver registry** that maps every supported question
type to exactly one deterministic source and REFUSES anything unregistered rather than
improvising a plausible-sounding answer. The knowledge engine is drained across all 4 sports:
**287 mechanism rows closed out -- 130 confirmed, 126 null, 31 not locally testable**
(`mechanism_ledger_export.json`) -- every "does X actually happen" question the oracle fields
carries a verdict, sample size, p-value, and source file, not folklore.
Full account: [docs/PRODUCT_DEMO.md](PRODUCT_DEMO.md).

---

## The thesis in numbers (calibration / sharpness -- NEVER a dollar edge)

### Pregame -- vs the devigged closing line, leak-free OOS

Lower Brier / RMSE is sharper. MATCHES_CLOSE = the 95% CI on the gap includes 0. TRAILS_CLOSE = the
CI lies above 0, so the close is sharper. BEHIND = the
market's injury / lineup / weather / park / starting-pitcher freshness a public + box-score model
cannot see. Source: figures reproduced below from a live
`scripts.platformkit.beat_the_close_scoreboard` run against the real corpora; full framing +
the candidate-REJECT table in [docs/MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md).

| Sport / market    | Our model     | Close   | Verdict                          |
|-------------------|---------------|---------|----------------------------------|
| NBA moneyline     | Brier 0.1735  | 0.1672  | MATCHES_CLOSE (underpowered, n=372) |
| NBA total O/U     | RMSE  19.17   | 18.11   | BEHIND (injury/lineup freshness) |
| MLB moneyline     | Brier 0.2429  | 0.2390  | TRAILS_CLOSE (95% CI [+0.0028, +0.0051]; recompute 2026-09-24) |
| MLB total O/U     | RMSE  4.72    | 4.44    | BEHIND (park/weather/SP)         |
| Soccer O/U-2.5    | Brier 0.2465  | 0.2390  | TRAILS_CLOSE (95% CI [+0.0059, +0.0092]; recompute 2026-09-24) |
| Tennis ATP ml     | Brier 0.2177  | 0.2028  | BEHIND (ATP closes very tight)   |

Verdict column relabelled from the 2026-09-24 recompute ([DM_RECOMPUTE_2026-09-24.md](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)).

### In-game -- conditioning on the realized state improves on the static pregame prior in all 4 sports

A live book also sees the state, so this is forecaster QUALITY, not a dollar edge.
Source: a live `scripts.platformkit.ingame_scoreboard` run against the real tick corpora.

| Sport  | Static -> Conditional Brier             | When                                |
|--------|-----------------------------------------|-------------------------------------|
| NBA    | 0.209 -> 0.159                          | end Q1/Q2/Q3 (rating prior + score) |
| MLB    | 0.241 -> 0.126                          | after inning 3/5/7                  |
| Soccer | 1X2 0.626 -> 0.502; O/U 0.264 -> 0.176  | half-time                           |
| Tennis | 0.219 -> 0.151                          | after set 1 (leak-free leader)      |

The NBA and MLB values above are the first published ones; they did not reproduce in the [stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA 0.219 -> 0.163, MLB 0.249 -> 0.128.

**Reading it.** Pregame is indistinguishable from the devigged close on NBA moneyline (underpowered, n=372) and TRAILS it on MLB moneyline and soccer O/U 2.5 (2026-09-24 recompute), and is also BEHIND on
totals / ATP by freshness data the market sees and we cannot -- a data-bound gap, not a model
defect. The sharpest forecaster FUSES the pregame intelligence prior with the realized state. We
never claim a dollar edge, an ROI, or beating the close.

---

## Run it in minutes

Slim install -- the predictor needs only a small scientific-Python surface (numpy, pandas,
pyarrow, scipy, scikit-learn). The heavy CV / web / daemon dependencies are NOT required.

```bash
pip install -r requirements-predictor.txt      # or:  pip install -e .  -> cv-matchup / cv-predict / cv-live
```

### One matchup -- pregame + in-game in a single JSON read

```bash
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL \
    --elapsed 0 --home-score 0 --away-score 0
```

```json
{
  "sport": "nba", "home": "BOS", "away": "LAL",
  "edge_claimed": false,
  "framing": "Pregame MATCHES the devigged close (calibration/sharpness, not an edge); in-game ADDS the realized state. No $ edge.",
  "pregame": { "p_home_win": 0.605, "total_mean": 211.3, "margin_home": 3.0 },
  "ingame":  { "p_home_win": 0.5732, "pregame_p_home": 0.605, "proj_total": 211.3, "proj_margin_home": 4.4 }
}
```

The `framing` string is program output, quoted as printed. The 2026-09-24 recompute corrects it: only
NBA moneyline matches the close (underpowered); MLB moneyline and soccer O/U 2.5 trail it.

Swap `--sport` for `mlb`, `soccer`, `soccer_intl`, or `tennis`. Reproduce the leak-free scoreboards
on committed fixtures in under 60s on a clone of the private repository:

```bash
python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof
python -m scripts.platformkit.ingame_scoreboard        --corpus tests/fixtures/proof
```

---

## Why trust it -- the rigor IS the product

- **Leak-free by construction.** Expanding-window walk-forward with assertion-level per-fold leak
  guards, purge + embargo, and truncation-invariance tests (a feature at time T is byte-identical
  with or without future events). Cluster-robust Diebold-Mariano significance. The close is a
  comparison forecaster, never a model input.
- **Honest nulls are successes.** "BEHIND by freshness", "MATCH within noise", "this lever is a
  measured NULL", "this recalibration OVERFITS out-of-sample -> deferred" -- all stated plainly.
  An efficient market proven efficient is a headline result, not buried.
- **It disproves its own hype.** The same harnesses that grade the market were pointed inward and
  retired a market-follow ROI artifact, a Q4 look-ahead leak, and an L5-proxy ceiling mislabeled
  as edge. Building the instrument that refutes your own claims is the strongest signal here.
- **A units number is never shown without its gate.** The paper-execution stack's **greenlight
  gate** evaluates every channel against seven fixed criteria (sample size in both
  independent halves, both-halves profitability, CLV significance, after-cost units, trust +
  eval-gate honesty, excess win rate) and writes a fail-closed RED/AMBER/GREEN verdict nightly --
  RED, never a bare pass, on any missing or stale input. Fills are priced against real captured
  order-book depth (a VWAP walk of the opposite side's bid ladder, honest partial fills,
  `fill_quality: no_book` rather than a fabricated fill when the book is stale). In July 2026
  every channel is RED or AMBER -- the gate reporting honestly that no edge has been
  proven yet is the feature, not a gap to paper over. Full account:
  [docs/PAPER_TRADING_STACK.md](PAPER_TRADING_STACK.md).

**Honesty truth-source:** every number's provenance + every retracted over-claim live in
**[docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)**. Open gaps:
**[docs/KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)**. We never claim a dollar edge / ROI /
beating the close / a forecast gain from the video tracking (none was shown).

**See the receipts, not just the claims.** Every calibration number is published two ways:

- **[RECEIPTS.md](../RECEIPTS.md)** -- the append-only, honesty-gated ledger. Each row is read
  verbatim from a machine-readable artifact on disk (path cited per row, nothing hand-typed),
  verdicts include the losses (`MARKET_SHARPER`, `UNDERPOWERED`) exactly as measured. The same
  ledger renders as a browsable page, live at
  **[neeljshah.github.io/court-vision/receipts/](https://neeljshah.github.io/court-vision/receipts/)**
  (static snapshot, as-of date shown on the page).
- **Evidence pages** -- one per claim family, each running claim -> receipt -> reproduce:
  [retraction-story](evidence/retraction-story.md) (the flagship: the instruments that
  refuted my own headline numbers) -
  [ingame-conditioning](evidence/ingame-conditioning.md) (the one measured calibration win,
  market losses stated plainly) -
  [calibration-decomposition](evidence/calibration-decomposition.md) (my own Brier gap vs
  the market split into reliability vs resolution, plus the ranked list of the game states my
  model handles worst -- charts: [reliability](img/reliability_model_vs_market.png),
  [state-calibration heatmap](img/state_calibration_heatmap.png)) -
  [devig-stack](evidence/devig-stack.md) (four devig methods; the Shin-devigged close as the
  honest yardstick) -
  [leak-instruments](evidence/leak-instruments.md) (walk-forward guard, truncation
  invariance, multi-corpus gate, ship gate) -
  [agent-fleet-direction](evidence/agent-fleet-direction.md) (directing the agent fleet under
  fail-closed gates) -
  [cv-pipeline](evidence/cv-pipeline.md) (broadcast video to court coordinates, with the
  not-demonstrated list stated).

---

## Origin / NBA computer-vision lineage (engineering history, not the headline)

The platform grew out of **CourtVision**, an NBA broadcast-video CV pipeline (YOLOv8n detection ->
SIFT homography -> Kalman + Hungarian tracking -> OSNet re-ID -> EasyOCR -> EventDetector) that
turns a raw broadcast into court-coordinate data on one consumer GPU, at an estimated ~$0.48 per game in compute (about 6 hours at $0.08 an hour; not re-measured; [CV_TRACKING](CV_TRACKING.md)).
It is where the validation machinery came from -- but it is lineage, not the product: the
CV-derived features showed no measured forecast gain (the private file behind an earlier "SHAP ~ 0" held no tracking
data), and the pipeline is paused. Full audited account: [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 2;
CV internals: [docs/CV_TRACKING.md](CV_TRACKING.md).

---

## Buyer / reviewer docs

| Document | What it covers |
|----------|----------------|
| [docs/INDEX.md](INDEX.md) | **The full map** -- every document, by role and by funnel stage (start here to go deep) |
| [docs/BUILT_WITH_CLAUDE.md](BUILT_WITH_CLAUDE.md) | The agentic build pipeline -- Opus orchestrator + Sonnet executors under hard ship-gates |
| [docs/GLOSSARY.md](GLOSSARY.md) | Every term defined once (CLV, leak-free, walk-forward, Shin devig, Brier, Kelly, ...) |
| [docs/INTELLIGENCE.md](INTELLIGENCE.md) | The deep-intelligence corpus index -- the brain's map of every edge, source, and lever |
| [docs/PREDICTOR_PLATFORM.md](PREDICTOR_PLATFORM.md) | Full platform: thesis, scorecards, architecture, why it sells |
| [docs/PROOFS.md](PROOFS.md) | The provability index -- every claim -> the runnable leak-free proof |
| [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) | The single honesty truth-source -- every number + the do-not-claim list |
| [docs/PRODUCT_DEMO.md](PRODUCT_DEMO.md) | The 15-minute demo path -- system health, a live prediction, an oracle query with a receipt, the composed board, the honesty ledgers |
| [docs/KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) | Open gaps and what is not yet demonstrated |
| [docs/PLATFORM.md](PLATFORM.md) | Kernel + adapter multi-sport architecture direction |

---

## Tech stack

**ML / data:** Python, NumPy, pandas, pyarrow, scipy, scikit-learn (Isotonic + Platt + NNLS),
XGBoost, LightGBM. **Quant / validation:** walk-forward CV (season / era purged), Shin (1992)
devig, per-stat isotonic / temperature recalibration, NegBinom dispersion calibration,
multi-corpus calibration acceptance gate, cluster-robust Diebold-Mariano, truncation-invariance
leak tests, CLV ledger. **CV lineage:** YOLOv8n, OpenCV, SIFT homography, OSNet re-ID, EasyOCR.
**Live capture:** MLB GUMBO `feed/live` diffPatch poller at 10s cadence while any game is live
(5s politeness floor); an order-book **fill simulator** VWAP-walks captured Kalshi depth ladders
so a paper fill is priced against real liquidity, not a snapshot mid. **Serving:** FastAPI,
uvicorn, SSE, parquet feature store, compute-once snapshot service. **AI agents:** Claude Code --
Opus orchestrator + parallel Sonnet/Opus executors under hard ship gates (this codebase, including
the 151-file intelligence corpus, was built by that pipeline under human direction). The runtime
is **Claude-free** -- classical models + a deterministic self-improve loop, no LLM on the
prediction path. **The build harness, as of 2026-07-07**: an automated probe-plan-spawn-gate-merge
loop (`scripts/platform_harness/`) had planned, executed, gated, and merged **53 backlog tasks
autonomously** (of 83 queued) with zero human required to click "continue." Full account:
[docs/BUILT_WITH_CLAUDE.md](BUILT_WITH_CLAUDE.md) -
[docs/PLATFORM_HARNESS.md](PLATFORM_HARNESS.md).

---

## Licensing, stated plainly

This repository's own code is proprietary (see [LICENSE](../LICENSE)) and is published as a
portfolio and evaluation piece. It is **not** copyleft-clean: the detection stack depends on
Ultralytics YOLO (AGPL-3.0), so a closed-source commercial derivative would need that
dependency replaced or an Ultralytics commercial license. Saying so is cheaper than being
asked.

---

## Contact

Solo-built (human-directed agentic pipeline). Available for senior ML / data / quant /
founding-engineer roles.

- **Start here:** [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) -- the honest, audited account
- **Resume (PDF):** [docs/assets/NeelShahResume.pdf](assets/NeelShahResume.pdf)
- **Portfolio:** [neelshahportfolio.netlify.app](https://neelshahportfolio.netlify.app)
- **Email:** [neeljshah22@gmail.com](mailto:neeljshah22@gmail.com)

---

*All prediction numbers on this page are calibration / sharpness (Brier / RMSE / ECE), never a
dollar edge. Candidate prop edges are tiered by evidence (hypothesis -> calibration-proven ->
CLV-proven) and proven only by forward CLV, never asserted. The single honesty truth-source is
[docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md); retracted / inflated numbers appear
only there and in [docs/KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md), in explicit retraction
context, and never here.*

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
