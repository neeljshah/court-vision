# CourtVision

CourtVision forecasts NBA, MLB, soccer and tennis games as probabilities and scores them against the betting market's own prices.
One person built it, directing AI coding agents.

**New, December 2026:** [football broadcast tracking](https://neeljshah.github.io/court-vision/soccer-tracking/) -- TV footage to player positions on the pitch, a work sample with its checks and limits.

**What was measured**

- **Before the game:** no model here scored better than the closing price. MLB and soccer trail it by a small margin. The NBA sample is too small to tell.
- **During the game:** my MLB model is behind the live market.
- **New signals:** I tested 60 kinds of extra input, such as rest days and recent form. None was good enough to use.
- **My own headline numbers:** I withdrew six, and [each one is listed with its cause](https://neeljshah.github.io/court-vision/evidence/retractions/).

**Not claimed:** no betting edge, no return figure, no real money placed.

[Live site](https://neeljshah.github.io/court-vision/) | [Evidence for each claim](EVIDENCE.md) | [Check it yourself](#verify-it-yourself) | [Contact](#contact)

## Tracking from TV footage (new, December 2026)

![One frame of the football tracking output](docs/assets/football_tracking_map.svg)

A football broadcast goes in and player positions on a pitch map come out, by team. I trained every network in it from scratch. Seven full Premier League broadcasts went through it. One failed my camera check and is left out. On the other six the map is on for 17% of the footage (99.2 of 587 minutes). "On" means the software accepted its camera fit and placed at least one person, officials included. Five of the six also have ball marks, shirt numbers and names.

**Weakest result:** in sampled wide shots, the map had 45 of 586 outfield player sightings (8%). The main cause is that the map is off in most wide shots, not that people were missed.

**Not measured yet:** how far a dot is from the player's true spot. On frames the software kept, its drawn lines were a median 0.16 m to the side of the painted line and 0.30 m off at a crossing. That compares the map with the paint, not with a player.

AI readers and code scored every check; no person has. Only the people finder was tested on matches it never trained on.

- **People finder:** 511 of 556 (92%) in wide shots, 0.80 extra boxes a frame, counted against AI-drawn boxes; one test match's stadium was also in training. An earlier test found 664 of 752 (88%).
- **Camera fit** (not blind: the readers were shown the drawn lines): on the paint in 82 of 90 kept frames, three matches. Two other matches did worse: 27 of 80 readings (a reading is one AI reader's answer on one frame) and 13 of 30 frames.
- **Shirt-number reader:** an AI reader could read 215 of 240 sampled players' tracks on four matches, and my reader agreed on 212. A first check on a fifth match got 40 of 45, under my 90% pass mark.
- **Ball finder:** it marked 10 of 53 visible balls on one match and 14 of 65 on another. Of the marks it drew, 276 of 295 were on the ball (not blind: the readers were shown the marks; on two matches only its higher-scoring marks were sampled).

[Football tracking page](https://neeljshah.github.io/court-vision/soccer-tracking/) | [Tracking plan by sport](https://neeljshah.github.io/court-vision/tracking/) | [Write-up](docs/FOOTBALL_TRACKING.md) | [Questions and answers](docs/FOOTBALL_TRACKING_QA.md) | [Basketball write-up (in development)](docs/BASKETBALL_TRACKING.md) | [Sample coordinates (CSV)](webapp/public/soccer-tracking/sample_output.csv)

## Results

The Brier score is the mean squared error of a probability forecast: lower is better. A positive difference means my model is worse.
Closing prices have the bookmaker's margin removed (Shin's method for the NBA row, proportional for MLB and soccer). The NBA price comes from saved ESPN odds, and it is not established that it is the final one.
**Known fault in the soccer row, found 2026-12-27 and not yet rerun:** the model's league goal average was updated match by match, so a forecast could use results of matches played earlier on the same day. A private diagnostic of 2026-12-27 that removes this moved the model's Brier score by -0.0002 (95% interval -0.0008 to +0.0004); the gap to the close stayed at about +0.0074. Read the row as provisional until the corrected run is published.

| Market | Games | Model Brier | Compared with | Difference (95% interval) | What it shows |
|---|---|---|---|---|---|
| NBA winner, before the game | 372 | 0.1735 | close 0.1666 | +0.0069 (-0.0038 to +0.0175) | not distinguishable from the close; sample too small |
| MLB winner, before the game | 13,992 | 0.2429 | close 0.2390 | +0.0039 (+0.0028 to +0.0051) | trails the close |
| Soccer over/under 2.5 goals, before the game | 7,558 | 0.2465 | close 0.2390 | +0.0076 (+0.0059 to +0.0092) | trails the close |
| MLB winner, during the game | 177 | 0.1691 | live price 0.1522 | +0.0170 (+0.0083 to +0.0254) | behind the live market |
| *Not a market comparison:* NBA, during the game | 1,313 | 0.163 | my fixed pregame forecast 0.219 | - | knowing the game state helps |
| *Not a market comparison:* MLB, during the game | 23,279 | 0.128 | my fixed pregame forecast 0.249 | - | knowing the game state helps |

Sources: [pregame scores and intervals](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md), [live MLB comparison](docs/evidence/harness/S541_gate_a0_rederive_2026-09-29.md), [game state against a fixed forecast](docs/evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md).
Differences were taken before rounding. The two MLB in-game rows use different games, so their scores cannot be compared.

None of these models scored better than the closing price. None of the 60 candidate signal classes shipped ([list](scripts/platformkit/eval_gate/spa_catalog_report.txt)).
I kept only the verdicts, not each signal's statistics, so the 60 cannot be re-tested as a group.

I withdrew six headline figures. The causes include a grader that never read the model and fourth-quarter data that leaked into an
earlier forecast: [how I found the errors](docs/evidence/retraction-story.md). The last two table rows are a stricter re-run: the first
published figures (NBA 0.209 to 0.159, MLB 0.241 to 0.126) did not reproduce. They are a separate case, not among the six.

**The models, and my part**

- The NBA pregame model is a rating system (Elo) that uses the margin of victory. [How each pregame model works](docs/papers/PREGAME_VS_CLOSE_2026.md#31-models-all-walk-forward-nothing-after-the-cut).
- The in-game model combines the pregame rating with the state of the game so far.
- Most commits were written by AI agents under my direction. The engineering judgment, the ship or reject decisions and the validation methods are mine.

## Verify it yourself

**Recompute one row of the table.** This scores the 7,558 published soccer forecasts against the closing price. It needs Python 3.10 or later with NumPy, and takes about a second. The training data stays private.

```bash
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
python -m scripts.platformkit.eval_gate.score_vs_close --csv docs/evidence/pregame_vs_close/soccer_ou25_holdout.csv --devig proportional
```

Look for `"model_brier": 0.2465...`, `"close_brier": 0.2389...` and `"gap": 0.00757...` with `"n": 7558`: the soccer row above. The other rows need private data and cannot be recomputed from this repository.

Or let the repository check itself: `python -m scripts.platformkit.eval_gate.verify_public` compares that row with the stated figures, checks the file against its checksum, and lists the rows it cannot recompute. A workflow runs the same command on every push to master.

Both commands score the published forecasts again. They do not re-make the forecasts, which carry the known fault described under the results table.

**Re-check the saved results** (in the same folder):

```bash
pip install "numpy>=1.24" "pandas>=2.0" "matplotlib>=3.8"
python scripts/platformkit/analytics_showcase/check_all.py
```

This re-checks saved results; it recomputes no Brier figure. The public check runs on
Python 3.11 and takes under a minute. The last two lines should look like this; zero failures is what matters:

```
total 111  pass 100  fail 0  no_check 11  runtime <N>s
wrote <path to your clone>/scripts/platformkit/analytics_showcase/out/check_all_report.json
```

[![Site build](https://github.com/neeljshah/court-vision/actions/workflows/deploy-demo.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/deploy-demo.yml)
[![Site checks](https://github.com/neeljshah/court-vision/actions/workflows/webapp-qa.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/webapp-qa.yml)
[![Saved-result checks](https://github.com/neeljshah/court-vision/actions/workflows/proof.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/proof.yml)
[![Soccer row recomputed](https://github.com/neeljshah/court-vision/actions/workflows/verify.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/verify.yml)

## What is public, what is private

- **Public:** the evidence files, the [website source](webapp/), the [validation code](scripts/platformkit/eval_gate/), the [saved results and their checks](scripts/platformkit/analytics_showcase/) and the [paper order and fee code](scripts/platformkit/execution/).
- **Private:** the forecasting engine, the tracking code, the raw data and the trained models. Reviewers can request read access.
- [Every part of the system, with the public files that show it](docs/INDEX.md#every-part-of-the-system-and-the-public-files-that-show-it).
- All rights reserved: ask before reusing anything ([license](LICENSE)).

## Where to go next

- [Fifteen questions a reviewer asks](docs/FAQ.md)
- [One-page brief for a trading desk or quant team](docs/QUANT_BRIEF.md)
- [How games are split by date](scripts/platformkit/eval_gate/walkforward.py) and [its test](scripts/platformkit/eval_gate/test_walkforward.py): a short code review
- [Audited account of every claim](docs/JOB_EVIDENCE_PACKET.md) and [known limitations](docs/KNOWN_LIMITATIONS.md)
- [Architecture](ARCHITECTURE.md), [full capability list](docs/CAPABILITIES.md) and [how the AI agents are directed](docs/BUILT_WITH_CLAUDE.md)
- [All documents, papers and model descriptions](docs/INDEX.md)
- Small stand-alone repositories: [removing the bookmaker's margin](https://github.com/neeljshah/shin-devig), [calibration checks](https://github.com/neeljshah/calibration-gate), [time-split leak checks](https://github.com/neeljshah/walkforward-guard), [pre-registration](https://github.com/neeljshah/prereg-cards), [a calibration audit](https://github.com/neeljshah/sdv-calibration-audit)

## Contact

Neel Shah has three years of data-science coursework at the University of Iowa. Open to quant research, ML engineering and
founding-engineer roles.

- Email: [neeljshah22@gmail.com](mailto:neeljshah22@gmail.com)
- [Resume (PDF)](docs/assets/NeelShahResume.pdf)
- Portfolio: [neelshahportfolio.netlify.app](https://neelshahportfolio.netlify.app)
