# CourtVision Intelligence Layer

> **Status:** private research files built 2026-06-02, text corrected 2026-12-30. No measured forecast gain comes from this layer. What you can open in public is in the first table below; the file list is in [INTELLIGENCE_INVENTORY.md](INTELLIGENCE_INVENTORY.md).

> **Funnel position:** this is **stage 2 (SIGNALS)** feeding the model stack, and it's also
> where **stage 6 (INTELLIGENCE)** writes back. See the full funnel in [../README.md](../README.md)
> and [../ARCHITECTURE.md](../ARCHITECTURE.md). Cross-links:
> [PUBLIC_EVIDENCE.md](PUBLIC_EVIDENCE.md) · [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

The intelligence layer sits between raw CV tracking and the prediction models. It is **151 artifact
files** (parquet + json) derived from broadcast-video tracking, NBA Stats API, and play-by-play
microstructure — the full artifact set on disk: 151 files, `data/intelligence/`, dated 2026-06-02.
It grew from an earlier core plus later additions (compound-signal hunts, CV sidecars,
daily-picks retros); that earlier subset is **not enumerable from disk**, so 151 is the only
count this page states. Every artifact answers a specific question the prediction stack
would otherwise have to guess at: *who is this player right now, what scheme is the opponent
imposing, how does this matchup behave, is the model confident here?*

Artifacts are gitignored (`data/intelligence/`) — regenerable from raw tracking + NBA Stats. This
doc is the public-facing **manifest**: what exists, what's in each file, how it plugs in. The
[10-section inventory](INTELLIGENCE_INVENTORY.md) documents the earliest-catalogued artifacts in full; later additions are
not yet individually catalogued, and no script reproduces the boundary between the two.

> **Local-only research layer — not part of the public clone.** The 151 artifact files live under
> `data/intelligence/` (gitignored) and are **absent from a fresh clone**; they are not rendered by
> the site and cannot be regenerated without the local raw-tracking + NBA-Stats corpus. What ships
> publicly is this manifest (schema + counts) plus the derived **summaries that appear on the
> evidence pages**. Treat every row count and scale figure below as a description of the local
> research corpus, not something the clone can reproduce on its own.

> **Status (2026-07-15):** 151 artifact files populated (counted on disk 2026-09-03; all 151 mtime 2026-06-02). Coverage is uneven — some layers (lineup
> chemistry, similarity index) span thousands of rows; others (officials player-sensitivity,
> absence-effects) are early and small. Per-artifact row counts are listed so maturity of each
> signal is legible at a glance.

> **Scale summary:** 291,625-pair matchup matrix · 690-node knowledge graph (660 player + 30 team)
> · 1,249 per-player dossiers (28 statistical categories, archetype-labeled) · 30 team scheme cards.
> See **[docs/PLAYER_INTELLIGENCE.md](PLAYER_INTELLIGENCE.md)** for the full showcase with real
> dossier examples (Jokić, SGA, Sam Hauser) and honest scope statement.

**On this page:** [What you can open today](#what-you-can-open-today) - [How it plugs into the prediction stack](#how-it-plugs-into-the-prediction-stack) - [The artifact classes (what each one is)](#the-artifact-classes-what-each-one-is) - [How an atlas section is built (leak-free)](#how-an-atlas-section-is-built-leak-free) - [The archetype & shrinkage-prior mechanism](#the-archetype--shrinkage-prior-mechanism) - [Layer inventory](#layer-inventory) - [Trait profiles + season claims (2026-07)](#trait-profiles--season-claims-2026-07) - [What's honest about this layer](#whats-honest-about-this-layer) - [How (and how little) it plugs into prediction today](#how-and-how-little-it-plugs-into-prediction-today) - [Limitations](#limitations) - [Reproducing](#reproducing)

---

## What you can open today

The 151 files are private and cover NBA only. These published files come from the wider project, in four sports, and
can be read on a public clone.

| What | How much | File |
|---|---:|---|
| NBA player cards | 482 | [atlas_nba_manifest.json](../scripts/platformkit/analytics_showcase/out/atlas_nba_manifest.json) |
| NBA team cards | 30 | [atlas_nba_teams_manifest.json](../scripts/platformkit/analytics_showcase/out/atlas_nba_teams_manifest.json) |
| MLB batter cards | 485 | [atlas_mlb_batters_manifest.json](../scripts/platformkit/analytics_showcase/out/atlas_mlb_batters_manifest.json) |
| MLB pitch cards | 61 | [atlas_mlb_pitch_manifest.json](../scripts/platformkit/analytics_showcase/out/atlas_mlb_pitch_manifest.json) |
| Soccer cards | 187 | [atlas_soccer_manifest.json](../scripts/platformkit/analytics_showcase/out/atlas_soccer_manifest.json) |
| Tennis cards | 278 | [atlas_tennis_manifest.json](../scripts/platformkit/analytics_showcase/out/atlas_tennis_manifest.json) |
| Calibration cards | 26 | [atlas_calibration_manifest.json](../scripts/platformkit/analytics_showcase/out/atlas_calibration_manifest.json) |
| Tested mechanisms, such as rest or travel | 287: 130 confirmed, 126 null, 31 not testable | [mechanism_ledger_export.json](../scripts/platformkit/analytics_showcase/out/mechanism_ledger_export.json) |
| Rejected or deferred signals | 628 rows, 68 distinct sport-and-signal pairs | [reject_graveyard.json](../scripts/platformkit/analytics_showcase/out/reject_graveyard.json) |
| Checked claims, totals only | 101,865 checked, 101,864 verified | [claims_corpus_meta.json](../scripts/platformkit/analytics_showcase/out/claims_corpus_meta.json) |

A confirmed mechanism is a pattern in past games. It is not a forecast gain and not a price comparison. A verified
claim means that a second program got the same number from the same source; it does not say the source is right. The
cards are easiest to read on [the analytics site](https://neeljshah.github.io/court-vision/analytics/).

---

## How it plugs into the prediction stack

```
Broadcast video ──► CV tracking ──► raw frame features
                                          │
NBA Stats API ──► gamelogs + boxscores ───┤
                                          │
PBP microstructure ───────────────────────┤
                                          ▼
                            ┌─────────────────────────┐
                            │   INTELLIGENCE LAYER    │  ← this doc
                            │  (151 artifact files)   │
                            └─────────────┬───────────┘
                                          │
       ┌──────────────────────────────────┼──────────────────────────────────┐
       ▼                                  ▼                                  ▼
  Prop models                     In-play winprob                    Selection filter
  (PTS/REB/AST/...)              (endQ1/Q2/Q3 LGB)                  (filters + Kelly)
```

These examples describe the wiring as designed, not a measured gain:

- **Prop model for tonight's LeBron PTS** → loads `current_form_profiles` (trend tag + driver),
  `matchup_deviations` (LeBron-vs-MIN delta), `per_player_confidence` (volatility-adjusted Kelly
  multiplier), `officials_player_sensitivity` (ref tightness sensitivity), `pace_adjusted_cv`
  (pace-normalized baseline).
- **In-play endQ3 winprob** → consumes `ingame_momentum` (H1 → H2 delta vector), `clutch_cv_split`
  (clutch elevators vs. shrinkers), `quarter_profiles` (per-quarter velocity baseline),
  `coaching_adjustments` (whether the trailing team is mid-adjustment).
- **Selection filter / sizing** → reads `cv_quality_per_game` (gate by tracking quality),
  `confidence_curves` (per-EV-decile reliability), `anomaly_log` (suppress candidates on players
  currently outside their baseline).
- **Possession simulation** → the player-level Monte Carlo (`src/sim/`) reads
  `data/cache/team_system/{player_rates, team_rates}` plus scheme / clutch / rest context tables
  as per-possession rate multipliers, so an intelligence finding propagates directly into simulated
  game outcomes and same-game-parlay joint pricing.

**The loop closes here.** The self-improving discovery loop (`src/loop/`) doesn't only *consume*
this layer — it *extends* it. One half writes new `signals/<name>.py` signals (each gated by
expanding WF + null-shuffle permutation + Benjamini-Hochberg FDR); the other half writes new `intel/*.py`
atlas sections back into the player profiles. Artifacts are added only after passing the gate, and
most candidates are correctly rejected.

**What it is good for:** describing players and teams. No forecast gain from it has been measured, before or
during a game. See [CEILING.md](CEILING.md) for the ceiling analysis.

> **Read this first.** No forecast improvement from basketball tracking features was demonstrated. Earlier text gave
> their importance as about zero; the file it cites says that no tracking data was present, which is not a reading
> of importance ([known limitations](KNOWN_LIMITATIONS.md#cv-signal-lift-in-production--shap--0)). The forecasts
> do not score better than the closing price. The single truth source for what may be claimed
> is [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md); the retracted figures it lists are never
> reprinted as current.

---

## The artifact classes (what each one *is*)

The catalogued artifacts cluster into a small number of *classes*, each answering a different question.
This taxonomy is the conceptual map under the 10-section inventory below.

| Artifact class | Question it answers | Representative artifacts | Persistence |
|---|---|---|---|
| **Identity / archetype** | *Who is this player, structurally?* | `player_fingerprints`, `player_archetype_definitions`, `similarity_matrix` | parquet vector + JSON dict |
| **Form / trend** | *Who are they right now (vs. baseline)?* | `current_form_profiles`, `rolling_trends`, `anomaly_log` | half-life-weighted parquet |
| **Matchup / scheme** | *What is the opponent imposing?* | `defensive_schemes`, `matchup_deviations`, `archetype_scheme_interactions` | per-team / per-pair parquet + t-stat JSON |
| **Lineup / chemistry** | *Who else is on the floor?* | `lineup_chemistry`, `pair_chemistry`, `bench_starter_split` | with-vs-without delta parquet |
| **Situational / contextual** | *What state is the game in?* | `clutch_cv_split`, `quarter_profiles`, `ingame_momentum` | per-bucket parquet |
| **Schedule / rest / officials** | *What surrounds the game?* | `rest_cv_impact`, `pace_adjusted_cv`, `officials_cv_impact` | per-condition parquet + ANOVA JSON |
| **Retrieval** | *What game is this most like?* | `game_similarity_index`, `game_neighbors` | k-NN neighbor lists |
| **Quality / calibration** | *How much should we trust this?* | `cv_quality_per_game`, `per_player_confidence`, `confidence_curves` | gate + decile-reliability tables |

Each artifact is one of three persisted shapes: a **vector** (PCA / k-best fingerprints), a
**conditional delta** (behavior under a condition minus the player's own baseline, with a
significance test), or a **reliability curve** (an EV/quality bucket mapped to a realized
outcome — the honesty layer). No artifact stores a raw future value; deltas and curves are
computed against history only.

---

## How an atlas section is built (leak-free)

As of 2026-07-23, the 48 deep atlas-section builders live under `intel/` (30 `player_*` + 18 `team_*`), and they all
subclass the single `AtlasSection` contract in `src/loop/atlas.py`. The contract is what makes the
"intelligence is leak-free" claim mechanical rather than aspirational:

```
intel/player_clutch_scoring.py        # one section = one slice of a dossier
    class PlayerClutchScoring(AtlasSection):
        name = "clutch_scoring"; entity = "player"
        build(entity_id, as_of)  ->  AtlasArtifact | None   # leak-safe, as-of-dated
        validate(artifact)       ->  bool                   # face-validity / range check
        cv_fields()              ->  {name: CVSlot}          # reserved null slots for CV branch
```

The leak-free guarantees, all enforced in code:

1. **As-of boundary.** `build(entity_id, as_of)` may only read rows with `game_date <= as_of`.
   In `player_clutch_scoring.py`, for example, the season-context and PBP sources are explicitly
   filtered (`rows[rows["game_date"] <= pd.Timestamp(as_of)]`) before any aggregate is taken.
2. **Sample-size -> confidence ladder.** `confidence_from_n(n)` maps coverage to a stamped level
   (`high` if n>=20, `med` if n>=5, else `low`); CV-derived fields are capped at `med` via
   `conf_cap`. `n` is the count of *real games observed* (e.g. `clutch_gp`), never the row count.
3. **DEFER over invent.** When a source parquet lacks a raw count, the sub-field is set to `None`
   and tagged `DEFER` with the reason and the script that would unblock it — the builder never
   fabricates a value. (Clutch `ft_rate` / `tov_under_pressure` are live DEFER examples.)
4. **Reserved CV slots.** `cv_fields()` returns named slots with `value=None`. The CV branch fills
   them later **without** a profile-factory rebuild; `validate()` *fails* if any CV slot is
   non-null at build time (CV must not leak into the descriptive substrate prematurely).
5. **Provenance stamp.** Every artifact carries `{source, n, confidence, as_of}`. Validation
   happens twice: the section's own cheap `validate()`, then the full leak / coverage / dedup gate
   in `src.loop.intel_validator`. Only artifacts that pass both are persisted (via
   `profile_factory_bridge.register_section` -> one disjoint parquet + one `sec_<name>` function).

New sections and new signals go through the same checks, and **most candidate signals are rejected** (see [signal-inventory.md](signal-inventory.md)).

---

## The archetype & shrinkage-prior mechanism

The identity class is built on an unsupervised **fingerprint -> archetype -> prior** pipeline:

1. **Fingerprint.** Each player's per-game tracking + box features are reduced to a low-dimensional
   vector (`player_fingerprints.parquet`, PCA; `player_fingerprints_kbest.parquet`, a k-best
   variant robust to missing CV games). The vector is the player's structural signature.
2. **Archetype assignment.** Fingerprints are clustered into the 12 labelled archetypes
   (*Playmaking Big*, *3&D Wing*, *Primary Initiator*, ...). Each player gets a label **plus a
   distance-from-centroid**, so "how prototypical" is itself a feature. `archetype_drift.parquet`
   flags players mid-transition between clusters.
3. **Shrinkage prior.** A thin-sample player (few games, or few CV games) is shrunk toward the
   **archetype centroid** rather than toward the league mean — a small-n player inherits the
   behavioral prior of players who play like them. The `confidence_from_n` ladder controls the
   shrinkage weight: `low`-confidence sections lean hardest on the archetype prior; `high`
   (n>=20) sections trust the player's own observed rates.

> **Selector discipline (gotcha).** Downstream consumers must select on **archetype *names* /
> player_id**, never on raw KMeans cluster IDs — cluster IDs are not stable across refits, so a
> filter keyed on a cluster index silently breaks on the next rebuild. The label dictionary
> (`player_archetype_definitions.json`) is the stable contract.

Scope: private development runs suggested better-ranked intervals for players with few games. There is no public
result file for that, so treat it as unconfirmed. No gain in point forecasts was measured.

---

## Layer inventory

The ten tables, one row per file with its row count, are in [INTELLIGENCE_INVENTORY.md](INTELLIGENCE_INVENTORY.md#layer-inventory).

---

## Trait profiles + season claims (2026-07)

How questions are answered from checked claims is in [INTELLIGENCE_INVENTORY.md](INTELLIGENCE_INVENTORY.md#trait-profiles--season-claims-2026-07).

---

## What's honest about this layer

- **The [row counts](INTELLIGENCE_INVENTORY.md#layer-inventory) show how full each table is.** Some layers (similarity 26K, shot-clock buckets 8.5K,
  lineup chemistry 6.1K) are mature. Others (absence-effects 5, officials player-sensitivity 0)
  are scaffolded but sparse — the framework exists; the signal isn't fully populated yet.
- **Significance is recorded where applicable** — `t_stat`, `p_value`, `p_value_adj` columns live
  in the parquets. Most signals are corrected; a few sub-100-row tables aren't significant on their
  own and only earn weight when stacked.
- **CV quality gating is real.** `cv_quality_per_game.parquet` (3,560 game-slots, as of the 2026-06-02 build) feeds the
  selection filter — a prediction on a game with `homography_valid_rate < 0.6` is
  downweighted regardless of model confidence.
- **The intelligence layer regenerates from raw tracking + NBA Stats.** Nothing here is
  hand-edited. Every signal is reproducible from a fresh `data/` snapshot of the private corpus.
- **No measured gain in the prop models.** The test that was to measure it did not run.

## How (and how little) it plugs into prediction today

A candid accounting of the wiring, end to end, so the gap between *plumbed* and *paying off* is legible:

| Path | Wired? | Measured effect today |
|---|---|---|
| Dossier fields -> prop model features (PTS/REB/AST/FG3M...) | Yes | Leak-free WF accuracy, not compared with a published benchmark; **point-accuracy lift attributable to the intelligence layer ~= 0** |
| CV behavioral features -> prop models | Yes (filled in for games without tracking) | Not measured: `cv_lift_report.json` records that no tracking data was present. The planned retrain did not run |
| Scheme / clutch / rest tables -> possession Monte Carlo rate multipliers | Yes | Structure checked (teammate-rho emerges ~= -0.10, as of the 2026-06-02 build; the number is not carried by a receipt file); **no SGP / totals dollar edge claimed** |
| `cv_quality_per_game` -> selection gate | Yes | Real: low-homography games are downweighted regardless of model confidence |
| Intelligence features -> vs. devigged closing line | Yes (graded) | **CLV ~= 0** — market efficient; the model matches or trails the close and does not beat it |
| During the game | Partial | Pregame ratings add 0.0091 Brier in NBA over the score alone ([re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)); **behind the live price** where that was measured (MLB) |

The one-line summary: the layer is a **fully-plumbed, leak-free scouting + correlation substrate**.
It helps describe players and teams and screens out poor data; it has **not** demonstrated
a predictive edge on the served model, and claims to the contrary are retracted in
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

## Limitations

1. **Officials player-sensitivity is empty (0 rows).** Per-player ref-tightness deltas aren't
   passing the significance gate yet — needs more games per ref crew.
2. **Absence-effects has 5 rows.** Star-out / beneficiary attribution only fires on very clean
   absence games; most are confounded by simultaneous injuries.
3. **Similarity index covers 1,214 player-games.** Earlier games + non-tracked games have no
   neighbors.
4. **Compound candidates (atlas A × atlas B) are 10 rows.** Combinatorial search is gated to
   high-prior pairs; broadening is queued.
5. **Several layers don't have a public R²/Brier number** because they're not standalone models —
   they're inputs to models. The validation surface is the downstream prop/winprob walk-forward.
6. **No forecast gain from tracking was shown.** The planned retrain on 80 games did not run, and basketball tracking
   has been paused since 2026-09-17.

## Reproducing

Builder modules live under `scripts/platformkit/intel_validation/` (60+ builder/validator modules);
per-layer scripts can be run individually. Required inputs:
`data/tracking/*` (CV tracking), `data/nba/*` (gamelogs),
`data/cache/inplay_pbp_microstructure.parquet` (microstructure).

Regeneration takes ~25 min on the dev box for the full artifact pass. The artifacts are kept
out of git both because they're large and because they encode the proprietary derivation; the
**schema and counts on this page are the public commitment**.

*Manifest last reviewed 2026-07-23. Underlying artifacts were last built 2026-06-02 (all 151 files
carry that mtime) and have not been regenerated since; the schema/counts above describe that local
build. This is a local-only research layer — not shipped in the public clone.*

**Siblings:** [PLAYER_INTELLIGENCE.md](PLAYER_INTELLIGENCE.md) (dossier showcase + scope) ·
[MEMORY_GRAPH.md](MEMORY_GRAPH.md) (person-free knowledge graph) ·
[signal-inventory.md](signal-inventory.md) (feature catalog + SHIP/REJECT verdicts) ·
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) · [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) ·
[full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
