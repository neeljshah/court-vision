> **Status (2026-12-30): superseded.** This was the repository README until 2026-09-17. Read [README.md](../README.md) and the [document map](INDEX.md) instead; the claim-by-claim index is [EVIDENCE.md](../EVIDENCE.md).

# CourtVision -- quant-reader evidence for calibrated multi-sport forecasting

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, `domains/`, most of `scripts/` and `tests/`, `data/`) are not in the public repository, so most of its commands do not run on a public clone; reviewers can request read access. What does run here is in [REPRODUCE.md](../REPRODUCE.md).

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
> - No market was shown to be beatable, whatever the words "edge" and "CLV-proven" below suggest. None of the 60 candidate
>   signal classes shipped ([list](../scripts/platformkit/eval_gate/spa_catalog_report.txt)).

CourtVision is an NBA-origin computer-vision, forecasting, and decision-research system. The
central result is deliberately unglamorous: against real closing lines, the market is efficient.
The pregame model trails the devigged close on MLB moneyline (+0.0039 Brier, 95% CI [+0.0028, +0.0051]) and soccer O/U 2.5 (+0.0076, [+0.0059, +0.0092]) and is indistinguishable from it on NBA moneyline at an underpowered n=372 (corrected 2026-10-06 from DM_RECOMPUTE_2026-09-24), on six
markets; it is a calibration result, not an edge claim. Measured in-game conditioning
is the lane: conditioning on realized game state improves the forecaster, while the market has that
same state too.

## What holds up

All figures in this opening are from the audited
[Job Evidence Packet](JOB_EVIDENCE_PACKET.md).

