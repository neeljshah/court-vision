# The platform: shared code plus one adapter per sport

> **Status (2026-12-30):** current for the design; results text corrected. Four sports run on one contract today. Most of
> the shared code still runs from private modules, and most `kernel/` packages are empty names.
>
> **Repository layout note.** The adapters, the engine and the data are private, so most commands do not run on a public
> clone. `kernel/` itself is public ([file by file](kernel/README.md)). What does run is in [REPRODUCE.md](../REPRODUCE.md).

**On this page:** [the idea](#the-thesis) - [architecture](#architecture-kernel--domainssport) -
[what a new sport must supply](#the-kerneladapter-contract-what-a-new-sport-must-implement) - [the parity grid](#the-parity-matrix-mechanism) -
[what exists](#current-state-four-sport-adapters) - [what the numbers say](#what-the-numbers-say) - [what comes next](#roadmap).
Module map, build program and data census: [PLATFORM_MODULES.md](PLATFORM_MODULES.md).

---

## The Thesis

The NBA system took months to build. Rebuilding the same machinery for each new sport would take months again. Most of the
hard work does not depend on the sport:

- splitting data by date, with checks that no later game reaches a forecast
- accepting a recalibration only when it helps on at least two independent data sets
- proposing, testing and mostly rejecting new signals
- simulating a game from step-by-step probabilities that the sport supplies
- removing the bookmaker's margin, logging forecasts, and scoring them on held-out games

The parts that do depend on the sport (data sources, types of event, statistics, markets) are thin adapters.

**What is built:** four sport adapters on one shared contract. In `kernel/`: the configuration, the conformance and
sample-set kit and the scoring metrics. **What is a placeholder:** the other `kernel/` packages (`loop`, `sim_framework`,
`calibration`, `decision`, `brain` and the rest) are one-line stubs, and the code they are meant to hold runs from private
modules.

---

## Architecture: `kernel/` + `domains/<sport>/`

```
+--------------------------------------------------------------------------+
|                          kernel/                                         |
|                   (sport-agnostic, reusable)                            |
|                                                                          |
|  loop/         Self-improving discovery loop                            |
|                  Proposer -> cheap screen -> walk-forward gate -> ship  |
|  sim/          Monte Carlo framework                                    |
|                  Parameterized by transition matrices; sport provides   |
|                  possession/event distributions, kernel runs the paths  |
|  validation/   Walk-forward CV, truncation-invariance tests,           |
|                  conformal/temperature calibration, multi-corpus accept |
|  decision/     Devig (Shin + others), calibration tracker, shadow log  |
|  brain/        Agent orchestration: Opus plans, Sonnet executes;       |
|                  hard ship gates at every layer                         |
|  api/          Shared endpoint scaffolding, auth, health, SSE          |
+--------------------------+-----------------------------------------------+
                           | consumes
       +-------------------+-------------------+-------------------+
       v                   v                   v                   v
+---------------+  +---------------+  +---------------+  +---------------+
| domains/      |  | domains/      |  | domains/      |  | domains/      |
| basketball_nba|  | mlb/          |  | soccer/       |  | tennis/       |
|               |  |               |  |               |  |               |
| predictor.py  |  | predictor.py  |  | predictor.py  |  | predictor.py  |
|  cohesive_read|  |  cohesive_read|  |  cohesive_read|  |  cohesive_read|
|  live_read    |  |  live_read    |  |  live_read    |  |  live_read    |
+---------------+  +---------------+  +---------------+  +---------------+
```

The `kernel/` box above is the target layout. Today `kernel/config`, `kernel/testing` and
`kernel/validation/proof_metrics.py` hold code; `loop`, `sim_framework`, `calibration`, `decision` and `brain` are
one-line package stubs, and most of the machinery they are reserved for still runs from private modules outside `kernel/`. There is
no `kernel/sim` or `kernel/api` package. File-by-file status: [kernel/README.md](kernel/README.md).

Each domain exposes a `predictor.py` with `cohesive_read` (pregame surface: `predict` / `to_jd`) and `live_read` (in-game repricer: `predict_live`). One win-prob per sport anchors the whole surface so the moneyline, the totals, and the in-game repricer stay mutually coherent.

### How "one win-prob anchors the whole surface" is realized

A single calibrated number per matchup is the spine; every other market is derived from it, never fit independently. The mechanism, traced through the tennis adapter (`domains/tennis/predictor.py`) as the cleanest reference:

```
   raw rating model           leak-free recalibration         the anchor
  (Elo / Poisson /     -->   (Platt / temperature /     -->   p(win)
   NegBinom / NNLS)           isotonic, per sport)            ONE number
                                                                  |
                          +---------------------+-----------------+-------------------+
                          v                     v                 v                   v
                   moneyline / 1X2        totals (O/U)      spreads / sets       SGP / props
                   = the anchor itself    serve/poss prob   bisected to the      joint samples
                                          bisected so the   same anchor          drawn from the
                                          MC engine's       (coherent margin)    SAME MC paths
                                          marginal == anchor
```

- The rating model emits a *raw* probability; a per-sport leak-free recalibrator (`fit_platt` / temperature / isotonic) maps it to the calibrated anchor (`domains/tennis/predictor.py:89-91, 116`).
- The Monte-Carlo / possession engine is then *bisected* so its match-win marginal equals the anchor (`serve_probs_from_winprob`, `domains/tennis/predictor.py:118-120`). Totals, set scores, and props fall out of the same paths, so they cannot disagree with the moneyline.
- `to_jd()` returns one `JointDistribution` (`kernel.sim_framework`) over the coherent outcome space; `prob_side_win()` on it reproduces the anchor up to Monte-Carlo noise (`domains/tennis/predictor.py:144-159`). Coherence is MC-approximate, not an analytic identity -- the docstring states this honestly.
- `predict_live()` re-prices the *same* anchor against realized state (race-to-N / inning / period repricer) and re-applies a leak-free in-game recalibrator (`domains/tennis/predictor.py:161-206`).

So an error in the win probability reaches every market derived from it, which also makes it easier to find.

### Kernel vs. Adapter Responsibility Split

| Concern | kernel/ | domains/<sport>/ |
|---|---|---|
| Walk-forward CV with leak guards | owns | -- |
| Conformal / temperature calibration, multi-corpus gate | owns | -- |
| Monte Carlo path simulation | parameterized framework | transition matrices, possession distributions |
| Signal-discovery loop | owns | feature generators |
| Devig / calibration / shadow log | owns | -- |
| Agent orchestration (planner/executor) | owns | -- |
| Pregame surface + in-game repricer interface | interface (`cohesive_read` / `live_read`) | sport implementation |
| Data ingestion | interface | connector implementation |
| Event taxonomy | interface | event definitions |
| Stat definitions (props) | interface | per-stat schema |
| Market structure (O/U lines, formats) | interface | book-specific adapter |
| CV pipeline (origin/NBA lineage) | -- | NBA-specific (broadcast video) |

### The kernel/adapter contract (what a NEW sport must implement)

A new sport plugs into three frozen seams. Nothing in `kernel/` changes; the adapter is the only new code. The contract is enforced mechanically -- not by convention -- by `kernel.testing.conformance.check_sport_context()` and the cross-sport parity matrix.

**Seam 1 -- `SportContext` (the runtime contract).** A domain supplies a `SportContext` (`kernel/config/context.py`) carrying nine typed sub-configs. `check_sport_context(ctx)` (`kernel/testing/conformance.py:40`) returns a list of human-readable violations; an empty list means conformant. Required pieces:

| Field | Type | Hard requirement (conformance check) |
|---|---|---|
| `stats` | `SportStatRegistry` | non-empty `target_names()`; `loop_targets` ends with `("minutes","total","winprob","usage","sigma")`; `priced_order() subset of target_names()`; non-empty `sport_id` |
| `clock` | `GameClockConfig` | `regulation_sec() > 0` unless `untimed=True` (tennis is untimed) |
| `roster` | `RosterConfig` | `on_field_count >= 1`; `roster_size >= on_field_count` |
| `game_state` | `GameStateConfig` | must expose `blowout_margin`, `clutch_margin`, `garbage_margin`, `final_margin_sigma`, `winprob_promotion_period`, ... |
| `entities` | `EntityRegistry` protocol | runtime-checkable; must implement the protocol methods |
| `pbp_mapper` | `PBPEventMapper` protocol | runtime-checkable |
| `league_client` | `LeagueClient` protocol | runtime-checkable |
| `atlas_schema` | `AtlasSchema` | present (empty sections allowed) |
| `court` / `speed` | `CourtConfig` / `SpeedConfig` or `None` | optional; type-checked if present |

**Seam 2 -- `feature_spec.py` (the train==inference contract).** A frozen `FeatureSpec` (`scripts/platformkit/feature_spec_core.py`) declares the base feature matrix as an ordered tuple of `FeatureField(name, source, default, cast, source2, op)`. `build_base_matrix(spec, df)` is the single derivation point, so the same columns are produced at train and at inference -- this closes the most expensive bug class (a feature wired at train that silently reads `0.0` at inference; see `improve/parity_check.py`). Tennis's full spec is five fields (`domains/tennis/feature_spec.py`): two `OP_DIFF` Elo diffs plus `best_of` / `rest_days_a` / `rest_days_b`.

**Seam 3 -- `ingest_manifest.py` (the provenance / leak contract).** An `IngestManifest` (`scripts/platformkit/ingest_manifest_core.py`) tags every corpus with a `leak_class` and a freshness SLA. The four classes are load-bearing for leak-safety:

- `LEAK_PRE_GAME` -- known before tip; safe as a pregame feature.
- `LEAK_IN_GAME` -- accrues during play; in-game conditioning only.
- `LEAK_POST_GAME` -- only known after the final whistle; settlement labels and training *targets*, never pregame features.
- `LEAK_REFERENCE` -- static reference (parks, surfaces, rosters).

The honesty anchor: a post-game box (e.g. tennis `match_stats`) is `LEAK_POST_GAME`, but the as-of features *derived* from it (`asof_features` / `asof_hold` / `asof_return`) are `LEAK_PRE_GAME` by construction, because `scripts.platformkit.asof_common` snapshots **before** updating (`domains/tennis/ingest_manifest.py`).

**The 9-step playbook** (codified in `scripts/platformkit/new_sport_scaffold.py`) to add a sport, e.g. NFL:

```
1. Ingest corpora to data/domains/<sport>/ (games, odds, ...).
2. python -m data_registry.inventory scan        # census sees non-empty corpora
3. python -m scripts.platformkit.new_sport_scaffold <sport> --write
4. Edit domains/<sport>/feature_spec.py fields to match the adapter base matrix.
5. Edit domains/<sport>/ingest_manifest.py sources + leak_class + SLA.
6. Add <sport> to scripts.platformkit.parity_matrix.SPORTS; run it -> all cells green.
7. Write a guarded real-adapter parity test (byte-equal base matrix).
8. Build a depth as-of builder via scripts.platformkit.asof_common; eval + gate it.
9. Record the honest gate verdict (REJECT / MATCH) in the reject ledger.
```

The scaffolder stamps valid-out-of-the-box `__init__` / `feature_spec` / `ingest_manifest` stubs (a toy rating-diff + rest field, a games + odds source); you then edit them to the real adapter and prove byte-equal parity. Steps 8-9 are where the honesty discipline lives: most new signals are expected to be rejected, and the rejection is recorded.

### The parity-matrix mechanism

`scripts/platformkit/parity_matrix.py` is one fail-closed green/red grid over `SPORTS x {census, manifest, feature_spec}`. It is pure-offline (imports only the domain decl modules + `data_registry`) and runs in under a few seconds with no torch and no app boot.

```
                 census          manifest        feature_spec
basketball_nba   green           green           green
mlb              green           green           green
soccer           green           green           green
soccer_intl      green           green           green
tennis           green           green           green
                 -------------------------------------------
PARITY: GREEN (0 red cells)
```

Each cell is computed independently (`parity_matrix.py:65-116`):
- **census** -- `scan_corpora` finds the sport's corpora and `check_drift` confirms none required is 0-row (RED on missing/empty).
- **manifest** -- `domains.<sport>.ingest_manifest` both validates structurally (`man.validate()`) AND every declared source exists + is non-empty in the live census (`man.validate_against_inventory(inv)`).
- **feature_spec** -- `domains.<sport>.feature_spec` loads, has a non-empty frozen catalog (`catalog_hash()`), and `build_base_matrix` produces exactly `n_features()` columns with matching names (structural parity; byte-equal-to-adapter parity is proven separately per-sport in `tests/platformkit/`).

The grid is **fail-closed with a tri-state**: a dimension a sport has *not built yet* is `n/a` (gray) and does NOT fail the gate; a dimension that is PRESENT-but-broken is `red` and DOES (`is_green()` returns True only if no resolvable cell is RED -- CLI exit 2 otherwise, `parity_matrix.py:131-163`). `soccer_intl` has since filled in the manifest/feature_spec seam (`domains/soccer_intl/ingest_manifest.py`, `domains/soccer_intl/feature_spec.py`, `domains/soccer_intl/predictor.py`) and is now green across all three cells like every other sport.

Two AST-only guards keep the seams honest at the import layer (`scripts/platformkit/check_import_contract.py`): **kernel purity** (`kernel/` may not import `src.*` / `domains.*` / `api.*` / `scripts.*`) and the **cross-adapter ban** (`domains/<a>/` may not import `domains/<b>/`). These never execute the inspected files.

---

## Current state: four sport adapters

`basketball_nba`, `mlb`, `soccer` and `tennis` are built and scored on real data. Each has:

- a forecast before the game (`cohesive_read` -> `predict` / `to_jd`)
- an update during the game (`live_read` -> `predict_live`)
- a place in the single command `scripts/platformkit/predict_matchup.py` (`cv-matchup`)
- private proof modules that score it ([PROOFS.md](PROOFS.md))

The commands are in [PREDICTOR_PLATFORM.md, section 7](PREDICTOR_PLATFORM.md#7-reproduce-it). They run in the private tree only.

---

## What the numbers say

**Before the game:**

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

**During the game:**

| Sport | When | Fixed pregame forecast | Score alone | Ratings and score | Games | Which run |
|---|---|---:|---:|---:|---:|---|
| NBA | end of Q1, Q2, Q3 | 0.219 | 0.172 | 0.163 | 1,313 | stricter re-run, 2026-09-04 |
| MLB | after innings 3, 5, 7 | 0.249 | 0.128 | 0.128 | 23,279 | stricter re-run, 2026-09-04 |
| Soccer, three-way result | half-time | 0.626 | - | 0.502 | - | first run only |
| Soccer, over/under 2.5 | half-time | 0.264 | - | 0.176 | - | first run only |
| Tennis (ATP) | after set 1 | 0.219 | - | 0.151 | - | first run only |

Brier score, lower is better. Knowing the score does most of the work: it accounts for about 84% of the NBA gain, and my
ratings then take off a further 0.0091 (NBA) and 0.00023 (MLB) ([re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)). The first published values, NBA
0.209 -> 0.159 and MLB 0.241 -> 0.126, did not reproduce.

**This is not a comparison with the market.** A live price already knows the score. On 177 cleaned MLB games my model
scored 0.1691 against the live price's 0.1522: worse by 0.0170 (95% interval 0.0083 to 0.0254)
([paired test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)). The cleaned soccer sample is too small for a verdict.

Whether the model adds anything once the live price is known is still open. The record behind every figure is the
[evidence packet](JOB_EVIDENCE_PACKET.md).

---
## What carries over between sports

- **Being well calibrated is the aim.** The probabilities should mean what they say. That is a smaller claim than scoring
  better than the close, which no model here did.
- **One good split proves little.** A change needs two independent data sets before it ships.
- **A smaller average error is not an advantage over a price.** The two are tested separately.
- **The same checks caught my own errors.** They led to the six withdrawn figures listed in the
  [evidence packet, section 4](JOB_EVIDENCE_PACKET.md).

---
## Where the modules are

The table of modules, the build program and the data census moved to [PLATFORM_MODULES.md](PLATFORM_MODULES.md).
### System intelligence map (machine-readable dataflow graph)

For "how does X work / what produces Y / what consumes Z" -- a curated,
disk-verified graph of writers/daemons/producers/stores/resolvers/webapp
routes and their `writes`/`reads`/`serves`/`registers` edges, built by
`scripts/platformkit/analytics_verify/system_map.py` into
`data/cache/analytics_verify/system_map.json` (gitignored, local-only). Query
it via the same fail-closed resolver contract as everything else in
[ANALYTICS_CONTRACT.md](ANALYTICS_CONTRACT.md):
`resolver_registry.resolve(query, category="system_map", node=<node_id>)`.
The graph never claims a node exists without a disk check --
`verified: true|false` on every node, `edge_claimed: false` always.

---

## Roadmap

- **Done:** four sports on one contract, each scored on held-out games.
- **Next for the results:** publish the corrected soccer run; repeat the live MLB comparison on the data split by game
  ([gate G2](GO_LIVE_GATES.md)); collect more NBA games.
- **Next for the code:** move the shared private modules into `kernel/` one at a time. The last published count, on
  2026-07-07, was 53 of 83 tasks done ([details](PLATFORM_MODULES.md)).
- **A new sport** is tested the same way: its adapter must pass the conformance check and the grid before any result is read.

---

## What this is not

No return, profit or score better than the market is claimed for any sport. The project began as an NBA video-tracking
pipeline; that pipeline has been paused since 2026-09-17, its audit accepted no game's positions, and no forecast gain from
it was shown. The newer tracking work is separate ([where each sport stands](TRACKING.md)).

*CourtVision is built by [Neel Shah](https://neelshahportfolio.netlify.app). Contact: [neeljshah22@gmail.com](mailto:neeljshah22@gmail.com)*

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
