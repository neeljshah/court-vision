# Public evidence: a short scan, stage by stage

> **Status (2026-12-30):** current summary, with dated updates where noted. It covers the private NBA system and the other
> sports. Most code named here is private; what you can run is in the table below.

> **See it first, then read this.** One public site:
> **[neeljshah.github.io/court-vision/](https://neeljshah.github.io/court-vision/)**
> ([About](https://neeljshah.github.io/court-vision/about/),
> [Calibration](https://neeljshah.github.io/court-vision/analytics/calibration/),
> [Retractions](https://neeljshah.github.io/court-vision/evidence/retractions/),
> [Paper record](https://neeljshah.github.io/court-vision/paper-trading/)). Its measurement pages name
> the artifact they were read from.
>
> This document is the fast scan of what the engine underneath actually does and how well,
> organized by the funnel. Selected results have public checks; the others
> summarize private runs recorded in the audited packet. For the full
> adversarial audit — every claim's proof artifact plus the complete do-not-claim list — read
> **[JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)**. For the ceiling analysis:
> **[CEILING.md](CEILING.md)**. For open gaps: **[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)**.

**The funnel:** `DATA → SIGNALS → MODELS → ENGINES → PREDICTIONS → INTELLIGENCE`, with an
agentic loop that re-validates every stage. Each stage refines the one above it.

**On this page:** [check it yourself](#check-it-yourself) - [updates](#september-1-evidence-update) - [summary](#summary) -
[evidence by stage](#evidence-by-funnel-stage) - [what was retracted](#what-was-retracted-the-discipline-headline) - [where to go next](#where-to-go-next)

## Check it yourself

| Public item | What it holds | How to check |
|---|---|---|
| Soccer over/under 2.5 forecasts | 7,558 forecasts, closing prices and results | `python -m scripts.platformkit.eval_gate.verify_public` |
| Saved results behind the analytics site | One self-check per module | `python scripts/platformkit/analytics_showcase/check_all.py` |
| Pregame intervals | Three markets, clustered by game | read the [recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md) |
| Live MLB comparison | 177 cleaned games | read the [paired test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md) |
| October paper record | 13 nightly receipts and their files | [day by day](PAPER_DESK_RECORD.md) |
| Football tracking | Drawings, checks and limits | [write-up](FOOTBALL_TRACKING.md), [live page](https://neeljshah.github.io/court-vision/soccer-tracking/) |

---

## September 1 evidence update

- The multi-sport tracking audit is fail-closed: the frozen sweep accepted no
  retained game as coordinate-quality evidence, while declared image-pixel rows
  remain training-only. The audit also records its denominator limitation, a
  falsified soccer camera-ceiling hypothesis, a scoped baseball retraction, and
  the football graphics confounder. See the
  [session evidence index](evidence/SESSION_2026-09-01_INDEX.md) and
  [tracking status](TRACKING.md).
- Evaluation receipts now include redacted predictor inputs, an identity floor,
  fail-closed comparison, a versioned baseline, null calibration, multiplicity
  correction, and a frozen-odds ledger. These are safeguards, not performance
  claims.
- Paper execution records maker-only wiring, venue-clock latency, market-data
  capture, and insufficient or rejected mechanism arms. No live-money or
  betting-edge claim follows from these receipts.

---

## October 23 forward-record update

- Forward paper record 2026-10-06 to 2026-10-22 (PAPER ONLY; no schedule on 10-11, 10-17 or 10-18; as of 2026-10-23, the last published summary): 130 games served on prospective schedules, 4 COMPLETE and 9 PARTIAL nights, every scoreboard cell INSUFFICIENT against the 30-game floor, 0 of 61 judged games qualified. Night 10-20 had no scoreboard when these counts were taken (a shallow checkout); its rerun later on 2026-10-23 is COMPLETE, with every cell INSUFFICIENT. Games that finished while the desk was dark (no ticks; the host laptop off or asleep) are unscored. There is no calibration verdict yet. See [JOB_EVIDENCE_PACKET.md section 5](JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23).

---

## Summary

End-to-end NBA intelligence system: 6,556 commits in the public repository from 2026-03-09 to commit 4f033b5a5 (counted 2026-10-21)
(most are agent-authored under direction; the private repository's audited count was 5,504 at 2026-09-07,
[JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 4), human-architected over an agentic build pipeline.
Broadcast video to court coordinates (earlier basketball CV pipeline on a consumer GPU; earlier basketball tracking paused since 2026-09-17, and the
frozen audit accepted no game as coordinate-quality evidence, see [TRACKING.md](TRACKING.md); separate December 2026 football sample: [FOOTBALL_TRACKING.md](FOOTBALL_TRACKING.md)) → 151-file intelligence layer (`data/intelligence/`) → 7 prop models +
in-play snapshot heads → devig / sim / decision engines → calibrated predictions → 1,249-dossier
intelligence layer + a self-improving agentic loop. **430 Python modules** under the private `src/` folder (audit count).

**The strongest signal is the validation rigor:** the same person built the harnesses that caught
and publicly retracted his own inflated headline numbers. The market-efficiency finding — the model
does not beat efficient closing lines — is the cleanest output a rigorous validation framework can
produce.

---

## Evidence by funnel stage

### 1 · DATA — *engineering lineage, paused; no measured forecast lift*

- **Status: earlier basketball tracking paused since 2026-09-17; the frozen audit accepted no game as coordinate-quality
  evidence ([TRACKING.md](TRACKING.md)); separate December 2026 football sample: [FOOTBALL_TRACKING.md](FOOTBALL_TRACKING.md).** What was built:
- Full broadcast-video → court-coordinate tracking pipeline on a single consumer RTX 4060:
  YOLOv8n → SIFT homography → from-scratch Kalman+Hungarian tracker → OSNet re-ID → EventDetector.
  An earlier count of ~150 structured columns per game has no public source (the per-game cost estimate and its
  derivation are in [CV_TRACKING.md](CV_TRACKING.md), not in the packet).
- Assigns anonymous tracker slots to NBA identities (identities drifted, and an earlier estimate of about 4% correct
  has no published scored sample, so these counts are volume only): **17,254 `cv_features` rows / 241 games /
  252 distinct player IDs** (`data/nba_ai.db`). ~10 documented sentinel-leak guards in the feature layer.
- *Private implementation:* `src/pipeline/unified_pipeline.py`, `src/tracking/advanced_tracker.py`. Public description:
  [CV_TRACKING.md](CV_TRACKING.md).
- *Honest caveat:* **no measured forecast lift.** Earlier text gave this as SHAP ≈ 0 in production; the private file it
  cites (`cv_lift_report.json: has_cv_data: false`) says that no CV data was present, which is not a per-feature reading.

### 2 · SIGNALS — *real engineering; no market-relative lift measured*

- **151-file intelligence layer** (the full artifact set on disk: 151 files, `data/intelligence/`,
  dated 2026-06-02; no market-relative test): 291,625-pair player-vs-player matchup matrix from 2,214 raw
  tracking files → **690-node** idempotent knowledge graph (660 player + 30 team nodes) →
  1,249 per-player dossiers (up to 28 statistical categories, archetype-labeled, scheme-tagged).
- Self-improving discovery loop with a ship gate built to *refute*: expanding WF + null-shuffle
  (z ≥ 3) + ablation + BH-FDR. LLM-free signal proposer (`src/loop/discovery.py`) makes discovery
  inexhaustible. Most candidates are correctly rejected on point features: 0 of 60 catalog classes
  shipped ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 4).
- *Public description:* [INTELLIGENCE.md](INTELLIGENCE.md). *Private implementation:* `src/loop/gate.py`, `src/loop/discovery.py`.

### 3 · MODELS — *the honest core accuracy claim*

- 7 prop heads (q10/q50/q90), leak-free MAE on a **20,354-row production-model
  chronological holdout** (last 20% by date, production inference path; re-measured
  2026-07-20 by `scripts/verify_production_mae.py`, which fail-closes on >0.02 drift):
  **PTS ~4.83 / REB ~1.92 / AST ~1.39 / FG3M ~0.89**.
  Accuracy only; no market comparison exists for these.
- Win probability from five blended models: **0.709 acc / 0.193 Brier** (3-fold WF). This is optimistic: the blend weights were
  fitted on the scored games ([model card](evidence/model_cards/nba_winprob_nnls_stack.md)). No market comparison.
- In-play endQ3 residual heads cut MAE ~46% vs pregame (mostly mechanical; **~26% over a naive
  carry-forward baseline**, WF-validated, leak-clean).
- **The one measured gain: updating during the game, against my own fixed pregame forecast**
  -- conditioning on realized mid-game state sharpens win-prob calibration against a
  static prior. In the stricter re-run of 2026-09-04: **Brier 0.219 -> 0.163 (NBA, 1,313 games), 0.249 -> 0.128
  (MLB, 23,279 games)**, real-corpus OOS, `edge_claimed=False` (a live book sees the score too)
  ([S261](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)). The first published
  values, 0.209 -> 0.159 (NBA) and 0.241 -> 0.126 (MLB), did not reproduce.
  **Versus the contemporaneous market price the in-game models were BEHIND in the original test** (Gate A-0,
  2026-09-14, paired ticks, game-clustered CI: MLB Brier 0.2377 vs 0.2067, delta +0.0310,
  CI [0.0170, 0.0454], 227 games; soccer 0.2279 vs 0.1427, 51 games).
  That corpus later failed the project's own join-integrity check (126 of 227 MLB files mixed more than
  one game); the segmented revision keeps 178 MLB games / 27,351 ticks and 27 soccer games / 4,265 ticks,
  and its MLB figures still have the market closer, as a description, not a paired verdict
  (`webapp/public/data/audits/mlb-ingame-regeneration.json`, 2026-09-16; an estimate of the legitimate ticks it
  drops was withdrawn, [CHANGELOG](../CHANGELOG.md) 0.19.0). The current MLB verdict is the paired test on a separately
  cleaned corpus (S541, 177 games): still BEHIND, +0.0170, CI [0.0083, 0.0254]. The cleaned soccer test has 11 games
  and is underpowered. The segmented-corpus re-run (gate G2) is open. The residual question
  -- whether the model adds anything once the price is the anchor -- is open. Decomposed
  honestly: in the stricter re-run a rating-blind score-only baseline already reaches 0.172 (NBA) / 0.128 (MLB),
  and the model's own pregame prior takes off a further 0.0091 (NBA) / 0.00023 (MLB). (The first published
  contributions, ~0.014 and ~0.001, did not reproduce.)
  Full three-arm receipts: [INGAME_PROOF.md](INGAME_PROOF.md) section 2a.
- *Records:* the prop figures come from private runs written up in packet section 3; the three win-probability folds are
  public in [winprob_walk_forward_results.json](../results/winprob_walk_forward_results.json).

### 4 · ENGINES — *production toolchain*

- Possession Monte Carlo where teammates share scoring chances, so a negative correlation comes from the mechanics
  (an early build gave ρ ≈ −0.10; no receipt file carries it). A private harness compares joint outcomes at simulated
  median lines; no same-game prices have been captured. **No betting edge claimed.**
- Shin (1992) devig (bisection) + multi-book scanner + cross-book arb over SSE; correlation-aware
  fractional Kelly (the correlation penalty has no effect today, see [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md#kelly-correlation-matrix-unpopulated), so bets
  are sized as independent); append-only shadow logger (passed + blocked) + nightly settlement.
- A full-market pricing stack (every stat, combo, double-double, triple-double and longshot market
  read off one simulation) with in-game re-pricing via `--state`.
- *Private implementation:* `src/sim/`, `src/prediction/devig.py`, `shadow_logger.py`, `betting_portfolio.py`,
  `scripts/team_system/market_intelligence.py`.

### 5 · PREDICTIONS — *the honest read against the market*

- **Against real closing lines, the market is efficient.** NBA held-out pregame win probability
  against the Shin-devigged close: model Brier **0.1735** vs **0.1666**, gap +0.0069, 95% CI
  [-0.0038, +0.0175], DM p 0.20, n=372 scored; `MATCHES_CLOSE` (underpowered, MDE 0.0152); MLB moneyline
  and soccer O/U trail with intervals excluding 0 ([recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)). The soccer
  row is provisional: the published run let a forecast use results from earlier on the same day. A private diagnostic without
  that still trails by about 0.0074; a corrected run is pending ([known limitations](KNOWN_LIMITATIONS.md)). Private artifact:
  `data/cache/kalshi_complete/own_lines_backtest_nba.json`; public record:
  [NBA model card](evidence/model_cards/nba_pregame_mov_elo.md) (with the proportional devig the close reads 0.1672).
  (The older 0.208 vs 0.198 pair was corrected 2026-09-14 -- no artifact on disk, did not
  reproduce -- see [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 3.)
  Spread/total CLV ≈ 0 and corr-with-outcome = 0.001 come from a private June 2026 run with no public
  row-level artifact. PBP Finals replay: win-prob Brier 0.34–0.40
  in-series (worse than coin flip; three games, no market comparison).
- Prop backtests do not separate from the market price; **no durable positive edge survives cross-corpus.**
  No catalog class shipped: the archive records 60 rejections, but not the per-signal statistics that the
  family-wide test needs ([memo](evidence/MULTIPLICITY_MEMO_2026-09-22.md)). On the NBA schedule signals, positive
  full-sample lifts reversed sign across calendar halves — the overfit signature, caught by the gate. Calibration/sharpness, not a
  $ edge.
- The old in-play backtest headline was an **L5-proxy model-quality ceiling, retracted as a
  tradeable figure** (see the retraction table below and
  [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)). No closing-line value figure is claimed;
  the published forward paper window (2026-10-06 to 2026-10-22) has no verdict (see JOB_EVIDENCE_PACKET section 5). **Zero real money placed, by design.**
- Served over FastAPI **~99 endpoints / 12 routers** + 18-template trading desk + Next.js frontend.

### 6 · INTELLIGENCE — *the descriptive layer*

- **1,249 per-player dossiers** (up to 28 categories, archetype-labeled) + **30 team scheme cards**;
  grounded AI chat surface (facts + routing index). The agentic loop that discovers/validates/
  ships/retires signals — and improves every stage above.
- LLM scheme-prior layer (`CV_LLM_SCHEME`, default-OFF): LLM emits bounded leak-flagged
  multipliers on existing sim knobs; sim computes every number. Ships **scouting-only**: the
  leak-free scheme signal was redundant with the sim and REJECTED for pricing (corr-with-residual
  +0.005, p=0.87, from a private run; the public repository has no output of that test).
- *Public description:* [PLAYER_INTELLIGENCE.md](PLAYER_INTELLIGENCE.md). *Private implementation:* `src/sim/scheme_prior.py`,
  `.claude/commands/workday-loop.md`.

### Beyond the funnel · AUTONOMY + ORACLE — *automation jobs and a question layer that cites its sources*

- **Two automation jobs, as described in July 2026** (private code; current uptime is not verified): forward **self-shadowing**
  settles the loop's own provisional verdicts against real outcomes as they land, and
  zero-LLM **self-proposal** generates + gates new hypotheses on a schedule — no human
  trigger, no model call. A **sentinel layer** (disk pressure, exception bursts, stalled
  heartbeats, tamper-evidence hashes) and a **one-command system-liveness harness**
  compose every gate/ledger into one readout that refuses to report green over a down
  section — verified in July 2026 to correctly return `OVERALL: RED` with the specific
  failing subsystem named.
- **A 4-sport answer-engine oracle**, built from claims already on the books: a "what
  affects what" private **effect graph** (the published ledgers behind it hold 291 distinct rows, below; an older graph count of 555 nodes / 296 edges, NBA+MLB+soccer+tennis,
  was taken before a ledger repair that found 94 of the 296 edges were duplicates, not recounted here) computed
  entirely by labeling and linking existing ledger rows — zero new statistics — plus a
  resolver registry that REFUSES any unregistered question type instead of improvising.
  The published hypothesis ledgers behind it hold **291 distinct rows across 4 sports** (synced
  2026-09-17; corrected 2026-12-22: this page earlier said 197 hypotheses closed as of 2026-07-10, but
  79 of those 197 rows were exact duplicates, leaving 118 distinct: 47 confirmed, 40 null,
  31 not-testable or other). The large NULL share is the expected shape of a real audit, and every mechanism answer
  carries its own verdict, sample size, p-value, and source file. No folklore, no
  plausible-sounding guesses.
- *Private implementation:* `scripts/platformkit/autoloop/{shadow_settle_job,propose_gate_job}.py`,
  `scripts/platformkit/ops_sentinel/`, `scripts/platformkit/proof_harness/system_proof.py`,
  `scripts/platformkit/answers/{effect_graph,resolver_registry,contract_client}.py`.
  Walkthrough: [PRODUCT_DEMO.md](PRODUCT_DEMO.md).

---

## What was retracted (the discipline headline)

The validation harnesses were built to refute the headlines. When a famous number didn't survive,
the honest version was written down and the inflated one retired:

| Retracted | Root cause | Honest version |
|---|---|---|
| +18.38% ROI on 1,535 bets | Market-follow grading artifact (model never read; flat -110 fiction; in-sample filters) | Market efficient: the pregame model matches or trails the devigged close in Brier; no return figure is claimed |
| endQ3 Brier 0.119 "Pinnacle-class" | Q4 feature leak (`halftime_pace_shift`, `trailing_team_q4_usg_hhi`); source file reads 0.1354, not 0.1191 | Leak-free value: see JOB_EVIDENCE_PACKET.md (not a canonical key); caught own pipeline Q4 leak |
| +54% in-play ROI | L5-proxy model-quality ceiling, not a tradeable/realized result | No $ figure quoted; the forward paper series (since 2026-10-06) has no verdict yet |
| "Season edge proven" | Full-season WF: CLV ≈ 0; model explains 0.13%/0.29% of line move (private June 2026 run, no public row-level artifact) | The model does not beat the close; current figures are the September held-out Brier results in section 5 |
| "13-month build" / "hand-typed 5,504 commits" (the 2026-09-07 count) | Git history spans ~6 months (2026-03-09 to 2026-09-07); the large majority of commits are agent-authored under direction | That audit covered ~6 months, to 2026-09-07; the public history then continued. Solo human architect/director of an agentic pipeline |

Full do-not-claim list with source-code root causes: **[JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)**.

---

## Where to go next

| If you want... | Read |
|--------------|------|
| The honest, audited account (start here) | [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) |
| The full README with the funnel narrative | [../README.md](../README.md) |
| The 15-minute demo path (system health, live prediction, oracle receipt, board, ledgers) | [PRODUCT_DEMO.md](PRODUCT_DEMO.md) |
| The 151-file intelligence layer | [INTELLIGENCE.md](INTELLIGENCE.md) |
| System architecture (funnel, component by component) | [../ARCHITECTURE.md](../ARCHITECTURE.md) |
| Known limitations + validation gaps | [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) |
| The data/feature ceiling analysis | [CEILING.md](CEILING.md) |
| CV pipeline deep-dive | [CV_TRACKING.md](CV_TRACKING.md) |

*Forward counts through October 22, 2026; corrections through December 30, 2026 (neither date is a fresh run). Numbers reconciled to the leak-free audited figures in JOB_EVIDENCE_PACKET.md.
Reconciliation note: the pregame Brier pair in section 5 was reconciled to the packet's 2026-09-14 correction
(0.1735 vs 0.1666, n=372 scored, `MATCHES_CLOSE` under the 2026-09-24 recompute, underpowered; MLB and soccer `TRAILS_CLOSE`); the in-game gain in section 3 is labelled as versus a static prior,
with the Gate A-0 result versus the contemporaneous market price stated alongside it.*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