| Measurement | Leak-free result | Scope and interpretation |
|---|---:|---|
| NBA player props | PTS MAE 4.83; REB 1.92; AST 1.39; FG3M 0.89 | Production-model chronological holdout: 20,354 player-game rows, scored through the production inference path. |
| Win probability | 0.709 accuracy; 0.193 Brier | Three-fold walk-forward measurement. Optimistic: the blend weights were fitted on the scored games. |
| In-game conditioning | NBA Brier 0.209 to 0.159; MLB 0.241 to 0.126 | Real-corpus out-of-sample conditioning result; the first published values did not reproduce in the [stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA 0.219 -> 0.163, MLB 0.249 -> 0.128. It measures forecast quality, not a tradable advantage. |
| Pregame market comparison | Trails the devigged close on MLB moneyline (+0.0039 Brier, 95% CI [+0.0028, +0.0051]) and soccer O/U 2.5 (+0.0076, [+0.0059, +0.0092]) and is indistinguishable from it on NBA moneyline at an underpowered n=372 (corrected 2026-10-06 from DM_RECOMPUTE_2026-09-24) | Team-strength markets across six independent corpora; the documented outcome is market efficiency. |

## Credible rigor: the result includes the rejects

| Check | What the record says | Why it matters |
|---|---|---|
| Same-night red-team hardening | 0/200 null ships; echo attackers blocked | A green-looking result is not accepted until adversarial controls fail to reproduce it. |
| Multiplicity correction | 0 of 60 candidate signal classes shipped; the family-wide test cannot be computed because the per-signal statistics were not archived (`scripts/platformkit/eval_gate/spa_catalog_report.txt`: `catalog_signals_on_disk=60`, `documented_retro_survivors=0`); the complete set is published as the honest graveyard | Discovery volume does not become evidence by repetition. |
| Self-falsification | Two impossibility claims were falsified by our own adversarial checks | The evidence trail records both counterexamples and retractions rather than preserving a convenient theory. |

## Demos

[Football tracking](FOOTBALL_TRACKING.md) shows the pitch drawings, the checks and their limits.

## Evidence navigation

| Read | Contents |
|---|---|
| [Public evidence](PUBLIC_EVIDENCE.md) | Public, reproducible evidence and reviewer guidance. |
| [Intelligence manifest](INTELLIGENCE.md) | The derived artifacts between tracking and models. |
| [Job Evidence Packet](JOB_EVIDENCE_PACKET.md) | Audited source of truth, including limitations and retractions. |
| [Tracking evidence](evidence/tracking/) | Includes the [soccer S4 counterexample](evidence/tracking/soccer_s4_packet_2026-09-01.md) and [baseball retraction](evidence/tracking/baseball_s4_packet_2026-09-01.md): we falsify our own claims. |
| [Calibration evidence](evidence/calibration/) | Public calibration receipts and their interpretation. |

---

## How the whole brain works together

Everything is one funnel, and every stage feeds the next. A model change in one place
propagates coherently to every market through a single seam.

```
  DATA            keyless, leak-free ingest across 5 sports (ESPN, MLB StatsAPI, Sackmann,
   |              football-data, prediction markets, DFS prop feeds) -> as-of-stamped parquet
   v
  SIGNALS         leak-safe per-entity features + priors: team ratings (MOV-Elo / EW-Poisson /
   |              surface-Elo / serve-hold), per-player per-exposure rates, 44 atlases, archetypes
   v
  MODELS          one CALIBRATED win-probability per sport (the anchor) + per-player count
   |              distributions (Poisson / Negative-Binomial, dispersion-calibrated)
   v
  ENGINES         JointDistribution (coherent score matrix) + the possession Monte-Carlo sim
   |              (emergent teammate correlation) + the live repricer (conditions on realized state)
   v
  PREDICTIONS     ONE seam -> the full market surface: ML / totals / spreads / 1X2 / BTTS /
   |              correct-score / player-prop ladders / SGP -- pregame and in-game, coherent
   v
  INTELLIGENCE    the edge-intelligence corpus + the proving spine: every candidate edge tiered
                  hypothesis -> calibration-proven -> CLV-proven; cut where markets are efficient
```

The cohesion is the point: **one win-probability anchors the moneyline, the spread, the total,
and the in-game reprice** -- they are coherent reads off the same engine, not four independent
models that can disagree. Pregame and in-game agree at tip-off by construction. Adding a sport
is an adapter, not a kernel rewrite; adding a market is a read off the same anchor.

---

## Product 2: the quant terminal

The original dark operator surface -- scoreboard, evidence spine, receipts drill, graveyard,
counterfactual and microstructure labs -- is still live at its original URLs
(**[neeljshah.github.io/court-vision](https://neeljshah.github.io/court-vision)**) and now serves
the operator, not the visitor. Same artifacts, same honesty rails, denser presentation.

---

## Verify it, and use it with YOUR Claude

The proof harness is the first thing to run: `check_all.py` runs each analytics module's `--check`
self-verification on a bare clone -- **97 PASS, 0 FAIL, 14 without a check** in the
[committed report](../scripts/platformkit/analytics_showcase/out/check_all_report.json) of 2026-10-20, committed artifacts only, no private data.
The 97 are the files that contain a `--check` flag; one of them, `_clone_safe.py`, was then a shared helper that only mentioned it.

The private distribution also ships a working **MCP server** — clone it, connect it to Claude Code
or Claude Desktop, and ask in plain English: scouting reports, comparables,
matchup previews, atlas cards, verified-claim receipts. Every answer is a typed
envelope (`ok` / `no_data` / `not_supported` / `refused`) with a `source_artifact`
and `as_of` — it reads a committed artifact or **fails closed**; it never answers
from model memory and never claims a dollar edge. A clone of the private repository ships the **9
fail-closed tools + JSON manifests** (atlas cards, mechanism ledgers, refusal
rules all work bare); the private `data/` lake is gitignored, so the data-backed
tools honestly return `NO_DATA` until you build it — an honest `NO_DATA` is the
correct answer, not a failure.

**Connect in 5 min: [docs/MCP_QUICKSTART.md](MCP_QUICKSTART.md)** · per-tool reference: [docs/MCP_TOOLS.md](MCP_TOOLS.md) · deeper start: [docs/USE_WITH_CLAUDE.md](USE_WITH_CLAUDE.md) · reproduce the harness: [REPRODUCE.md](../REPRODUCE.md)

---

## Explore the whole system, link by link

**[docs/INDEX.md](INDEX.md) is the full map** -- every tracked document, by role and by funnel
stage, from the raw feeds through the models, the simulator, the calibration gates, execution, the
live repricer, and the self-improvement loop. It is deep on purpose.

- **New here?** -> [docs/INDEX.md](INDEX.md) (the map) and the [GLOSSARY](GLOSSARY.md)
  (CLV, leak-free, walk-forward, Shin devig, Brier, Kelly, ...)
- **Want the honest numbers first?** -> [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)
- **What's actually strong (in-game accuracy, calibration-only)?** -> [docs/IN_GAME_SHOWCASE.md](IN_GAME_SHOWCASE.md)
- **Want the guided demo path?** -> [docs/PRODUCT_DEMO.md](PRODUCT_DEMO.md)
- **How AI built it?** -> [docs/BUILT_WITH_CLAUDE.md](BUILT_WITH_CLAUDE.md)
- **Subsystem deep-dives** -> [DAEMONS](DAEMONS.md) - [PLATFORM_HARNESS](PLATFORM_HARNESS.md) -
  [PAPER_TRADING_STACK](PAPER_TRADING_STACK.md) - [INGEST_PIPELINES](INGEST_PIPELINES.md) -
  [DATA_DEPTH](DATA_DEPTH.md) - [ASK_SURFACES](ASK_SURFACES.md) -
  [SPORTS_COVERAGE](SPORTS_COVERAGE.md)

---

## What it predicts

| Sport      | Pregame market surface                               | Per-player props                          | In-game reprice            |
|------------|------------------------------------------------------|-------------------------------------------|----------------------------|
| NBA        | moneyline, total, spread/margin                      | pts/reb/ast/3pm/stl/blk + PRA + DD + SGP  | end of Q1 / Q2 / Q3        |
| MLB        | moneyline, run-line, total                           | K / hits / TB / walks / outs / ER ...     | after inning 3 / 5 / 7     |
| Club soccer| 1X2, O/U-2.5, BTTS, correct-score, Asian handicap    | shots / SOT / fouls / cards / saves ...   | half-time                  |
| World Cup  | 1X2 (neutral-site), O/U-2.5, BTTS, correct-score     | shots / SOT / fouls / fouls-drawn / saves | live minute-by-minute      |
| Tennis     | match-win, games O/U, sets, holds                    | (aces buildable; feed-gated)              | after set 1                |

Every output is a calibrated probability or a point forecast with dispersion -- never a
recommended wager. The buyer-facing CLI stamps `"edge_claimed": false` on every response.

**NBA 2025-26 season coverage.** `games.parquet` carries all 1,156 scheduled games of the
2025-26 season; per-player boxscores now cover the FULL season -- 74 games from the original
quarter-level cache plus 1,082 games backfilled from ESPN full-game summaries into the same
`quarter_box` cache the pipeline already reads (q0 = full-game totals, q1-q4 = real quarters,
zero downstream transform changes). The season's canonical shooter leaderboard claim is
produced and independently VERIFIED on this corpus.

**Ask it what kind of shooter someone is.** Not a ranking -- a ten-axis trait vector
(volume/efficiency/difficulty/gravity/context), each axis citing its own VERIFIED claim, never
combined into one score:

```bash
python -m scripts.platformkit.intel_query.ask "what kind of shooter is Stephen Curry"
# or directly:
python -m scripts.platformkit.intel_query.compose_profile "Luka Doncic"
```

**Ask how the paper book is doing.** Streamed off the live paper ledger (never whole-file
loaded), every answer paired with its channel's fail-closed greenlight verdict so a units figure
never appears without its gate status:

```bash
python -m scripts.platformkit.intel_query.paper_analytics "this week by channel"
python -m scripts.platformkit.intel_query.paper_analytics "settlement backlog"
```

---

## Wide in knowledge -- and it knows every little detail

**Breadth (wide).** Five domains share one interface and one validation gate. A keyless, free,
idempotent, leak-free backbone refreshes all five (~93 MB of as-of parquet) -- MLB StatsAPI
boxscores, ESPN rosters + athlete season splits, Sackmann tennis, football-data, prediction
markets (Kalshi / Polymarket), DFS prop feeds (Underdog / PrizePicks). The opportunity surface is
bounded by data breadth, not model breadth: one best-line / Shin-devig / EV / arbitrage core
covers *every* event the feeds return.

**The claims scale.** Every derived stat the brain answers from must pass an independent validator
that marks it `VERIFIED`, `MISMATCH`, or `UNVERIFIABLE`. Honest accounting (tracked tally
`scripts/platformkit/analytics_showcase/out/claims_corpus_meta.json`, regenerate with
`python -m scripts.platformkit.analytics_showcase.claims_corpus_meta`): **103,048 generated claim
rows** across 103 families under `data/cache/intel_claims/`; 99 families carry a `*_validation.json`
sidecar covering 101,865 rows, of which **101,864 are `VERIFIED`** (0 mismatch, 1 unverifiable).
`VERIFIED` means the stated number recomputes from its declared source file + formula -- a
provenance/arithmetic check, not a claim of predictive accuracy or edge (an earlier "101,089
VERIFIED" figure had no surviving artifact; see the evidence packet). A machine-readable **data census** inventories 67 derivable
families across NBA, MLB, soccer, soccer_intl, tennis, WNBA, NPB, KBO and cross-sport markets, and
ranks every still-`UNBUILT` one by `leverage_rank` into the queue the autoloop builds from.
Per-sport breakdown: [docs/SPORTS_COVERAGE.md](SPORTS_COVERAGE.md).

**Depth (every little detail).** Under each team number sits the individual-player layer:

- **Per-player projected distributions.** Not a point estimate -- a full count distribution per
  player per stat (per-exposure rate x expected exposure -> Poisson/Negative-Binomial), so it
  prices the *entire* alt-line ladder ("over 0.5 / 1.5 / 2.5 ... shots", "10 vs 30 points") and
  the joint structure behind a same-game parlay, not just one line.
- **A ~190-feature NBA prop stack** (rolling form, opponent defense, pace, rest/B2B, shot-zone
  tendencies, on/off, synergy play-type PPP, referee tendencies, schedule hardship, ...): 10 wired
  feature blocks plus 7 candidate blocks, each candidate carrying its recorded leak-free
  walk-forward SHIP/REJECT verdict (`docs/models/feature-inventory.md`).
- **44 "atlases"** (28 player + 16 team: usage role, pace fit, matchup splits, vs-scheme splits,
  rest/B2B splits, spacing gravity, clutch shape, foul-drawing, ...) -- a deep descriptive +
  correlation asset.
- **Playstyle archetypes, never people** -- striker / winger / holding-mid / keeper; power-hitter
  / contact-hitter / strikeout-pitcher; high-usage creator / 3-and-D wing / rim-runner;
  big-server / grinder / returner -- so the shrinkage prior knows what a *role* typically does.
- **A coherent possession Monte-Carlo simulator** whose teammate correlation EMERGES correct from
  a shared scoring pie (measured rho ~ -0.10 vs realized) instead of a hand-tuned matrix -- one
  ~3-4s GPU run prices the whole prop / combo / SGP surface coherently. This is the one thing a
  marginal prop model structurally cannot do.

---

## Player props + the edge hunt (honest)

The deepest, most actionable part of the brain is the **player-prop engine**, and it is where the
search for *genuine* edge concentrates -- precisely because that is where edge can plausibly
exist.

**The thesis (load-bearing).** Sharp mainline markets (moneyline / spread / total on liquid
sports) are efficient pregame: leak-free and out-of-sample, nothing beats the Shin-devigged close,
which is a few thousandths sharper on every row (the measured table is in
[the thesis section below](SYSTEM_TOUR_PART2.md#the-thesis-in-numbers-calibration--sharpness----never-a-dollar-edge)
and in [docs/MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md)). That is the expected
honest outcome, not a failure.

**In-game, the models trail the live market price where it was measured on paired ticks.** On MLB
the model is BEHIND the Kalshi price (Brier 0.2377 vs 0.2067 over 227 games, on a corpus that later
failed the project's join-integrity check; a cleaned re-run over 177 games gives +0.0170, 95% CI
[0.0083, 0.0254], still BEHIND; the re-run that gate G2 requires is still open); soccer has not been re-established. Separate checkpoint tests
against captured prices carry UNDERPOWERED / PROVISIONAL verdicts in both directions
([EVIDENCE.md](../EVIDENCE.md) sections B and C). Two things are explicitly **untested**: performance against instantly-updating live lines at real tick latency
(all comparisons use captured price series, not live execution), and forward paper
excess-vs-close, which at n=36 settled is NOT SIGNIFICANT (CI includes zero). The
pockets the project looks at are different in kind: **lazily-priced soft / DFS player props**, **live /
in-game lag**, **stale lines on slow books**, **prediction-market vs sportsbook divergence**, and
**correlated SGPs a coherent sim can price but a book misprices** -- and it *cuts* effort where it
has proven there is no edge.

**How a prop edge is found, end to end:** scrape the soft DFS / book line -> build the player's
full distribution from leak-free history (empirical-Bayes shrunk to the role archetype, blended
with a club-season prior) -> price every rung of the ladder -> compare to the offered line ->
rank by EV -- and then **label it by evidence tier and prove it before trusting it**:

- **HYPOTHESIS** -- a plausible mispricing, not yet measured (most candidates start here).
- **CALIBRATION-PROVEN** -- the model's P(over) is sharper than the line out-of-sample, leak-free
  (Brier-skill-score > 0). *Genuine, claimable.*
- **CLV-PROVEN** -- forward closing-line value accrues on paper at meaningful sample size. *The bar
  for real money -- and the only thing that ever justifies a dollar claim.*

A too-tight distribution would fabricate fake edges, so the brain calibrates dispersion (NB where
counts are over-dispersed), demotes any stat it has *measured* to be weak, and ranks proven-stat
edges above raw-EV blowups in unproven stats. The current state: in-game conditioning improves on
a static pregame prior in 4 of 4 sports, which is a different test from the tier above, and it
trails the live market price where that was measured (MLB; soccer has not been re-established).
Prop candidates are HYPOTHESES awaiting CLV. **Paper-only; no dollar edge is claimed anywhere.** That discipline is
the product -- an instrument that hunts edge *and* tells you, truthfully, which of its findings
are real.

---

The tour continues in [SYSTEM_TOUR_PART2.md](SYSTEM_TOUR_PART2.md): the intelligence layer, the loop, the numbers, running it,
the checks and the stack.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
