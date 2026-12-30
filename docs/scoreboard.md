# CourtVision Scoreboard

> **Status:** current, checked 2026-12-30. A short copy of the main results; each row names the record it was read from. The full index is [EVIDENCE.md](../EVIDENCE.md).

The Brier score is the mean squared error of a probability forecast: lower is better. A positive
difference means my model is worse. **No model here scored better than the closing price.**

## Before the game, against the closing price

| Market | Games scored | Model | Close | Difference (95% interval) | Smallest difference the sample could detect | Reading |
|---|---:|---:|---:|---|---:|---|
| NBA winner | 372 | 0.1735 | 0.1666 | +0.0069 (-0.0038 to +0.0175) | 0.0152 | cannot be told apart from the close; the sample is too small |
| MLB winner | 13,992 | 0.2429 | 0.2390 | +0.0039 (+0.0028 to +0.0051) | 0.0016 | trails the close |
| Soccer over/under 2.5 goals | 7,558 | 0.2465 | 0.2390 | +0.0076 (+0.0059 to +0.0092) | 0.0023 | trails the close |

Source: [recomputation of 2026-09-24](evidence/pregame/DM_RECOMPUTE_2026-09-24.md). The NBA close has the
bookmaker's margin removed with Shin's method, the other two in proportion to the prices. The soccer row
has a known same-day fault and has not been rerun; read it as provisional
([KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)).

## During the game, against the live price

| Market | Games | Model | Live price | Difference (95% interval) | Reading |
|---|---:|---:|---:|---|---|
| MLB winner | 177 | 0.1691 | 0.1522 | +0.0170 (+0.0083 to +0.0254) | behind the live market |

Source: [recomputation of 2026-09-29](evidence/harness/S541_gate_a0_rederive_2026-09-29.md) on the cleaned corpus,
30,940 price ticks. The soccer sample was too small after cleaning to quote.

## During the game, against my own fixed pregame forecast (not a market test)

| Sport | Games | Pregame forecast, never updated | Score only | Score and pregame rating |
|---|---:|---:|---:|---:|
| NBA | 1,313 | 0.2188 | 0.1724 | 0.1632 |
| MLB | 23,279 | 0.2490 | 0.1282 | 0.1280 |

Knowing the score does most of the work: it gives 84% of the NBA gain and more than 99% of the MLB gain.
Source: [stricter re-run of 2026-09-04](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md).
The first published figures for these two rows did not reproduce. The MLB rows of the two in-game tables use
different games, so do not compare them.

## New signals

60 kinds of extra input were tested and none was used. They are listed by sport in
[signal-inventory.md](signal-inventory.md#the-60-tested-classes-by-sport).

## The forward paper record

Forecasts have been written down before the games since 2026-10-06. As of 2026-10-23, 61 games had been
judged for data quality and none passed, and no scored cell had reached its 30-game floor. There is no
forward verdict yet, for or against the model
([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 5).

The weekly template that was on this page in July 2026 was never filled in and has been removed.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
