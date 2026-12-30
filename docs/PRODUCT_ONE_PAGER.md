# CourtVision in one page

> **Status (2026-12-30):** current summary of the forecasting system. The engine and the data are private; the results,
> the scoring code and the website are public ([what runs here](../REPRODUCE.md)).

CourtVision gives a probability for NBA, MLB, soccer and tennis games, before the game and while it is played, and scores
those probabilities against the market's own price. **No model here scored better than the closing price.** What the
project offers is a tested way of finding that out, with the failures kept in view.

**On this page:** [what it predicts](#what-it-predicts) - [before the game](#before-the-game-against-the-closing-price) -
[during the game](#during-the-game) - [why trust the numbers](#why-trust-the-numbers) - [try it](#try-it) - [what is not shown](#what-is-not-shown)

## What it predicts

| Sport | Before the game | While it is played | How the forecast is made |
|---|---|---|---|
| NBA | winner, total points | end of Q1, Q2, Q3 | a rating system (Elo) that uses the margin of victory |
| MLB | winner, total runs | after innings 3, 5, 7 | the same kind of rating, plus run rates |
| Soccer | over/under 2.5 goals | half-time | expected goals for each side, then a recalibration |
| Tennis (ATP) | match winner | after set 1 | ratings by surface, then a recalibration |

One win probability per game is the starting point, and the other markets are derived from it. Every output is a
probability or a number with its spread, never a recommended bet.

## Before the game, against the closing price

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

## During the game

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

The paper desk ran on live markets from 6 to 22 October 2026 and reached no verdict: none of 61 judged games had complete
enough records ([the desk's record](PAPER_DESK_RECORD.md)). No real order has ever been placed.

## Why trust the numbers

- **Earlier games only.** Each forecast is made from games played before it, with a date check for every split
  ([code](../scripts/platformkit/eval_gate/walkforward.py)). The soccer fault above is the known exception.
- **A test for peeking.** One test cuts off the future events of a game and asks whether the features stay the same. It
  compares one mid-game cut of one game, so it is a check, not a guarantee.
- **Rejected ideas are kept.** None of 60 candidate signal classes shipped. Only the verdicts were saved, so the 60 cannot
  be tested again as a group ([list](../scripts/platformkit/eval_gate/spa_catalog_report.txt)).
- **Withdrawn figures are listed.** My own checks showed that six headline figures were wrong. The causes include a
  grader that never read the model and data from the fourth quarter that leaked into an earlier forecast
  ([how I found them](evidence/retraction-story.md)).

## Try it

On a public clone (Python 3.10 or later, NumPy), this rescores the published soccer forecasts:

```
python -m scripts.platformkit.eval_gate.verify_public
```

In the private tree, one command gives a forecast for a game before and during play:

```
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL \
    --elapsed 0 --home-score 0 --away-score 0
```

Two private scoreboards also run on small sample files. They print demo numbers, not the results above, and on the sample
the NBA in-game row shows no improvement.

## What is not shown

- No return, profit or betting advantage, before or during a game.
- No closing-line-value reading existed as of 2026-10-23, the last published summary.
- The NBA player-prop errors (PTS 4.83, REB 1.92, AST 1.39, FG3M 0.89 on 20,354 player-games) have no market comparison.
- No forecast gain from the earlier basketball video tracking, which has been paused since 2026-09-17.

**Player tracking is a separate work sample.** It turns TV footage of football into a moving pitch map and does not feed
these forecasts: [where each sport stands](TRACKING.md).

Next: [the audited record](JOB_EVIDENCE_PACKET.md) - [known limitations](KNOWN_LIMITATIONS.md) - [brief for a trading desk](QUANT_BRIEF.md)

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
