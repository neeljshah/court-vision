# `scripts/platformkit/` — the platform toolkit

> **Status (2026-12-30): a map of the private toolkit, mid-2026, plus an up-to-date list of what is public.** The private tools were
> not run again for this page.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

`scripts/platformkit/` is a large collection of CLIs and libraries that sits alongside the
sport-blind `kernel/` (see [../kernel/README.md](../kernel/README.md)) and the per-sport
`domains/<sport>/` adapters. Where `kernel/` is (mostly still-reserved) shared *machinery*,
`platformkit` is where that machinery's actual working implementations, gates, ledgers, and
proof harnesses live *today* — much of what `../PLATFORM.md`'s target-state diagram attributes to
`kernel/` is, as of this writing, implemented here instead (cross-referenced in
[../kernel/README.md](../kernel/README.md)).

## What is public

The public repository holds five folders and a few single files of this toolkit:

| Public folder | Files in Git | What it is | Start here |
|---|---|---|---|
| `analytics_showcase/` | 219 | saved results and the scripts that check them | [README](../../scripts/platformkit/analytics_showcase/README.md) |
| `eval_gate/` | 216 | scoring, walk-forward splits, devig, the claim check, dated test records | [README](../../scripts/platformkit/eval_gate/README.md) |
| `intel_validation/` | 167 | builders of player and team claims, and the code that recomputes them | [README](../../scripts/platformkit/intel_validation/README.md) |
| `benchmarks/` | 21 | model-versus-market comparisons, with saved outputs | [README](../../scripts/platformkit/benchmarks/README.md) |
| `execution/` | 12 | fees, paper quotes, an order state machine, a mock exchange | [folder](../../scripts/platformkit/execution/) |

Single files: `check_ingame_join_integrity.py`, `clv_ledger.py`, `clv_ledger_dedup.py`, `clv_ledger_io.py` (with its test) and
`reject_ledger.py`. The file counts are `git ls-files` on 2026-12-30, before the README files linked above were added.
Everything below describes the private toolkit.

---

## The seam contract (documented in depth elsewhere)

Five top-level files implement the three-seam contract a new sport's adapter must satisfy — the
full narrative is in [../PLATFORM.md](../PLATFORM.md); here's the one-line summary of each:

| File | Role |
|---|---|
| `feature_spec_core.py` | `FeatureSpec` / `FeatureField` / `build_base_matrix()` — the frozen train==inference feature contract every domain's `feature_spec.py` implements |
| `ingest_manifest_core.py` | `IngestManifest` + the 4 leak-class constants (`LEAK_PRE_GAME` / `LEAK_IN_GAME` / `LEAK_POST_GAME` / `LEAK_REFERENCE`) + freshness SLA |
| `parity_matrix.py` | The fail-closed green/red grid over `SPORTS x {census, manifest, feature_spec}`; CLI exit 2 on any red cell |
| `new_sport_scaffold.py` | Codegen that stamps the three seam stubs for a new sport (the 9-step playbook) |
| `check_import_contract.py` | AST-only kernel-purity + cross-adapter-import-ban guard |

---

## Major subsystems

Grouped by what they do:

| Area | Subdirectory / files | One-line purpose |
|---|---|---|
| Cost / economics | `econ/`, `cost_ledger.py` | Per-venue transaction-cost model (fees as probability thresholds) + after-cost scoreboards |
| Nightly channel check ("greenlight") | `econ/edge_greenlight.py`, `greenlight_criteria.py`, `greenlight_trust_honesty.py` | Read-only nightly report; a channel is GREEN only if 7 fixed criteria pass on both halves of a date-parity split. A GREEN notifies a person; it never places a bet or flips a flag. It is a filter for further review, not a finding that a channel has an advantage |
| Paper grading | `grade_paper*.py`, `paper/` | Settles paper bets, resolves closing lines with an honest fallback ladder, computes units-only scoreboards |
| CLV ledger | `clv_ledger.py` + 13 `clv_ledger_*.py` | Append-only, status-keyed dedup, fail-closed honesty checks, units-only write rail |
| Venue history | `venue_history/` | Historical Kalshi/Polymarket price-series backfill + coverage census |
| Atlas / intelligence | `atlas/` | Builds the Obsidian-vault intelligence artifacts (person-free by default) |
| Autoloop | `autoloop/` | Schedules the recalibration loop; no language model involved |
| Eval gate | `eval_gate/` | The offline, <60s golden-fixture ship/reject harness every change is judged against (walk-forward, DM-test) |
| Answers / intel query | `answers/`, `intel_query/` | Natural-language query surface; dispatches by question type, answers only from claims whose arithmetic was recomputed, REFUSES edge-language questions |
| Proof modules | `proof_common/`, `proof_<sport>/` | Out-of-sample test harness in four levels, with one set of functions per sport |
| Execution | `execution/` | Order-book replay and fill-quality measurement. An order state machine exists and runs against a mock exchange; **no client that can place a real order is connected** |
| Predict matchup CLI | `predict_matchup.py` | One command for one matchup: pregame + in-game JSON for any sport in one call |
| Health monitors | `sla/`, `selfheal/`, `ops_sentinel/` | Advisory-only; none has restart or money authority |
| Retention | `retention/` | Verified consolidation of daily archives into monthly parquet (never deletes without a row-count + hash check) |
| Signal candidates | `weights/`, `l4/`, `combo/`, `market_coverage/` | Pre-registered, gated signal-discovery experiments — proposal only, never auto-promoted |
| Prediction-market trading | `pm_trading/` | Kalshi/Polymarket paper-trading policy + sizing + a conservative advisory (never self-authorizing) real-money gate |
| Quant | `quant/`, `quant_exec/` | Thin wrappers around the CLV, sizing and devig functions — no new math |
| Showcase | `showcase/` | Proof Room snapshot exporter — one scrubbed, static JSON bundle (bridge/slate/calibration/claims/graveyard/machine/ledger + per-game replays) the public frontend reads; no live API exposure, no raw `data/` rows |

---

## How to run the headline CLIs

```bash
# One matchup, pregame + in-game, any sport
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL --elapsed 0 --home-score 0 --away-score 0

# Run the scoreboards on fixtures (private tree only)
python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof
python -m scripts.platformkit.ingame_scoreboard        --corpus tests/fixtures/proof

# The fail-closed cross-sport parity grid
python -m scripts.platformkit.parity_matrix

# The nightly channel check (read-only; a GREEN verdict notifies a person, never places a bet)
python -m scripts.platformkit.econ.edge_greenlight

# Ask a question, answered only from claims that were recomputed
python -m scripts.platformkit.intel_query.ask "what kind of shooter is Stephen Curry"
```

---

*See [../PLATFORM.md](../PLATFORM.md) for the seam contract these tools implement. See
[../architecture/system-overview.md](../architecture/system-overview.md) for where platformkit
fits into the whole funnel.*

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](../INDEX.md) - [Home](../../README.md) - [Glossary](../GLOSSARY.md)
