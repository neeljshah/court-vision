# 09 - Data, Signals & Intelligence

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

> **Status (2026-12-30): a description of the private data layer, mid-2026; results updated.** Row counts are the ones
> recorded then and were not recounted. The model trails the devigged close on MLB moneyline and soccer O/U 2.5 (soccer
> provisional, [known limitations](../KNOWN_LIMITATIONS.md)) and cannot be separated from it on 372 NBA games. In-game conditioning improves a static
> forecast and is behind the live MLB price. Paper units only, no real money. The record for any number is
> [JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md); withdrawn figures are listed
> there and are not repeated here. What the public repository holds is in [the data page](../DATA.md) and
> [the intelligence manifest](../INTELLIGENCE.md).

This is the bottom of the funnel's input stack: **DATA -> SIGNALS -> INTELLIGENCE**.
It covers what we ingest per sport, the signal factory that turns raw data into
candidate features, the person-free intelligence graph, the earlier
computer-vision tracking pipeline, and -- most importantly -- the validation discipline that decides
which signals to keep. Most candidates are thrown
away. A rejection is a result: it says what did not hold up. It does not by itself show that the gate would pass a real signal.

---

## 1. The data we ingest (two tracks, four sports)

The data funnel has two independent tracks that merge at the feature layer.

```
Track 1: Broadcast video                  Track 2: Statistical / market data
  yt-dlp / archive.org / inbox              nba_api + BBRef + keyless odds feeds
        |                                          |
  fetcher.py (SHA256 store)                 src/data/ (TTL-cached JSON per source)
        |                                          |
  unified_pipeline.py                       feature_engineering.py
  (YOLO -> homography ->                            |
   Kalman+Hungarian -> OSNet                  +-----+ the two tracks JOIN here
   -> EasyOCR -> EventDetector)               |
        |                                     v
  data/tracking_data.csv  ----------->  Feature matrix -> prop models + win-prob
```

**Track 2 (statistical/market)** is the load-bearing one today. NBA: `nba_api`
gamelogs (622 players, 3 seasons), 221,866 shots, play-by-play for 3,627 games,
hustle / synergy / on-off / matchup tracking endpoints, plus Basketball-Reference
advanced stats -- all TTL-cached as JSON under `data/nba/`. The sport-blind
platform extends this **keyless-first** to four sports via per-sport adapters:

| Sport | Keyless source | What we get |
|---|---|---|
| `basketball_nba` | ESPN site API + `nba_api` | schedule+elo spine, moneyline, per-quarter linescores, box |
| `mlb` | MLB StatsAPI + ESPN + SBR | spine, moneyline, starting pitchers, park factor, gamelogs |
| `soccer` (EPL) | football-data.co.uk + ESPN | match spine, O/U 2.5, xG-proxy, club priors |
| `tennis` (ATP+WTA) | Sackmann archives + tennis-data + ESPN | match spine, moneylines, serve/return splits per surface |

