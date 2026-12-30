# Product demo: the 15-minute path

> **Status (2026-12-30): a dated walkthrough.** The outputs below were printed by the private tree on 2026-07-15 and are
> quoted as they were. Notes beside them say what later checks changed.
>
> **Repository layout note.** The five steps need private code and data. If you only have the public repository, use the
> table right below instead. The full list is in [REPRODUCE.md](../REPRODUCE.md).

## The same idea on a public clone, in about five minutes

| Minute | Do this | What it shows |
|---|---|---|
| 0-1 | Open the [football tracking page](https://neeljshah.github.io/court-vision/soccer-tracking/) | TV footage turned into a moving pitch map, with its weakest result at the top |
| 1-2 | Read the [results table](../README.md#results) | six rows; no model scored better than the closing price |
| 2-3 | `python -m scripts.platformkit.eval_gate.verify_public` | one of those rows recomputed on your machine from 7,558 published forecasts |
| 3-4 | `python scripts/platformkit/analytics_showcase/check_all.py` | the saved results re-checked; the last line should say `fail 0` |
| 4-5 | Open [what was withdrawn](https://neeljshah.github.io/court-vision/evidence/retractions/) | six headline figures I took back, and why |

## The private walkthrough

It shows the system checking its own health, making a forecast, answering a factual question from a saved record, listing
its paper board, and listing its rejected ideas. For the older setup and video walkthrough see [DEMO.md](DEMO.md). For the
source of every number see [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md). Nothing here claims a return or a betting advantage.

```bash
pip install -r requirements-predictor.txt   # slim install; no CV/web/daemon stack needed
```

---

## Minute 0-3 -- system_proof: one command, the whole system's health, honestly

```bash
python -m scripts.platformkit.proof_harness.system_proof
```

This composes the existing gates, sentinels, and ledgers into one ASCII table -- it
computes nothing new, it only reads what already exists and refuses to average a down
section into a green summary. A real run on 2026-07-15:

```
SYSTEM PROOF -- one-command liveness harness
==============================================================================
SECTION      STATUS            SUMMARY
------------------------------------------------------------------------------
fleet        RED               1/45 heartbeats RED: m2_inplay_capture
gates        GREEN             38/38 checks green (exit 0)
data         RED               census: 26 ok/8 drift/1 missing; 8/8 key stores fresh
predictions  GREEN             4/4 sport smokes returned a pregame prediction
ledgers      RED               4 ledger issue(s): validation_ledger_nba, validation_ledger_mlb, validation_ledger_soccer, validation_ledger_tennis
autonomy     RED               cannot enumerate job registry (maintenance_templates.py unreadable/moved)
integrity    GREEN             guard hashes match baseline
------------------------------------------------------------------------------
OVERALL: RED  (4 RED section(s), 0 PENDING-RESTART section(s))
```

**How to read it.** Red is the useful answer here. `fleet` names the one scraper that had stopped, `data` counts the
files that had drifted, `ledgers` names the files it could not clear, and `autonomy` names the file it could not read. The
harness had been changed just before this run so that drift and stale files could no longer show as green.

---

## Minute 3-6 -- predict_matchup: a live calibrated prediction, any of 4 sports

```bash
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL --no-banner --json
```

```json
{
  "sport": "nba", "home": "BOS", "away": "LAL",
  "edge_claimed": false,
  "framing": "Pregame MATCHES the devigged close (calibration/sharpness, not an edge); in-game ADDS the realized state. No $ edge.",
  "pregame": { "p_home_win": 0.605, "total_mean": 211.3, "margin_home": 3.0 }
}
```

> The `framing` string above is quoted as the tool printed it, and it says too much. On NBA winner, 372 games cannot tell
> the model and the close apart. MLB winner and soccer over/under 2.5 trail the close ([recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)). The
> soccer comparison is also provisional: the published run allowed same-day updates ([known limitations](KNOWN_LIMITATIONS.md)).

Swap `--sport` for `mlb`, `soccer`, or `tennis` -- same interface, same honest framing
baked into the response (`edge_claimed: false` is stamped on every call, not just this
one). This is the same subprocess call `system_proof`'s `predictions` section runs
above, so the two commands are cross-checking each other.

---

## Minute 6-9 -- ask whether something holds in the data, and get a record

The question tool answers "does X happen in our data" by looking it up in one ledger and quoting the verdict, sample
size, p-value and source file. The client below uses no language model, so the same question gives the same text. A
language model connected to the same tools may word it differently.

```bash
python -m scripts.platformkit.answers.contract_client "does b2b_rest_penalty hold up" --sport nba
```

```
b2b_rest_penalty: CONFIRMED_LOCAL effect=-1.73 n=4732 p=0.0056 (player_boxscores_2024_25_2025_26):
avg margin on 0-rest (-1.41, n=856) vs >=1-day rest (0.32, n=3876) | LOCAL single-corpus
finding(s) -- not a market-beating or causal claim | source:
domains/basketball_nba/knowledge/validation_ledger.jsonl | as-of: 2026-07-09T22:33:58Z
```

Ask about something that was tested and found to have no effect (`three_in_four_fatigue`, `pace_mismatch_variance`) and you
get the same kind of record with a NULL verdict. A type of question that is not registered returns `NOT_SUPPORTED`.

The published ledgers hold 291 distinct rows across four sports (synced 2026-09-17). This page earlier said 197
hypotheses closed; 79 of those rows were exact duplicates, which leaves 118 distinct: 47 confirmed, 40 null and 31 not
testable or other. "Confirmed" means found in one local data set. It is not a cause and not a market result. You can read
the rows yourself: [NBA](../domains/basketball_nba/knowledge/validation_ledger.jsonl),
[MLB](../domains/mlb/knowledge/validation_ledger.jsonl), [soccer](../domains/soccer/knowledge/validation_ledger.jsonl),
[tennis](../domains/tennis/knowledge/validation_ledger.jsonl).

A private **graph** links these recorded findings (555 nodes and 296 edges when counted). A later repair found that 94 of
the 296 edges were duplicates, and it has not been counted again. How much of the ledgers it covers is not verified.

---

## Minute 9-12 -- the paper board

```bash
python -c "import json; d=json.load(open('data/frontend/best_bets.json')); print(d['card_count']); print(json.dumps(d['cards'][0], indent=2))"
```

One real card from the composed board (58 cards on the board as of this run):

```json
{
  "sport": "mlb", "matchup": "San Francisco Giants vs Colorado Rockies",
  "market_type": "moneyline", "side": "home",
  "model_prob": 0.6901, "market_prob": 0.545248, "edge_vs_market": 0.144852,
  "units": 1.0, "confidence": 0.6901, "tier": "A", "decision": "bet",
  "clv": {"clv_status": "INSUFFICIENT_DATA", "clv_is_proxy": true, "beat_close": null},
  "honest_note": "Calibrated decision-support only. Markets are efficient; no $ edge claimed. edge_vs_market = model_prob - market_prob (prob diff, NOT $). clv=INSUFFICIENT_DATA when no liquid in-play prices (offseason). units = flat_unit from policy (1.0 per bet, UNITS not $)."
}
```

Three fields are easy to misread. `edge_vs_market` is the model's probability minus the market's; on MLB winners the
market has been closer to the result, so a large gap is more likely a model error than a chance. `units` is a flat paper
stake. `clv_status` says `INSUFFICIENT_DATA` because no closing price had been recorded. No order was ever sent.

---

## Minute 12-15 -- the list of rejected ideas

```bash
python -m scripts.platformkit.reject_ledger show      # reads a private ledger
```

The public copy of that ledger is [reject_graveyard.json](../scripts/platformkit/analytics_showcase/out/reject_graveyard.json).
It holds 628 reject or defer rows across reruns of the same ideas. Counting only the latest verdict for each sport and
signal gives 68 distinct pairs. The private command printed 645 rows on 2026-07-15:

```
SIGNAL GRAVEYARD -- latest verdict per signal that did NOT survive the gate
A REJECT is honest market-efficiency evidence, not a failure; calibration != edge (no $ claim).
--------------------------------------------------------------------------------------------
sport  signal                          verdict source            when        reason
--------------------------------------------------------------------------------------------
mlb    mlb_atbat                       REJECT  funnel_gate       2026-06-21  UNPROVEN -- CALIBRATION...
mlb    mlb_sp_ra_diff_asof             REJECT  manual            2026-07-09  asof reclaim sweep: Brie...
...
```

The figures come from different counts: 645 is that private print, 628 is the public file, and an earlier 513 covered NBA
and MLB only. The 60 candidate signal classes, none of which shipped, are a separate test
([list](../scripts/platformkit/eval_gate/spa_catalog_report.txt)). For the withdrawn headline figures see
[the packet, section 4](JOB_EVIDENCE_PACKET.md#4-retired-figures-retracted-or-unverifiable-not-claimed-anywhere-in-this-repository).

---

## What you just saw

| Step | Command | What it shows |
|---|---|---|
| System health | `python -m scripts.platformkit.proof_harness.system_proof` | Composes real state, reports RED honestly |
| Prediction | `python -m scripts.platformkit.predict_matchup --sport nba ...` | One forecast with its probabilities |
| Oracle receipt | `python -m scripts.platformkit.answers.contract_client "..." --sport nba` | Mechanism answers cite verdict/n/p/source, never improvise |
| Paper board | read `data/frontend/best_bets.json` | Each card carries its own warning and no money figure |
| Rejected ideas | `python -m scripts.platformkit.reject_ledger show` | Rejected ideas are kept: 628 rows, 68 distinct sport-and-signal pairs in the public file |

The point of the demo is narrow: the system states what it can answer, refuses what it cannot, and keeps its failures.
It does not show that the forecasts are better than the market. They are not.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
