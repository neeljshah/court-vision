# Predictor quickstart: one forecast in a few minutes

> **Status (2026-12-30):** for readers with access to the private repository. The outputs were printed in mid-2026 and are
> quoted as they were.
>
> **Repository layout note.** The forecaster, its sample files and its data are private, so sections 1 to 3 do not run on a
> public clone. The public quickstart is right below.

## Public clone: rescore one result

```
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
python -m scripts.platformkit.eval_gate.verify_public
```

It needs Python 3.10 or later and NumPy. It scores 7,558 published soccer forecasts against the closing price, compares
the result with the stated figures, and lists the rows that need private data. It does not make the forecasts again.

## What the private steps give you

1. A small install: the forecaster only, without the video, web or scheduled-job packages.
2. One game, before and during play, from the `predict_matchup` command, with its real output.
3. Two scoreboards on sample files, to see that the code runs from end to end.
4. A pointer to the real results. The short version: no model scored better than the closing price.

---

## 1. Slim install

The predictor needs only a small scientific-Python surface. The heavy computer-vision,
web, and daemon dependencies in `requirements.txt` are NOT required.

Option A -- requirements file:

```
pip install -r requirements-predictor.txt
```

(Contents: numpy, pandas, pyarrow, scipy, scikit-learn.)

Option B -- editable install (also gives you console scripts):

```
pip install -e .
```

This exposes three commands:

```
cv-matchup   # = python -m scripts.platformkit.predict_matchup  (pregame + in-game)
cv-predict   # = the cohesive pregame read
cv-live      # = the in-game live read
```

---

## 2. One matchup -- pregame + in-game

The unified CLI takes a sport, the two teams, and the realized game state (elapsed +
score; pass zeros for a pure pregame read). It returns both the pregame surface and the
in-game repriced win-prob in one JSON object.

```
python -m scripts.platformkit.predict_matchup \
  --sport nba --home BOS --away LAL \
  --elapsed 0 --home-score 0 --away-score 0
```

REAL output:

```json
{
  "sport": "nba",
  "home": "BOS",
  "away": "LAL",
  "edge_claimed": false,
  "framing": "Pregame MATCHES the devigged close (calibration/sharpness, not an edge); in-game ADDS the realized state. No $ edge.",
  "pregame": {
    "p_home_win": 0.605,
    "total_mean": 211.3,
    "margin_home": 3.0,
    "honest_note": "Best calibrated NBA prediction. Moneyline matches the devigged close within noise; totals trail by the market's injury/lineup freshness edge a box model cannot see. No $ edge claimed."
  },
  "ingame": {
    "p_home_win": 0.5732,
    "pregame_p_home": 0.605,
    "proj_total": 211.3,
    "proj_margin_home": 4.4,
    "honest_note": "In-game = pregame Elo win-prob (the SAME prior predict() reports, anchored into the repricer) + realized score, then the W156 temperature recalibrator (ECE 0.059->0.012). A live book also sees the score. Forecaster quality, no $ edge."
  }
}
```

> Both notes above are quoted as the tool printed them, and they say too much. "Matches the close" holds for NBA winner
> only, and there because 372 games are too few to tell. MLB winner and soccer over/under 2.5 trail the close
> ([recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)). No test isolated how much of the totals gap is late news.

The `pregame` block is the cohesive read (one win-prob anchors a consistent moneyline /
total / margin surface). The `ingame` block is the live repricer: it fuses the SAME
pregame Elo prior with the realized score and applies a temperature recalibrator. With
`--elapsed`/`--home-score`/`--away-score` set to a mid-game state, the in-game win-prob
moves off the pregame prior as the realized state warrants.

Swap `--sport` for `mlb`, `soccer`, or `tennis` and pass the corresponding teams to run
the other domains.

---

## 3. Run the scoreboards on the sample files

Two proof scoreboards run on small fixtures kept with them in the private tree; neither the
scripts nor the fixtures are in the public repository. The fixtures are a small demo slice
(so the printed numbers are NOT the canonical headline numbers -- those come from the full
local corpora, see section 4); the point here is that the leak-free / walk-forward
code runs from end to end.

### 3a. Beat-the-Close (pregame quality vs the devigged closing line)

