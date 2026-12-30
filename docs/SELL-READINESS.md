# What is ready to hand over, and what is not

> **Status (2026-12-30):** current checklist for the forecasting system as a piece of software. It replaces the
> "sell-readiness" list of July 2026 under the same file name.
>
> It is a decision-support tool that gives probabilities for NBA, MLB, soccer and tennis games. It is **not** a picks,
> profit or betting product, and no model in it scored better than the closing price. The source for every figure is the
> [evidence packet](JOB_EVIDENCE_PACKET.md).

**Short answer:** the public repository is ready to read and partly ready to run. The engine is packaged but private. Two
results need a new run before anyone should rely on them.

## Ready, public

| Item | What it is | Check it |
|---|---|---|
| Results with intervals | Three pregame comparisons with the closing price, one live MLB comparison | [recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md), [live test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md) |
| One row you can recompute | 7,558 soccer forecasts with their closing prices | `python -m scripts.platformkit.eval_gate.verify_public` |
| Saved-result checks | A self-check for the modules behind the analytics site | `python scripts/platformkit/analytics_showcase/check_all.py` |
| Scoring code | Split by date, paired tests, margin removal, fees | [eval_gate/](../scripts/platformkit/eval_gate/), [execution/](../scripts/platformkit/execution/) |
| Rejected ideas | 60 candidate signal classes, none shipped; only verdicts were saved | [list](../scripts/platformkit/eval_gate/spa_catalog_report.txt) |
| Withdrawn figures | Six, each with its cause | [packet, section 4](JOB_EVIDENCE_PACKET.md) |
| Website | Static pages built from files in the repository | [live site](https://neeljshah.github.io/court-vision/) |

## Ready, private (read access on request)

| Item | What it is | Limit |
|---|---|---|
| Small install | `pyproject.toml` and `requirements-predictor.txt`: only the forecaster, without the video code | not in the public repository |
| Container | `Dockerfile.predictor` | not in the public repository |
| One-command forecast | `predict_matchup` returns one JSON object for a game, before or during play | its built-in text says "matches the close", which holds for no sport but NBA, and there only because the sample is small |
| Acceptance gate | `run_gate --golden` scores a small made-up data set and stops on a leak, on a score worse than the saved one, or when there is nothing to score | the script is public, but it needs a private package and data file |
| Replay of the forecast record | `ledger.replay_proof` recomputes the scores of a sample record | sample data |

What the gate's words mean: "BEATS_CLOSE" needs a positive score difference, p below 0.05, at least 200 observations from
at least 200 games, and a pass after correcting for the number of ideas tried. "BEHIND" needs an interval that lies
entirely on the close's side. Everything else is "MATCHES_CLOSE", which includes "too little data to tell"
([code](../scripts/platformkit/eval_gate/run_gate.py)).

The tables below do not all use these words in that sense. NBA total points, MLB total runs and tennis say "BEHIND" with
"no interval". Those three labels come from an older scoreboard, which compared the two scores and gave no interval. They
do not come from this gate. "TRAILS_CLOSE" comes from the recompute of 2026-09-24: its interval lies on the close's side.

## Not ready

| Open item | Why it matters | State |
|---|---|---|
| Soccer over/under row | The published run let a forecast use results from earlier on the same day | provisional; a private diagnostic still trails the close by about 0.0074; corrected run pending ([limits](KNOWN_LIMITATIONS.md)) |
| Live comparison on the split MLB data | The first run used files that mixed games | the paired test on a separately cleaned set has 177 games and is behind by 0.0170; the re-run that [gate G2](GO_LIVE_GATES.md) asks for is open |
| Live comparison for soccer | Too few clean games | no verdict |
| NBA winner | 372 games cannot separate the model from the close | needs more games |
| Paper record | None of 61 judged games had complete enough records | [no verdict](PAPER_DESK_RECORD.md) |
| Real orders | Six gates must pass, and then a person decides | none has ever been placed |

## The results in two tables

Before the game:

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

During the game:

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

## Licence

All rights reserved: ask before reusing anything ([LICENSE](../LICENSE)). The earlier video code depends on a detector
under the AGPL-3.0 licence, so a closed product would have to replace it or buy a licence.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
