# The forecasting system: four sports, one win probability per game

> **Status (2026-12-30):** a description of the private forecasting system as built in mid-2026, with its results text
> corrected. For a one-page version see [PRODUCT_ONE_PAGER.md](PRODUCT_ONE_PAGER.md).
>
> **Repository layout note.** The engine, the sport adapters, the sample files and the data are private, so the commands in
> section 7 do not run on a public clone. What does run is in [REPRODUCE.md](../REPRODUCE.md).

For NBA, MLB, soccer and tennis, one win probability per game anchors the other markets before the game, and a second
step updates it from the score while the game is played.

**On this page:** [what was found](#1-what-was-found) - [what each sport predicts](#2-what-each-sport-predicts) -
[before the game](#3-scorecard-before-the-game) - [during the game](#4-scorecard-during-the-game) - [architecture](#5-architecture) -
[why trust it](#6-why-the-numbers-can-be-trusted) - [run it](#7-reproduce-it)

---

## 1. What was found

1. **Before the game, no model scored better than the closing price.** MLB winner and soccer over/under 2.5 trail it, with
   intervals that exclude zero. On NBA winner, 372 games are too few to tell the two apart.
2. **Totals and ATP tennis trail by more.** Late news such as injuries, line-ups, weather and starting pitchers may explain
   part of that. No test here isolated how much.
3. **During the game, knowing the score improves on my own fixed pregame forecast.** A live price knows the score too. On
   177 cleaned MLB games the model was behind it.

I claim no return, no profit and no score better than the close. The earlier basketball video tracking showed no forecast
gain: the planned comparison had no tracking data in it, and the retrain never ran.

---

## 2. What each sport predicts

| Sport | Pregame markets | In-game checkpoint(s) | Anchor |
|---|---|---|---|
| **NBA** | moneyline (win prob), total (O/U), home margin | end of Q1 / Q2 / Q3 | MOV-aware Elo win-prob |
| **MLB** | moneyline (win prob), total (O/U) | after inning 3 / 5 / 7 | walk-forward MOV-Elo |
| **Soccer** | O/U-2.5 goals (+ 1X2 in-game) | half-time | EW-Poisson + finishing + pooled Platt |
| **Tennis (ATP)** | match-win | after set 1 | surface-Elo + Platt |

One calibrated win-probability per sport is the anchor; the pregame surface and the in-game
repricer are coherent reads off that same anchor, not independent models.

---

## 3. Scorecard: before the game

Each row scores the held-out second half of the data, in date order.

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

---

## 4. Scorecard: during the game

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

The private sample files point the same way for MLB, soccer and tennis. On the NBA sample there is no improvement, because
its made-up pregame ratings already sit close to the results.

---

## 5. Architecture

One sport-blind kernel + per-sport adapters. Adding a sport is an adapter, not a kernel rewrite.

```
                          domains/<sport>/predictor.py
                          (one calibrated win-prob anchor per sport)
                                       |
              +------------------------+------------------------+
              |                                                 |
     PREGAME read (cohesive)                          IN-GAME read (live)
     predict() / to_jd()                              predict_live()
     scripts/platformkit/cohesive_read.py             scripts/platformkit/live_read.py
     -> moneyline / totals / margin                   -> repriced win-prob + proj
        (matches or trails the close)                    (conditions on realized state)
              |                                                 |
              +------------------------+------------------------+
                                       |
                       scripts/platformkit/predict_matchup.py
                       Unified CLI:  cv-matchup  (pregame + in-game in one read)
                                     cv-predict (cohesive_read)
                                     cv-live    (live_read)
```

- **`domains/<sport>/predictor.py`** - the per-sport adapter: a single calibrated
  win-probability anchors `predict()` / `to_jd()` (pregame, the cohesive read) and
  `predict_live()` (in-game, the live read). Adapters exist for all four sports
  (`basketball_nba`, `mlb`, `soccer`, `tennis`).
- **`scripts/platformkit/cohesive_read.py`** (`cv-predict`) - the coherent pregame surface
  off the anchor: moneyline, totals, margin.
- **`scripts/platformkit/live_read.py`** + `live_read_cli.py` (`cv-live`) - the in-game
  repricer that conditions the same prior on the realized state.
- **`scripts/platformkit/predict_matchup.py`** (`cv-matchup`) - the single command:
  one matchup -> pregame surface + in-game reprice in a single JSON read, with an explicit
  `"edge_claimed": false` in every response.
- **Leak-free / OOS proof modules** under `scripts/platformkit/proof_*` (`proof_nba`,
  `proof_mlb`, `proof_soccer`, `proof_tennis`, `proof_basketball_nba`, `proof_harness`, plus
  shared `proof_common`) cover
  beat-the-close, in-game accuracy, as-of/leak-free gate tests, fusion, and
  calibration. The two roll-up scoreboards (`beat_the_close_scoreboard.py`,
  `ingame_scoreboard.py`) produce the tables in sections 3-4 from the private corpora; on the small
  fixtures they print demo numbers instead (section 7).

Output as printed in mid-2026 (NBA, BOS vs LAL, pregame):

```json
{
  "sport": "nba", "home": "BOS", "away": "LAL",
  "edge_claimed": false,
  "framing": "Pregame MATCHES the devigged close (calibration/sharpness, not an edge); in-game ADDS the realized state. No $ edge.",
  "pregame": { "p_home_win": 0.605, "total_mean": 211.3, "margin_home": 3.0 },
  "ingame":  { "p_home_win": 0.5732, "pregame_p_home": 0.605, "proj_total": 211.3 }
}
```

> The `framing` string above is quoted as the tool printed it, and it says too much: it holds for NBA winner only, and
> there because 372 games are too few to tell. MLB winner and soccer over/under 2.5 trail the close ([recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)).

---

## 6. Why the numbers can be trusted

- **Earlier games only.** Forecasts are made from games played before them, and each split checks its dates. The known
  exception is the soccer run described in section 3.
- **Checks built to refute.** The private proof modules score each model against the closing price on the same games. One
  test cuts a game at one point and asks whether the features change when the future is removed.
- **Rejected ideas are kept.** None of 60 candidate signal classes shipped. The saved verdicts do not allow a new test of
  all 60 together ([memo](evidence/MULTIPLICITY_MEMO_2026-09-22.md)). On the NBA schedule signals, gains on the full sample
  changed sign between the two halves of the season ([table](MARKET_EFFICIENCY_PROOF.md)).
- **Withdrawn figures are listed with their causes:** a grader that followed the market, fourth-quarter data in an earlier
  forecast, and a soft stand-in for real closing lines ([packet, section 4](JOB_EVIDENCE_PACKET.md)).

---

## 7. Reproduce it

On a public clone, one row can be recomputed from its published forecasts:
`python -m scripts.platformkit.eval_gate.verify_public`.

These commands run in the private tree only. On the sample files they print demo numbers, not the scorecards above:

- **Small install:** `pip install -r requirements-predictor.txt`, or `pip install -e .` for the `cv-matchup`,
  `cv-predict` and `cv-live` commands.
- **One game, before and during play:**
  `python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL --elapsed 0 --home-score 0 --away-score 0`
- **The scoreboards on sample files:**
  `python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof` and
  `python -m scripts.platformkit.ingame_scoreboard --corpus tests/fixtures/proof`

Step by step: [PREDICTOR_QUICKSTART.md](PREDICTOR_QUICKSTART.md). What each private proof module checks: [PROOFS.md](PROOFS.md).

---

## 8. Where it came from

The project began as a pipeline that turned NBA broadcasts into court positions. The way of testing used here grew out of
it: splits by date, checks for future data, and a second data set before anything ships. The pipeline itself has been
paused since 2026-09-17 and feeds none of these forecasts. The newer football and basketball tracking is a separate work
sample ([where each sport stands](TRACKING.md)).

*Withdrawn figures are named only in [the packet](JOB_EVIDENCE_PACKET.md) and [known limitations](KNOWN_LIMITATIONS.md).*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