```
python -m scripts.platformkit.beat_the_close_scoreboard --corpus tests/fixtures/proof
```

REAL output (fixture/demo slice; runs in ~15s):

```
| Sport | Market | Metric | n | Our model | Close | Gap | Verdict | Why |
|---|---|---|---|---|---|---|---|---|
| NBA | moneyline | Brier | 112 | 0.2417 | 0.2307 | +0.011 | MATCH | MOV-aware Elo; within sampling noise of the close |
| NBA | total (O/U) | RMSE | 112 | 15.503 | 12.935 | +2.568 | BEHIND (freshness) | possessions/efficiency model; gap = injuries/lineups |
| MLB | moneyline | Brier | 210 | 0.2524 | 0.2517 | +0.0007 | MATCH | walk-forward MOV-Elo; tiny deficit = pitcher-blindness (the close prices SP) |
| MLB | total (O/U) | RMSE | 210 | 3.205 | 3.125 | +0.0804 | MATCH | run-rate expected total vs closing line; gap = park/weather/SP/lineup |
| Soccer | O/U-2.5 | Brier | 252 | 0.2381 | 0.2119 | +0.0261 | BEHIND (freshness) | EW-Poisson+finishing+pooled-Platt vs devigged Pinnacle close |
| Tennis (ATP) | match-win | Brier | 270 | 0.1671 | 0.1507 | +0.0164 | BEHIND (freshness) | surface-Elo+Platt vs devigged Pinnacle; ATP closes very efficient |
```

Reading it: these are small samples and the script's MATCH label is a fixed threshold, not an interval. On the full data
NBA winner cannot be told apart from the close (372 games), and MLB winner and soccer over/under 2.5 trail it. The words
in the last two columns are the script's own guesses at a cause; no test here isolated one.

### 3b. In-Game scoreboard (conditional-on-state vs static pregame)

```
python -m scripts.platformkit.ingame_scoreboard --corpus tests/fixtures/proof
```

REAL output (fixture/demo slice; runs in ~11s):

```
| Sport | Checkpoint | n | Metric | Conditional | Static | Delta | Verdict | Why |
|---|---|---|---|---|---|---|---|---|
| NBA | end Q1/Q2/Q3 | 660 | Brier | 0.301 | 0.244 | +0.0567 | no-improvement | combined prior+state; sharpest forecaster fuses rating prior + score |
| MLB | after inning 3/5/7 | 618 | Brier | 0.128 | 0.256 | -0.1279 | WIN | combined pregame MOV-Elo prior + realized runs |
| Soccer | half-time | 252 | Brier (1X2) | 0.453 | 0.675 | -0.2221 | WIN | HT-conditional; O/U-2.5 also sharpens |
| Tennis | after set 1 | 270 | Brier | 0.102 | 0.164 | -0.0624 | WIN | combined pregame Elo prior + realized set lead, leak-free |
```

Reading it: "WIN" means better than my own fixed pregame forecast, not better than a live price, which also knows the
score. On the NBA sample there is no improvement, because its made-up pregame ratings already sit close to the results.

(Both commands print "fixture/demo mode -- canonical report NOT written" because `--corpus`
points at the demo fixtures. Run with no `--corpus` against the full local corpora to
refresh the canonical reports.)

---

## 4. Where the real numbers live

The samples only show that the code runs. The results come from the full private data and are published here:

| What | Result | Record |
|---|---|---|
| NBA winner, before the game | 0.1735 against 0.1666 (Shin's method), 372 games: too few to tell | [recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md) |
| MLB winner, before the game | 0.2429 against 0.2390, 13,992 games: behind | same memo |
| Soccer over/under 2.5, before the game | 0.2465 against 0.2390, 7,558 games: behind, provisional | same memo, [known fault](KNOWN_LIMITATIONS.md) |
| MLB winner, during the game | 0.1691 against 0.1522, 177 games: behind the live price | [paired test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md) |
| Game state against my own fixed forecast | NBA 0.219 to 0.163, MLB 0.249 to 0.128 | [stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md) |

All are Brier scores, lower is better. The first published in-game values (NBA 0.209 -> 0.159, MLB 0.241 -> 0.126) did not
reproduce. Every figure and every withdrawal is explained in the [evidence packet](JOB_EVIDENCE_PACKET.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
