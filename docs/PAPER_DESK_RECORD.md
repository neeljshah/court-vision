# The paper desk, 6 to 22 October 2026: what ran and what it showed

> **Status (2026-12-30):** a dated record of one closed window, not a live page. The desk is paper only: no order was
> ever sent. The counts below were read by a script from the public receipts in
> [evidence/forward/](evidence/forward/); the full account is [section 5 of the evidence packet](JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23).
> For how the July 2026 ledger was built, see [PAPER_TRADING_STACK.md](PAPER_TRADING_STACK.md).

**Result: no verdict.** The desk served 130 games on schedules fixed before the games started. None of the 61 games that
were judged had complete enough records to count. No cell of the scoreboard reached its floor of 30 games. This page shows
that the process ran in the open, with its gaps. It does not show that the models are good, and on the one NFL game that
the fitted model scored it was [badly wrong](#the-scores-so-far).

**On this page:** [what the desk does](#what-the-desk-does-each-day) - [every day](#every-day-of-the-window) -
[why no game counted](#why-no-game-counted) - [the scores so far](#the-scores-so-far) - [what broke](#what-broke) -
[read one night yourself](#read-one-night-yourself) - [before any real order](#what-would-have-to-be-true-before-any-real-order)

## What the desk does each day

| Step | What happens | Public record |
|---|---|---|
| 1. Schedule | Picks the games to follow on Kalshi's in-game markets, before they start | [schedules/](evidence/forward/schedules/) |
| 2. Capture | Records the order book and the state of the game while it is played | private recordings; their sizes are in the receipts |
| 3. Judge the records | Checks that each game's records are complete enough to use | [qualification/](evidence/forward/qualification/) |
| 4. Simulate fills | Counts the resting paper quotes that the recorded trades would have reached | [fill_realism/](evidence/forward/fill_realism/) |
| 5. Score | Compares the forecasts with the middle of the market's bid and ask, by rules sealed in advance | [scoreboard/](evidence/forward/scoreboard/) |
| 6. Receipt | Writes down which steps ran, which failed, and why | [nights/](evidence/forward/nights/) |

## Every day of the window

| Day | Games served | Night's run | Settled games on the scoreboard | Judged usable | Paper fills, quote left 5 s / 30 s | Receipt |
|---|---|---|---:|---|---|---|
| 10-06 | mlb 2, nfl 1 | partial | 3 | 0 of 3 | - | [receipt](evidence/forward/nights/2026-10-06.json) |
| 10-07 | mlb 3, nba 4 | partial | 6 | - | - | [receipt](evidence/forward/nights/2026-10-07.json) |
| 10-08 | mlb 2, nba 6, tennis 11 | partial | 8 | - | 10 / 77 | [receipt](evidence/forward/nights/2026-10-08.json) |
| 10-09 | mlb 1, nba 3, nfl 1, soccer 2, tennis 12 | partial | 5 | none written | - | [receipt](evidence/forward/nights/2026-10-09.json) |
| 10-10 | nba 3, ncaaf 9, soccer 7, tennis 7 | partial | 0 | refused | 3 / 20 | [receipt](evidence/forward/nights/2026-10-10.json) |
| 10-11 | no schedule | not run | none | - | - | - |
| 10-12 | mlb 1, nba 3, soccer 3 | complete | 4 | 0 of 8 | 35 / 111 | [receipt](evidence/forward/nights/2026-10-12.json) |
| 10-13 | mlb 1, nba 3, nfl 1, soccer 4 | partial | none | 0 of 14 | 36 / 139 | [receipt](evidence/forward/nights/2026-10-13.json) |
| 10-14 | mlb 1, nba 5 | partial | none | 0 of 6 | 22 / 105 | [receipt](evidence/forward/nights/2026-10-14.json) |
| 10-15 | mlb 2, nba 3, ncaaf 3 | not run | none | - | - | - |
| 10-16 | mlb 2, nba 2, nfl 1, ncaaf 2, soccer 2 | complete | 2 | 0 of 13 | 24 / 61 | [receipt](evidence/forward/nights/2026-10-16.json) |
| 10-17 | no schedule | not run | none | - | - | - |
| 10-18 | no schedule | not run | none | - | - | - |
| 10-19 | soccer 3 | partial | 3 | refused | 24 / 49 | [receipt](evidence/forward/nights/2026-10-19.json) |
| 10-20 | mlb 1, nba 2, ncaaf 1 | partial | 3 | 0 of 4 | 20 / 108 | [receipt](evidence/forward/nights/2026-10-20.json) |
| 10-21 | nba 4, soccer 3 | complete | 1 | 0 of 9 | 3 / 25 | [receipt](evidence/forward/nights/2026-10-21.json) |
| 10-22 | nba 1, ncaaf 2 | complete | 0 | 0 of 4 | 11 / 37 | [receipt](evidence/forward/nights/2026-10-22.json) |

- Served by sport: NBA 39 (32 preseason, 7 regular season), tennis 30, soccer 24, college football 17, MLB 16, NFL 4.
- 13 nights have a receipt: 4 complete and 9 partial. 11, 17 and 18 October have no schedule because the laptop was off.
- 20 October shows its first receipt. The scoreboard for that night was made by [a later run](evidence/forward/nights/2026-10-20.r1.json), which is complete.
- "Refused" means the judging step stopped with a written reason. "None written" means it was stopped before it finished.
  A dash means the night has no such record.
- Fill counts are counts of simulated fills on records that did not qualify: 188 in total at 5 seconds, 732 at 30 seconds.

## Why no game counted

A game counts only when its records pass every check. All 61 judged games failed. One game can fail for several reasons.

```text
Too little of the game covered        ##############################  61 of 61
Game and market records not linked    ##############################  61 of 61
Gap in the game-state feed            #########################       51
Too few usable decisions              #######################         46
Trade record incomplete               #####################           42
Order book seen too rarely            #################               35
Quote reservation invalid             ################                33
Game not live at the time             #############                   26
Game state too old                    ###########                     23
```

Source: `reason_counts` in the eight qualification files with judged games. Two more reasons appear once each. Part of the
coverage failure came from the check's own reservation rule. In one replayed game, coverage would still be 87.9%
without it, under the 90% floor ([replay](evidence/harness/S831_PATH_PROOF_2026-10-22.md)).

## The scores so far

The fitted models scored very few games, so these are descriptions without an interval. A positive difference means the
model did worse than the middle of the market.

| Sealed rules (first characters) | MLB games | Brier, model minus market middle |
|---|---:|---:|
| 6abb1a85 | 4 | +0.2073 |
| 801af61b | 3 | -0.0648 |
| 806fa58a | 2 | +0.0989 |

Source: [cumulative report to 22 October](evidence/forward/cumulative/2026-10-22.md), whose own window starts on 22
September. The floor is 30 games per cell. NBA and soccer have no game with both a model score and a market score.

**The worst score is not in that table.** The cumulative report skips NFL (789 rows). On the NFL game of 6 October the
fitted model's Brier score was 0.9895 in the early, middle and late parts, where 1 is the worst possible. The middle of the
market scored about 0.12, 0.04 and 0.01, over more moments of the same game. The model put about 99.5% on the side that lost
and never moved. This is one game and no verdict ([scoreboard of 6 October](evidence/forward/scoreboard/2026-10-06.json)).

## What broke

- **The computer was off or asleep** for long stretches. Games that finished in that time could not be settled. The
  largest loss was 10 October: [all 26 games served](evidence/forward/scoreboard/2026-10-10.json), so that night has no
  score at all. Later it was 6 of 7 on 21 October and all 3 on 22 October.
- **The scorer grew too slow.** It hit its time limit on 13 and 14 October. The limit was raised at once and a faster
  scorer replaced it on 23 October.
- **A shortened copy of the version history** made every "was this fixed in advance?" check refuse on the night of 20
  October. It was repaired on 22 October and the night was run again.
- **The recorder of live forecasts was down** from 13 to 19 October and from 20 to 23 October, with short runs between.

## Read one night yourself

Take 21 October, a complete night in which nothing counted:

1. [The schedule](evidence/forward/schedules/2026-10-21_maker_forward.json) names seven games. `selected_at` is earlier than each `scheduled_start`.
2. [The receipt](evidence/forward/nights/2026-10-21.json) lists six steps, each with its exit code, time and memory.
3. [The judging file](evidence/forward/qualification/2026-10-21.json) covers nine selected games, served or not. Each has `"verdict": "FAIL"` and its reasons.
4. [The fill file](evidence/forward/fill_realism/2026-10-21.json) says `COUNTS ONLY`, with 3 fills at 5 seconds and 25 at 30 seconds.
5. [The scoreboard](evidence/forward/scoreboard/2026-10-21.json) has one settled game. `counts.unsettled_games` is 6.

The programs that wrote these files need private recordings, so a public clone can read the records but not rebuild them.

## What would have to be true before any real order

Six gates were fixed on 2026-09-17, before the results ([GO_LIVE_GATES.md](GO_LIVE_GATES.md)). One of them asks for eight
weeks in a row of paper quoting that comes out ahead after fees, on two kinds of market. As of 2026-10-19 that count stood
at zero weeks. Passing every gate would still leave the decision to a person.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
