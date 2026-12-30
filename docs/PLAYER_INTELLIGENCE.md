# Player & Team Intelligence Layer

> **Status (2026-12-30):** a description of the player and team profiles as built in mid-2026. The example profiles below
> are snapshots from then, not current season figures. The builders and the data are private; the public site shows
> [player and team cards](https://neeljshah.github.io/court-vision/analytics/players/).

The project keeps **1,249 player profiles** and **30 team profiles** (called dossiers and scheme cards below). They are
built from NBA box scores and play-by-play and from play-type data. A few fields came from the earlier video pipeline,
which has been paused since 2026-09-17 ([TRACKING.md](TRACKING.md)). A rebuild from the same inputs gives the same profile.

> **What it is good for:** describing players. **What it has not shown:** a better forecast. No gain in prop accuracy was
> traced to the profiles, and none of the 60 candidate signal classes tested in the project shipped. A player projection
> head that updates during a game lowered the errors at the end of Q3 in an offline check. The
> game simulation does not hold up as a win forecast: in a three-game Finals replay its Brier score was 0.34 to 0.40,
> worse than a coin flip ([packet section 3](JOB_EVIDENCE_PACKET.md)).

**On this page:** [what a profile contains](#what-a-player-dossier-contains) - [how it is built](#the-section-builders-how-a-dossier-is-assembled-leak-free) -
[three examples](#three-dossier-examples) - [a team card](#team-scheme-card-example--denver-nuggets-den) - [scale](#scale-and-coverage) -
[effect on forecasts](#how-a-dossier-reaches-a-prediction-and-how-little-it-currently-moves-it) - [limits](#honest-scope)

---

## What a player dossier contains

Each player note captures up to 28 statistical categories:

| Section | What it measures |
|---------|-----------------|
| **Scheme & Role** | Usage rate, AST%, PIE, on/off net diff, PnR handler / roll-man / ISO / post-up frequency |
| **Scoring** | Shot zone distribution (paint / 3PT / mid / FT), unassisted rate, drives/game, catch-and-shoot eFG, transition vs. halfcourt split |
| **Playmaking** | Passes made, potential assists, AST pts created, AST:TOV ratio, PnR possession fraction |
| **Rebounding** | Total / OREB / DREB rates, OREB:DREB ratio, box-outs |
| **Defense** | FG% allowed at matchup, blocks, early foul trouble rate, foul-out risk, FT generation |
| **Situational** | Clutch scoring (pts/36 in clutch situations), quarter shape (Q4 vs. early ratio), plus-minus |
| **Strengths / Weaknesses** | Auto-derived from percentile ranks across all sections |
| **CV behavioral** | Folded in from `data/intelligence/` — defender distance profiles, fatigue trajectory, shot quality index (where CV games are available) |

Data completeness score: median 0.82 across all 1,249 players (24/28 sections populated). Players with fewer than 3 real CV games have weaker CV sections; the NBA Stats sections are complete for all active rosters.

---

## The section builders (how a dossier is assembled, leak-free)

A dossier is not one monolithic file — it is the merge of many independent **atlas sections**, each
built by one module under `intel/` and each stamped with its own provenance and confidence. There
are **48 section builders today: 30 `player_*` + 18 `team_*`**. A sample of the player sections:

| Section module | Dossier slice it populates |
|---|---|
| `player_scoring_creation.py` | unassisted rate, self-creation rank, drives, shot-zone mix |
| `player_clutch_scoring.py` | last-5-min / <=5-pt scoring efficiency, volume, +/- |
| `player_playmaking_network.py` | passes made, potential assists, AST pts created, AST:TOV |
| `player_rebounding_profile.py` | OREB/DREB rates, box-outs, OREB:DREB ratio |
| `player_pick_and_roll_profile.py` | PnR handler / roll-man frequency + PPP |
| `player_vs_scheme_splits.py` | stat deltas faced vs each defensive scheme |
| `player_quarter_shape_fatigue.py` | per-quarter velocity / usage shape |
| `player_rest_b2b_splits.py` | rest-day and back-to-back behavioral deltas |
| `player_archetype_classification.py` | fingerprint -> archetype label + distance-from-centroid |
| `team_defensive_scheme.py` | dominant scheme tag + drop/paint/perimeter sub-scores |
| `team_lineup_synergy.py` | 5-man unit with-vs-without deltas |
| `team_matchup_adjustments.py` | H1->H2 adjustment score + top feature shifted |

Every one of the 48 subclasses the single `AtlasSection` contract in `src/loop/atlas.py` and obeys
the same leak-free discipline:

1. **As-of-dated build.** `build(entity_id, as_of)` reads only rows with `game_date <= as_of`
   (explicit timestamp filter in each builder). A dossier "as of January 12" never sees January 13.
2. **Confidence ladder, by real games observed.** `confidence_from_n(n)` -> `high` (n>=20) /
   `med` (n>=5) / `low`; CV-derived fields are capped at `med`. `n` counts *games the player was
   actually observed in that situation* (e.g. clutch games), never parquet row counts.
3. **DEFER, never invent.** A sub-field with no source becomes `None` + a `DEFER` note naming the
   script that would unblock it. The 0.82 median completeness reflects honest DEFERs, not gaps
   filled with guesses.
4. **Reserved CV slots.** `cv_fields()` declares named `value=None` slots the CV branch fills later;
   `validate()` *rejects* the artifact if a CV slot is already populated at build time.
5. **Two-stage validation + single-writer persist.** The section's own `validate()` (range /
   schema / monotonicity) runs first, then the full leak / coverage / dedup gate in
   `src.loop.intel_validator`; survivors persist via `profile_factory_bridge` as one disjoint
   parquet + one `sec_<name>` function (never a factory rebuild). Re-runs are idempotent.

These rules are how the builders are meant to keep later games out of a profile. They are design rules; I have no public
run that checks all 48 builders.

---

## Three dossier examples

### Nikola Jokić — Playmaking Big (DEN, DROP COVERAGE scheme)

The dossier encodes what makes Jokić structurally different from other bigs:

```
Archetype:  Playmaking Big
Usage rate: 27.8%  (96th percentile)
AST %:      39.9%  (99.6th percentile — highest in the system)
PIE mean:   21.0%  (97.6th percentile)
On/off net diff: +20.5

Scheme usage:
  Post-up freq: 22.5%  (96.7th pct)     Post-up PPP: 1.13  (elite)
  PnR handler:   8.5%                    PnR roll:   11.4%
  ISO freq:      6.7%

Scoring:
  Paint share: 56.8%  |  3PT share: 20.0%  |  FT share: 17.4%
  Unassisted 2PM: 34.7%  (post-up creator, not isolation ball-handler)
  Drives/game: 4.9    AST pts created/game: 28.2  (100th pct)

Playmaking:
  Passes made/game: 73   Potential AST: 17.6   AST:TOV: 3.71 (99.7th pct)
```

**How this plugs into the prediction stack:** When the model prices Jokić's AST line, it reads his AST% percentile rank (99.6), his PnR handler fraction, and the DEN team scheme card (DROP COVERAGE — opponents drop the big, reducing pick-and-roll options that would otherwise inflate assist opportunities). The matchup deviation artifact then adjusts for tonight's opponent specifically.

---

### Shai Gilgeous-Alexander — Primary Initiator / Lead Guard (OKC, DROP COVERAGE scheme)

```
Archetype:  Primary Initiator / Lead Guard
Usage rate: 32.5%  (99.6th percentile — league-high tier)
AST %:      28.0%  (95.3rd percentile)
PIE mean:   18.9%  (94.4th percentile)
On/off net diff: +12.1

Scheme usage:
  PnR handler: 36.0%   ISO freq: 28.0%   Post-up: 4.3%
  Post-up PPP: 1.16    Creator role: primary_creator

Scoring:
  Paint share: 42.1%  |  3PT share: 19.7%  |  FT share: 24.2%
  Unassisted 2PM: 78.8%   Unassisted 3PM: 65.0%   (pure self-creator)
  Drives/game: 20.6   Self-creation rank: 98.6th pct
  FTA/game: 9.23  (elite FT-generation, highest-leverage line for models)

Playmaking:
  AST:TOV: 2.84 (97.6th pct)   AST pts created: 17.5/game (97.5th pct)
```

**What stands out:** FT share is 24.2% of all points — the highest in this archetype. When modeling his PTS line, FTA/game variance is the dominant source of game-to-game spread, not field goal volatility. The dossier encodes this explicitly so the model can weight accordingly.

---

### Sam Hauser — 3&D Wing (BOS, DROP COVERAGE scheme)

```
Archetype:  3&D Wing  (secondary: Floor Spacer)
Usage rate: 13.9%  (26th percentile — off-ball role)
Creator role: spot_up
On/off net diff: +1.7

Scheme usage:
  PnR handler: 4.9%   PnR roll: 7.8%   (almost never primary creator)

Scoring:
  3PT share: 82.3%   Paint share: 10.2%   FT share: 1.8%
  Unassisted 3PM: 4.8%   (catch-and-shoot, not pull-up)
  Drives/game: 0.9   Catch-shoot eFG: 60.6%  (81.6th pct)

Rebounding: Total reb rate: 7.4%  (46.8th pct — limited role)
```

**What stands out:** Hauser's 3PT share (82.3%) is the structural key. His line is almost entirely 3PT volume × efficiency, with near-zero variance from paint scoring or FTs. The model reads catch_and_shoot archetype + BOS tempo tag (DROP COVERAGE = space for shooters off movement) and sizes the 3PT-dependent models accordingly.

---

## Team scheme card example — Denver Nuggets (DEN)

```
Dominant scheme: DROP COVERAGE
All tags: DROP COVERAGE | HELP DEFENSE
Confidence: med

Defensive intensity z-scores (5-game window):
  Contested Shot Rate:        -0.184  (season avg: +0.521)
  Avg Defender Distance:      +0.482  (give perimeter space)
  Paint Attempts Allowed %:   -0.559  (deny paint)
  Pace Imposed:               +0.718  (force slower pace)
  Catch-and-Shoot Allowed %:  -0.264
  Composite Intensity:        +0.070  |  League rank: 18/30

Offensive profile:
  Tempo z: +0.707  (above average pace)
  Spacing z: -0.656  (tight spacing — heavy post usage)
  Composite: +0.026  → "average tempo, balanced"

Comparable teams by defensive intensity: IND, PHX, GSW
Comparable teams by tempo/spacing: CLE, MIN, ATL

Matchup notes: Big stays paint-side; opponents see clean mid-range
and high paint dwell share (z=+0.73 vs league avg).
```

**How the scheme card feeds predictions:** When a player faces DEN, the model reads: DROP COVERAGE → guards get perimeter space → boost catch-and-shoot probability for movement shooters; low contested-shot rate → eFG uplift for open-look archetypes; high paint dwell allowed → paint scorers see below-average resistance. This is the `defensive_schemes.parquet` + `archetype_scheme_interactions.parquet` combination.

---

## Scale and coverage

| Item | Count |
|------|-------|
| Player dossiers (all archetypes, full NBA) | **1,249** |
| Team scheme cards | **30** |
| Players with ≥3 real CV games (dense tier) | **62** (of 152 total in `cv_quality_per_game.parquet`) |
| Statistical categories per dossier | up to 28 |
| Intelligence-layer artifact files on disk | **151** (see [INTELLIGENCE.md](INTELLIGENCE.md)) |
| Archetype labels | 12 in the fingerprint file ([INTELLIGENCE.md](INTELLIGENCE.md)); an earlier count here gave 4 |
| Defensive scheme tags | 9 (Drop Coverage, Switch Heavy, Help Defense, Paint-First Defense, Pace Control, Balanced, Iso Force, Active Closeouts, Perimeter Denial) |

---

## How a dossier reaches a prediction (and how little it currently moves it)

| Stage | What the dossier contributes | Measured effect |
|---|---|---|
| Feature assembly | Archetype label, scheme tags, percentile ranks, situational splits become model feature inputs | Read by the prop stack as inputs |
| Thin-sample shrinkage | Low-confidence sections are shrunk toward the **archetype centroid**, not the league mean | Sharper, better-ranked intervals on small-n players (calibration) |
| Prop point prediction | Feeds PTS/REB/AST/FG3M models | Leak-free WF accuracy, not compared with a published benchmark; **lift attributable to intelligence ~= 0** |
| Fields from the earlier video pipeline | Defender distance, spacing and fatigue, where a tracked game exists | **No gain shown.** An earlier "SHAP ~= 0" here is not a reading: the private file it cites held no tracking data. The retrain never ran, and the pipeline is paused |
| Possession sim | Scheme / clutch / rest tables become per-possession rate multipliers | Structure validated; **no dollar edge claimed** |
| Against the closing price | The pregame models as a whole | No model scored better than the close. An earlier "CLV ~= 0" here came from a private June 2026 run with no public row-level file; no live reading exists ([packet section 5](JOB_EVIDENCE_PACKET.md)) |

In one line: the profiles make a forecast easier to explain, and they steady the intervals for players with few games.
They have **not** been shown to make the forecasts more accurate, on their own or against the market.

## Honest scope

**What this is:** A descriptive intelligence substrate — structured profiles that encode player-level behavioral patterns deterministically from public data. It feeds the prop models and in-play projection heads as feature inputs, not as standalone predictions.

**What was measured:** the pregame prop models read these profiles as inputs. On the last 20,354 player-games by date their mean absolute errors were PTS 4.83, REB 1.92, AST 1.39 and FG3M 0.89 (re-measured 2026-07-20). A separate walk-forward run gave 4.58, 1.90, 1.34 and 0.88. Neither was compared with a market price. An earlier assists claim ("+4 to 5%") was withdrawn on 2026-07-21 because it reversed in the playoffs. The effect of a single profile field cannot be separated cleanly at this scale. *(An earlier "+18.38% ROI" attribution here was a grading artifact, retracted: see [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).)*

**During the game:** the only public table covers player projections at the end of Q3 over 550 past games ([ML_MODELS.md](ML_MODELS.md)). Errors fell by 47% to 55%, mostly because three quarters had already been played; the gain over simply carrying the first three quarters forward was about 26%. This page also said that the per-player pattern (quarter shape, clutch split, fatigue) helps after the first and second quarter and not reliably later. I found no public result file for that. No live closing-line reading existed as of 2026-10-23, the last published summary.

**What's not here yet:** Officials per-player sensitivity (0 rows — significance gate not passed), absence-effect beneficiaries (5 rows — confounded by simultaneous injuries), compound signal candidates (10 rows — broadening queued). Row counts per artifact are documented in [INTELLIGENCE.md](INTELLIGENCE.md) so gaps are legible at a glance.

---

## Regenerating

```bash
# Full player dossier rebuild
python scripts/build_player_cv_profiles.py

# Full team scheme card rebuild  
python scripts/build_officials_per_team_date.py  # includes scheme builder

# Intelligence layer (151 files) -- run each section builder under intel/
# (no single build_all.py entrypoint exists; see INTELLIGENCE.md for the per-artifact build list)
```

Data inputs required: `data/tracking/*` (CV tracking), `data/nba/*` (gamelogs), `data/cache/profiles/PLAYER_REPORTS.json`, `data/cache/profiles/TEAM_REPORTS.json`.

The per-player vault notes (1,249 `.md` files) are gitignored -- regenerable from `PLAYER_REPORTS.json`. The full browsable index (grouped by team and by archetype, `vault/Intelligence/Players_Index.md`) lives in the local Obsidian vault, not the public clone.

**Siblings:** [INTELLIGENCE.md](INTELLIGENCE.md) (151-file manifest + build mechanism) ·
[MEMORY_GRAPH.md](MEMORY_GRAPH.md) (the person-free knowledge graph) ·
[signal-inventory.md](signal-inventory.md) (feature catalog + SHIP/REJECT verdicts) ·
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) · [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) ·
[full doc map](INDEX.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