No paid odds-API key is needed for the default slate. Prices come from ESPN
(republishing one book's line), Kalshi, and Polymarket. Every provider degrades
to an explicit `UNAVAILABLE` sentinel on failure -- **we never fabricate a price.**

**Track 1 (video)** -- see section 4 -- added position and behaviour features
on a consumer RTX 4060 (paused since 2026-09-17). They reach the model input table; no forecast lift from
them has been measured.

### Leak-free by construction

Every derived corpus (`asof_*` stems) is leak-free **by construction**, not by
after-the-fact filtering. The shared primitive `scripts/platformkit/asof_common.py`
uses a snapshot-before-update pattern: sort events chronologically, **snapshot**
each entity's prior-only state, then **update** state only *after* all snapshots in
that event. A debut row snapshots to `NaN` and a built-in assertion enforces
"debut => NaN", so no row can ever see its own current event. This is what makes a
full rebuild reproduce the exact pregame feature each entity would have seen --
walk-forward, truncation-invariant.

---

## 2. The signal factory

The features in `src/features/feature_engineering.py` (~69 across 7 classes: box-score,
derived, CV spatial/temporal/biomechanical, market microstructure, NLP) are the
*engineered* inputs. On top of that sits the **signal factory**: the recurring
loop's ARM-A enumerates **candidate signals** -- pure transforms of proof-validated
leak-free features plus >=2-column algebraic interactions -- inexhaustibly and with
no LLM required (`src/loop/discovery.py`). The factory's job is to propose; the gate's
job (section 5) is to decide. The catalog of verdicts lives in
[signal-inventory.md](../signal-inventory.md).

---

## 3. The person-free intelligence vault

Between raw tracking and the models sits a **151-file intelligence layer**
(~10 MB of parquet+json) that answers questions the models would otherwise guess:
*who is this player right now, what scheme is the opponent imposing, how confident
should we be here?* It clusters into identity/archetype, form/trend, matchup/scheme,
lineup/chemistry, situational, schedule/rest/officials, retrieval, and
quality/calibration classes. The full manifest with per-artifact row counts is
[INTELLIGENCE.md](../INTELLIGENCE.md).

On top of those artifacts is the **Obsidian knowledge graph**, and its defining
discipline is that it is **PERSON-FREE**:

```
vault/Sports/          <- multi-sport platform graph, PERSON-FREE by default
   _Hub.md             <- registry of all 4 sports
   _Signals_Hub.md     <- cross-sport REJECT/DEFER/SHIP tally
   Tennis/ Soccer/ MLB/ Basketball_NBA/
       Archetypes/  Playstyles/  Schemes/  ...   (NO individual athletes)
```

The graph models **playstyles, archetypes, schemes, and team compositions -- never
people.** (Not to be confused with the per-player dossiers in the private tree, which are a separate store.) Enforcement is mechanical, not aspirational: `graph_health._is_person_bearing()`
flags any note carrying `[[Players/...]]` links, `player_name:`/`display_name:`
frontmatter, or `## Roster`/`## Squad` headers, and two test suites
(`test_graph_invariants`, `test_generators_person_free`) guard the invariant on
every build. Named generators are gated OFF unless an explicit `--with-named` flag
is passed. Each NBA atlas section subclasses one `AtlasSection` contract that bakes
in leak-safety: `build(entity_id, as_of)` may only read rows with
`game_date <= as_of`, a sample-size -> confidence ladder stamps each fact, and the
builder **DEFERs rather than invents** when a source count is missing. The graph is a
descriptive scouting asset. No lift on the served predictor is claimed from it, and no
closing-line value has been read. (See
[MEMORY_GRAPH.md](../MEMORY_GRAPH.md).)

---

## 4. The earlier CV tracking pipeline

The earlier pipeline turned NBA broadcast video into player court
coordinates and behaviour features on a single consumer GPU. Its parts were a YOLOv8n ball detector I trained,
court homography from classical image processing (HSV masking -> HoughLinesP -> `getPerspectiveTransform`)
adapted to broadcast footage (inlier gating, EMA smoothing, replay/scene-cut
suspension), a 6D constant-velocity **Kalman filter** for motion plus the **Hungarian
algorithm** for frame-to-frame ID assignment, and appearance features. The production appearance model was a
colour histogram; an OSNet network reimplemented in PyTorch was also tried, with ImageNet weights rather
than weights trained to tell players apart.

**Status of the video pipeline (earlier basketball pipeline, paused since 2026-09-17; the newer football sample is in [FOOTBALL_TRACKING.md](../FOOTBALL_TRACKING.md)):** how many of the 10 players the detector finds is not established, and the tracker maintains
~5-6 stable slots per frame on the calibration clip -- reliable 10-player broadcast
tracking is *not yet demonstrated*. Re-ID wrote **252 distinct
NBA player IDs across 241 games** to a private table (`data/nba_ai.db` `cv_features`, 17,254 rows). That counts what was
written, not what was right: an early estimate put correct attribution at about 4% of players, with no published sample.
No ground-truth labels existed, so MOTA, IDF1 and positional error were **not benchmarked**. The private lift file says
`has_cv_data = false`, so the "SHAP ~0" quoted in earlier versions was not a measurement of these features.
A cost argument that stood here (about $0.48 per game, never re-measured, against paid tracking contracts) is withdrawn:
the contract prices had no source. (See [DATA.md](../DATA.md),
[KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md).)

---

## 5. The validation discipline

The rule is that a candidate signal clears these, **in order**:

```
candidate signal
   |
   1. Expanding walk-forward  (train on past, score on held-out future; per-fold
   |     leak guard asserts max_train_date < min_test_date)
   2. Null-shuffle permutation (real lift must beat the permuted-null, not just 0)
   3. Benjamini-Hochberg FDR  (controls false discovery across the whole sweep)
   4. >= 2 independent corpora (single-fold lifts are treated as artifacts)
   |
   v
  VERDICT:  REJECT | DEFER | VARIANCE_ONLY | SHIP(unverified candidate)
```

Backing primitives, all enforced in code:

- **Truncation-invariance leak test** (`tests/test_ingame_leak_free.py`): re-featurize
  a *truncated* event stream and assert past rows are byte-identical -- a feature at
  time T is the same with or without future events.
- **Per-fold leak guard** (`src/prediction/walk_forward_backtester.py`): asserts
  `max_train_date < min_test_date` every fold.
- **Multi-corpus calibration gate** (`scripts/validate_calibration_multicorpus.py`):
  a calibration ships only if it beats raw on **>= 2 independent OOS corpora**.
- **The ship gate built to refute** (`src/loop/gate.py`): expanding WF + permutation +
  ablation-vs-full + FDR. Most candidates correctly get rejected.

### What the gate actually found

- **Search across 4 sports and 6 corpora:** the calibrated model **is indistinguishable from the
  devigged close on NBA moneyline (underpowered, n=372) and TRAILS it on MLB moneyline and soccer
  O/U 2.5** (95% intervals exclude zero, 2026-09-24 recompute); totals/ATP also trail.
  The soccer row is provisional ([known limitations](../KNOWN_LIMITATIONS.md)).
  (`scripts/platformkit/edge_hunt_scoreboard.py`, `beat_the_close_scoreboard.py`.)
- **0 of 60 candidate signal classes shipped.** Some looked positive on the full sample and
  **changed sign** out of sample. Only verdicts were archived, so the family-wide test cannot be computed.
- **In-game conditioning improves a static forecast** (calibration, not money). [stricter re-run](../evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA Brier 0.2188 -> 0.1632 on
  1,313 games, MLB 0.2490 -> 0.1280 on 23,279, mostly from the score itself. The first published values
  (NBA 0.209 -> 0.159, MLB 0.241 -> 0.126) did not reproduce. Against the live price the model is
  behind: [cleaned MLB comparison](../evidence/harness/S541_gate_a0_rederive_2026-09-29.md), 0.1691 vs 0.1522 on 177 games.
- **Errors I found in my own work:** a 0.79-CV-vs-0.06-holdout overfit, corrected;
  a full-season walk-forward whose Brier pair was withdrawn 2026-09-14 because no artifact supports it;
  the separate MOV-Elo held-out test gives Brier 0.1735 vs 0.1666 for the Shin-devigged close
  (n=372, CI includes 0, underpowered), so the model does **not** beat the close.

## 6. What you can open today

| Question | Public file |
|---|---|
| Which candidates were tried, and what happened to them? | [signal-inventory.md](../signal-inventory.md), `scripts/platformkit/eval_gate/spa_catalog_report.txt` |
| What does the gate check, step by step? | `scripts/platformkit/eval_gate/README.md` |
| Which verdicts are on file per sport? | `domains/<sport>/knowledge/validation_ledger.jsonl` for NBA, MLB, soccer and tennis (291 rows in total; the saved export has 287, [why](../domains/README.md)) |
| Can I recompute one result? | `python -m scripts.platformkit.eval_gate.verify_public` recomputes the soccer row |
| How do the analytics claims work? | `scripts/platformkit/intel_validation/README.md` and the [analytics pages](../analytics/README.md) |

---

## Where to look in the repo

- `src/features/feature_engineering.py` -- the ~69-feature engineered surface
- `src/loop/discovery.py` -- LLM-free signal proposer (the signal factory)
- `src/loop/gate.py` -- the ship gate (WF + permutation + ablation + FDR)
- `scripts/platformkit/asof_common.py` -- leak-free as-of snapshot primitive
- `scripts/validate_calibration_multicorpus.py` -- multi-corpus calibration gate
- `src/prediction/walk_forward_backtester.py` -- per-fold leak guard
- `tests/test_ingame_leak_free.py` -- truncation-invariance leak test
- `scripts/platformkit/edge_hunt_scoreboard.py`, `beat_the_close_scoreboard.py`,
  `ingame_scoreboard.py` -- the market-efficiency / in-game scoreboards
- `intel/` (30 `player_*` + 18 `team_*`) and `src/loop/atlas.py` -- atlas-section builders
- `scripts/platformkit/atlas/build_all.py` -- person-free graph builder
- `src/tracking/{advanced_tracker,court_detector,osnet_reid,color_reid}.py`,
  `src/pipeline/unified_pipeline.py` -- the CV pipeline
- Docs: [DATA.md](../DATA.md) - [signal-inventory.md](../signal-inventory.md) -
  [INTELLIGENCE.md](../INTELLIGENCE.md) - [MEMORY_GRAPH.md](../MEMORY_GRAPH.md) -
  [KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md) -
  [JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md) (truth source)
