# During the game and before it -- a two-minute summary

> **Status:** current, figures checked 2026-12-30. The long version is [INGAME_PROOF.md](INGAME_PROOF.md).
> No forecast here scored better than a market price, before or during a game. Every claim and its file is in [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

## During the game: better than my own pregame forecast, behind the live price

Observed mid-game state (a starter yanked in a blowout, a player in foul
trouble, an ejection) is information a pregame model structurally cannot see.
Brier score, lower is better ([stricter re-run of 2026-09-04](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)):

| Sport | Games | Pregame forecast only | Score only | Score plus my ratings |
|---|---:|---:|---:|---:|
| NBA | 1,313 | 0.219 | 0.172 | 0.163 |
| MLB | 23,279 | 0.249 | 0.128 | 0.128 |

Most of the gain is the score itself. Beyond the score alone, my ratings reduced Brier by 0.0091 in NBA and
0.00023 in MLB. The first published values (NBA 0.209 to 0.159, MLB 0.241 to 0.126) did not reproduce.

Against the live Kalshi price I am **behind**. On 177 cleaned MLB games the model trailed by 0.0170 Brier (95%
interval 0.0083 to 0.0254; [file](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)). The cleaned
soccer sample was too small for a verdict, and the paired test on the segmented data remains open. The first run,
on files later found to mix games, was also behind (MLB 0.2377 vs 0.2067, 227 games; soccer 0.2279 vs 0.1427, 51
games). An earlier player-prop comparison on this page was removed: it
has no public artifact. See [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

The re-run holds out blocks of time, with a gap around each; some folds train on later games, so it is not a pure
past-to-future test. A separate test checks, at one mid-game cut of one game, that a feature has the same value with or without later events. Most candidate signals were rejected.

> Honest limit: no real money has been placed and no in-play return is claimed.
> In-game is reported as a **calibration** result against a static prior only.

## Before the game

None of the tested team forecasts scored better than the closing price
([results by sport](MARKET_EFFICIENCY_PROOF.md)).

For player props against DraftKings, FanDuel and MGM closing lines, no tested calibration established a return.
On the holdout of 20,354 player-games the model missed by 0.71 steals and 0.44 blocks per player-game on average.
An earlier claim about assists was **withdrawn on 2026-07-21**: it depended on the part of the season and broke
in the playoffs ([JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md)).

## Finding my own mistakes

I withdrew my own largest figure, a return figure, because the grading script followed the market's lean and never
read the model. I withdrew an end-of-Q3 figure because two inputs used fourth-quarter data. Both stories, with four
more, are in [the retraction page](evidence/retraction-story.md).

The checks behind this page: held-out blocks of time with a gap around each (some folds train on later games), a second data set before a calibration change is
accepted, and a paper log that keeps the bets that were blocked as well as those that passed.
