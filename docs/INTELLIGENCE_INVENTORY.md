# Intelligence layer: the file-by-file inventory and the claim query layer

> **Status:** reference page to [INTELLIGENCE.md](INTELLIGENCE.md). Row counts describe the private build of 2026-06-02; the query layer is described as of July 2026.

> **Repository layout note.** Files named here under `src/`, `api/`, `domains/`, `tests/`, `data/` and most of `scripts/` are in the private repository; reviewers can request read access.

## Layer inventory

### 1. Player identity & archetype — *who is this player*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `player_fingerprints.parquet` | 221 | PCA-reduced player vector + archetype assignment + distance from centroid |
| `player_fingerprints_kbest.parquet` | 230 | K-best feature variant of the fingerprint (more robust to missing features) |
| `player_archetype_definitions.json` | — | Archetype label dictionary (e.g. *Slashing Wing*, *Stretch Big*, *Rim-Runner*) |
| `player_atlas_viz.png` + `player_atlas_feature_list.json` | — | 2D atlas viz of all players + the features that defined each axis |
| `archetype_drift.parquet` + `archetype_drift_signals.json` | 128 | Players currently transitioning archetypes, with consistency scores |
| `similarity_matrix.parquet` | 26,335 | Pairwise Euclidean + cosine distance over all archetype-eligible players |
| `player_development.parquet` | 42 | YoY development tag (breakout, decline, stable) with delta score |
| `trade_profile_shifts.parquet` | 609 | Pre- vs post-trade tracking profile delta per trade event |

### 2. Form & trend — *who is this player right now*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `current_form_profiles.parquet` | 82 | Trend tag + max-z deviation + top driver feature, half-life-weighted |
| `rolling_trends.parquet` + `active_trend_signals.json` | 31 | Recent-vs-prior window comparison with trend direction |
| `form_vs_baseline_deltas.json` | — | Per-player deviation from career baseline, half-life 8 games |
| `breakout_signals.json` | — | Breakout candidates (positive) and decline candidates (negative) |
| `streak_signatures.parquet` + `streak_signatures_summary.json` + `streak_excluded_players.json` | 149 | Per-game streak state vs season average; excluded list = players whose streaks are noise |
| `anomaly_log.parquet` | 812 | Per-game anomalous performances with top-3 features driving the anomaly |

### 3. Matchup & scheme — *what is the opponent imposing*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `defensive_schemes.parquet` + `scheme_indicators.json` | 30 | Per-team dominant scheme tag + sub-scores (drop, paint protection, perimeter denial, pace control, iso force, closeout) |
| `position_scheme_interactions.parquet` + `position_scheme_signals.json` | 315 | Position × opponent-scheme stat deviation with t-stat + p-value |
| `archetype_scheme_interactions.parquet` + `archetype_scheme_advantages.json` | 108 | Archetype × scheme advantages — which archetypes feast vs. each scheme |
| `pos_vs_pos_matchups.parquet` + `pos_vs_pos_signals.json` | 84 | Position-vs-position matchup deviations |
| `matchup_deviations.parquet` | 581 | Per-player vs each opponent team — paint dwell delta, shot zone delta, z-scores |
| `opponent_imposed_profiles.json` | 30 teams | What each opponent does TO the player they face (vs. the player's baseline) |
| `coaching_adjustments.parquet` + `team_adjustment_tendencies.json` | 58 | Per-game H1→H2 adjustment score with top feature shifted (who adjusts at half) |

### 4. Lineup & chemistry — *who's on the floor*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `lineup_chemistry.parquet` + `lineup_signatures.json` | 6,123 + 1,595 lineups | Per-player tracking delta within each 5-man lineup vs. their own baseline |
| `pair_chemistry.parquet` + `pair_signatures.json` | 998 pairs | Per-2-man chemistry (with-vs-without partner) |
| `bench_starter_split.parquet` + `bench_starter_signatures.json` | 81 / 27 | Per-player starter-vs-bench feature delta with significance test |
| `absence_cv_impact.parquet` + `star_absence_effects.json` | 5 | Beneficiary effects when a star is out (early; sparse — see Limitations) |

### 5. Situational & contextual — *what state is the game in*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `clutch_cv_split.parquet` + `clutch_rankings.json` | 188 | Clutch-vs-non-clutch tracking delta — *elevators*, *shrinkers*, *neutrals* |
| `quarter_profiles.parquet` + `quarter_signatures.json` | 559 | Per-player per-quarter baseline velocity/usage |
| `shot_clock_buckets.parquet` + `shot_clock_player_profiles.json` | 8,514 | Per-player behavior by shot-clock bucket (early/mid/late) |
| `possession_type_profiles.parquet` + `possession_type_signatures.json` | 503 | Per-player behavior by possession type (transition, halfcourt, ATO, etc.) |
| `tipoff_predictability.parquet` + `tipoff_predictability_signals.json` | 45 | How much the opening minutes predict the full-game pattern |
| `sequential_patterns.parquet` + `sequential_signatures.json` | 144 | Rhythm/sequence features (vel after make vs. vel after miss, etc.) |
| `ingame_momentum.parquet` | 878 | Per-player H1 → H2 feature delta (momentum carry) |
| `h1_h2_projections.parquet` + `h2_projection_signals.json` | 497 | H2 projection from H1 state with clutch/closer multipliers |
| `compound_candidates.parquet` | 10 | Compound atlas-pair candidates (player + situation combinations with shift signal) |

### 6. Schedule, rest & officials — *what's happening around the game*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `rest_cv_impact.parquet` + `rest_cv_signatures.json` | 30 | Per-player rest-day / B2B impact on tracking features |
| `pace_adjusted_cv.parquet` + `pace_adjusted_rankings.json` | 121 | Pace-normalized per-player ranking |
| `dow_cv_profiles.parquet` + `dow_signals.json` | 25 | Day-of-week effects with ANOVA F + adjusted p |
| `time_of_day_cv.parquet` | 25 | Weekday vs. weekend tracking deltas |
| `officials_cv_impact.parquet` | 10 | League-level tight/mid/loose ref crew impact |
| `officials_player_sensitivity.parquet` | **0** | Per-player ref-sensitivity — placeholder; not yet populated (see Limitations) |
| `officials_signals.json` | — | Aggregated officiating signals + top ref-sensitive players |

### 7. Game similarity & retrieval — *what game is this most like*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `game_similarity_index.parquet` | 1,214 | Per-player-game top-5 neighbors (overall + same-player) for retrieval-augmented projection |
| `game_neighbors.json` | 505 keys | Game-ID → neighbor list lookup |
| `similar_neighbors.json` | — | Inverse index variant |

### 8. Quality, confidence & calibration — *how much should we trust this prediction*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `cv_quality_per_game.parquet` | 3,560 (as of the 2026-06-02 build) | Per-game CV quality (homography validity, jersey resolution, phantom-slot flag) — used to gate candidates |
| `cv_quality_confidence_curves.json` | — | Quality → confidence mapping; quality-adjusted Kelly multiplier |
| `per_player_confidence.parquet` | 112 | Per-player CV volatility + per-stat confidence multipliers |
| `confidence_curves.json` | — | EV decile → realized return curve (the calibration honesty check) |

### 9. AI chat surface — *how the LLM accesses the intelligence*

| Artifact | Rows | What it encodes |
|---|---:|---|
| `ai_chat_facts.json` | — | Pre-extracted facts (player + team) for grounded LLM responses |
| `ai_chat_index.json` | 14 indices | Topic → artifact routing index (player_profile, player_similarity, player_trend, etc.) |

### 10. Versioned validation outputs — *what's the current generation*

| Artifact | What it encodes |
|---|---|
| `v6_simulation_results.json` | V6 simulation run results |
| `v8_clean_subset_results.json` | V8 clean-subset validation |
| `v9_unified_results.json` | V9 unified results (latest generation) |
| `int_v8_results.json` | Intelligence-layer v8 decomposition |
| `c1_clean_backtest_results.json` | C1 clean baseline backtest with pre/post-fix comparison |
| `team_change_log.json` | Mid-season team-change events for trade-shift attribution |

---

## Trait profiles + season claims (2026-07)

A second generation of this layer sits on top of the artifacts above: instead of a fixed
parquet, `scripts/platformkit/intel_query/` answers questions live from **VERIFIED claims** --
each claim independently recomputed and checked by a separate validator before it is allowed to
answer anything. This is the "AI chat surface" (section 9 above) grown into a full query layer.
`scripts/platformkit/intel_query/` is in the private repository.

**Shooter trait VECTORS, never one re-weighted score.** `compose_profile.py` answers "what kind
of shooter is X" (routed automatically by `ask()`, see `ask.py`'s `_try_shooter_profile`) with a
per-axis vector -- volume, efficiency, difficulty, gravity, context -- each axis citing its own
VERIFIED claim, its own rank, and two percentiles (within the claim's full pool, and within the
NBA's own fg3m>=82 3P%-title qualification pool). Axes are **never** combined into a single score;
a declared, un-tuned band table (elite/high/mid/low) turns percentiles into a plain-language
`trait_line`. This is a deliberate design choice, not a missing feature: Luka Doncic is the
canonical case for why -- mediocre fg3_pct but extreme self-created shot difficulty, huge volume,
real gravity, all of which a single blended number would erase. Honest gaps are reported alongside
the built axes rather than papered over: `avg_shot_distance`/`deep3_share` has no 2024-25 per-shot
location parquet on disk, and true on/off `gravity` has no lineup on/off table yet (it cites the
modeled `gravity_score` atlas claim instead, labelled explicitly as a model, not a measurement --
see [DATA_DEPTH.md](DATA_DEPTH.md)'s keystone section for the plan to close that gap).

**The 2025-26 canonical shooter claim is now VERIFIED.** The naive-composite shooter leaderboard
(`nba_canonical_shooter_claims.py`) was season-parameterized and re-run for 2025-26 once
`domains/basketball_nba/ingest_espn_player_box.py` backfilled the season's full-game player box
gap (74 of 1,156 games missing from the `quarter_box` q0 cache) via ESPN. The resulting claim,
`nba_canonical_shooter_leaderboard_full_season_2025_26`, was checked and marked VERIFIED against 339 qualifiers
(games>=20, fga>=200) -- the same independent-recompute discipline as every other claim in this
layer, just extended to the current season for the first time.

**Claim stores + independent validator pattern.** Every claim family in this layer follows the
same shape: a producer module in `scripts/platformkit/intel_validation/` writes a `.jsonl` of
claims (ranking rows, formula, source files, caveats), and a separate validator
(`claims_validator.py`) independently recomputes each claim from the cited source parquet and
stamps a verdict -- `VERIFIED`, `MISMATCH`, or `UNVERIFIABLE`. `ask.py`'s
`load_verified_claims()` only ever surfaces claims with a `VERIFIED` verdict; a `MISMATCH` or
`UNVERIFIABLE` claim stays invisible to every downstream composer, never silently used. Composers
load through `pairs_for_claim_stores()` so a bare `load_verified_claims()` never whole-loads the
GB-scale bulk rate stores (`nba_player_box_rate.jsonl` alone is 1.3GB) -- that had caused an
out-of-memory error.

**The one-conclusion composer.** `compose_best.py` answers a genuinely different question --
"who is the *best* shooter, all factors weighed, ONE conclusion" -- via a declared, auditable
rule rather than a re-weighted blend: (1) an optional **domain filter** restricts the ranking pool
to a pre-declared external standard (the NBA's own 3P%-title qualification minimum, fg3m>=82 --
never a tuned threshold); (2) the **primary axis** is selected by a pre-registered predictive-
validity gate verdict read live from disk, so if the gate ever flips, the composer follows it,
never a baked-in "naive wins"; (3) **attribution axes** annotate the primary axis's #1 player with
other VERIFIED claims' rank/value for that same player, purely as context, never overriding the
primary axis; (4) **honest disagreement** is surfaced explicitly whenever an attribution axis's
own #1 differs from the primary axis's #1, with the gate citation explaining why the primary axis
still wins. This is the composer pattern this layer standardizes on for any "one answer, not a
ranking" question: an absurd-looking conclusion gets a domain fix (a filter, a different primary
axis), never silent re-weighting until the number looks right.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
