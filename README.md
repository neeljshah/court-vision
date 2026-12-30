# CourtVision

I forecast NBA, MLB, soccer and tennis games as probabilities and scored the forecasts against betting market prices. No model in the results table below scored better than the market price it was compared with.
I also turned TV footage of football matches into player positions on a pitch map. In sampled wide shots, 8% of the outfield player sightings reached the map.

I built this alone, directing AI coding agents. I am open to quant research, ML engineering and founding-engineer roles ([contact](#contact)). **Not claimed:** no betting edge, no return figure, no real money placed.

[Live site](https://neeljshah.github.io/court-vision/) | [Evidence for each claim](EVIDENCE.md) | [Check it yourself](#verify-it-yourself) | [Contact](#contact)

## Results

The Brier score is the mean squared error of a probability forecast: lower is better. A positive difference means my model is worse. The close is the last market price before the game. **Method for the three rows before the game:** each forecast was made from earlier games only (soccer has one fault, explained below), and only the later half of the games is scored ([which games](docs/FAQ.md#6-which-games-and-which-closing-price)). The NBA and MLB models are team ratings (Elo) that use the margin of victory; the soccer model predicts goals.

| Market | Games | Model Brier | Compared with | Difference (95% interval) | What it shows |
|---|---|---|---|---|---|
| NBA winner, before the game | 372 | 0.1735 | saved ESPN odds 0.1666 | +0.0069 (-0.0038 to +0.0175) | not distinguishable from that price; sample too small |
| MLB winner, before the game | 13,992 | 0.2429 | close 0.2390 | +0.0039 (+0.0028 to +0.0051) | trails the close |
| Soccer over/under 2.5 goals, before the game | 7,558 | 0.2465 | close 0.2390 | +0.0076 (+0.0059 to +0.0092) | trails the close; known fault, see below |
| MLB winner, during the game | 177 | 0.1691 | live price 0.1522 | +0.0170 (+0.0083 to +0.0254) | behind the live market |
| *Not a market comparison:* NBA, during the game | 1,313 | 0.163 | my own forecast from before the game, never updated: 0.219 | - | knowing the game state helps |
| *Not a market comparison:* MLB, during the game | 23,279 | 0.128 | my own forecast from before the game, never updated: 0.249 | - | knowing the game state helps |

**Here for the football tracking?** Read the [summary below](#football-tracking-from-tv-footage), or open [the page](https://neeljshah.github.io/court-vision/soccer-tracking/), [the players](https://neeljshah.github.io/court-vision/soccer-tracking/players/) or [match by match](https://neeljshah.github.io/court-vision/soccer-tracking/matches/).

### Notes on the table

Differences are taken before rounding, so the last digit can be one off from the two scores shown. The prices: MLB is the closing moneyline in a public odds archive, soccer is Pinnacle's close, and the live MLB price is Kalshi's. The NBA price is from odds I saved from ESPN. The file does not say when each price was taken, so it may not be the final one. Before the game, the bookmaker's margin is removed first (Shin's method for the NBA row, proportional for MLB and soccer).

**Known fault in the soccer row, found 2026-12-27 and not yet corrected in the table:** the model's league goal average was updated match by match, so a forecast could use results of matches played earlier on the same day. That day I ran a private test without the fault. The model's Brier score changed by -0.0002 (95% interval -0.0008 to +0.0004), and the gap to the close stayed at about +0.0074. That test needs private code, so you cannot repeat it here. The table and the public file still hold the first run, so read the row as provisional until a corrected run replaces it.

**Tennis** is not in the table because its difference has no interval. Over 7,374 men's (ATP) matches my model scored 0.2177 and Pinnacle's closing price 0.2028, so the model trails by 0.0149 ([comparison](docs/MARKET_EFFICIENCY_PROOF.md)).

**The last two rows** ask a different question: does a forecast improve when it also knows the state of the game so far? They cover other games than the rows above, so the NBA 0.219 (1,313 games) cannot be set beside the NBA 0.1735 (372 games), nor one live MLB row beside the other. My first published figures for these two rows (NBA 0.209 to 0.159, MLB 0.241 to 0.126) did not come out again in a stricter re-run. The table shows the re-run, which still found an improvement. The re-run split the games into eight blocks of time and held two out at a time, so some of its forecasts come from a model trained on later games.

**Extra inputs.** I tested 60 more inputs, such as rest days and recent form. None improved on the closing price by enough to pass my test, so I use none of them ([list](scripts/platformkit/eval_gate/spa_catalog_report.txt)). I saved only pass or fail for each, not the scores, so nobody can now test the 60 together as one group.

**Withdrawn figures.** I withdrew six of my own headline figures, because the claim behind each one failed. For example, one return figure came from a test that never used my model's forecasts, and one forecast used data from later in the game ([all six, with causes](https://neeljshah.github.io/court-vision/evidence/retractions/)).

**Paper trading, 6 to 22 October 2026** (a simulation; no order was sent). I followed 130 games, on lists fixed before the games started. The check of the records ran for 61 games: 48 of those 130, and 13 that I had picked but not followed. All 61 failed it, because usable records covered too little of the game and the market records could not be matched to the game. Separately, no group of scored games reached the 30 I ask for. So there is no verdict ([day by day](docs/PAPER_DESK_RECORD.md)).

**My part.** Most commits were written by AI agents [under my direction](docs/BUILT_WITH_CLAUDE.md). The engineering judgment, the ship or reject decisions and the validation methods are mine. [How each pregame model works](docs/papers/PREGAME_VS_CLOSE_2026.md#31-models-all-walk-forward-nothing-after-the-cut). Sources: [pregame scores and intervals](docs/evidence/pregame/DM_RECOMPUTE_2026-09-24.md), [live MLB comparison](docs/evidence/harness/S541_gate_a0_rederive_2026-09-29.md), [game state against a fixed forecast](docs/evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md).

## Football tracking from TV footage

![One frame of the football tracking output](docs/assets/football_tracking_map.svg)

A recorded Premier League broadcast goes in; player positions on a pitch map come out, by team. This is a work sample from December 2026. I trained every network in it from scratch.

**Matches.** Six are on the map: Man United 1-6 Man City, Chelsea 3-2 Arsenal, Man City 2-1 Liverpool, Chelsea 4-0 Man United, Chelsea 5-0 Huddersfield and Crystal Palace 0-3 Chelsea. All but the last also have ball marks, shirt numbers and names. A seventh, Tottenham 5-3 Chelsea, failed my camera check and is left out.

**How much is mapped.** The map is on for 99.2 of 587 minutes (17%). The 587 minutes are the full broadcast time of the six matches, replays and close-ups included. "On" means that the software accepted its camera fit and placed at least one person, even if that person is an official. For 52.8 of the 99.2 minutes it showed at least 11 dots in club colours, and never all 22. Half of the unbroken runs of a club dot last 1.2 seconds or less, with the shortest tracks left out.

**Why so little.** The map was on in only 5 of the 53 wide shots I sampled. Either the software cannot work out the camera, or its answer fails my check against the painted lines. In the first half of Chelsea 3-2 Arsenal, the wide live view lasts 34.4 minutes, the camera was worked out for 19.0 and the map is on for 11.7.

**Who checked.** AI readers (AI models shown the pictures; two readers are two runs of one model) and code. No person has scored any check. Only the people finder was tested on matches it never trained on; the other checks used matches I also tuned on.

| Step | Result | Sample | How checked |
|---|---|---|---|
| Whole chain, video to map | 45 of 586 (8%) | outfield player sightings in 53 wide shots of three matches | sightings that two AI readers agreed on |
| Find people | 511 of 556 (92%) | 45 wide shots of two matches it never trained on; it had seen one of the two stadiums in training | against boxes drawn by AI models; it also drew 0.80 boxes a picture that they did not have |
| Find people, earlier test | 664 of 752 (88%) | 54 wide shots of two other matches | the same way; 1.59 such extra boxes a picture |
| Tell the teams apart | 271 of 286 labels (95%); 47 of 55 (85%) on the worst match, Chelsea 5-0 Huddersfield | random dots from five matches, before three later changes | two AI readers |
| Fit the camera, first three matches named above | 82 of 90 (91%) had the drawn pitch lines on the painted lines | random pictures from those the software kept | an AI reader who was shown the drawn lines |
| Fit the camera, the other three | 27 of 80 (34%) on Chelsea 4-0 Man United, 13 of 30 (43%) on Chelsea 5-0 Huddersfield, 38 of 80 (48%) on Crystal Palace 0-3 Chelsea | the same; each 80 is 40 pictures judged twice | the same way ([all seven matches](docs/FOOTBALL_TRACKING.md#pitch-lines-against-the-paint-close-on-three-matches-rougher-on-four)) |
| Read shirt numbers | 212 of 215 (99%) | 240 random tracks that my software had given a number, on four matches; the AI reader could read 215 | against the AI reader's own reading |
| Read shirt numbers, fifth match | 40 of 45 (89%), under my 90% pass mark. After I added a rule, a new check got 55 of 56 (98%); I cannot say the rule is why | Chelsea 4-0 Man United, tracks the AI reader could read | the same way |
| Find the ball | 10 of 53 (19%) and 14 of 65 (22%) | visible balls on Chelsea 3-2 Arsenal and Chelsea 4-0 Man United | against AI readers' marks |
| Ball marks it did draw | 276 of 295 (94%) on the ball | marks on five matches; on Chelsea 3-2 Arsenal and Chelsea 4-0 Man United, only marks the software was surest of | an AI reader who was shown the marks |

The 92% asks only whether a person in the picture was found. The 8% also needs the map to be on. A track is one unbroken run of one person.

**Not measured:** how far a dot is from the player's true spot; how often a player changes track over a full match; how the whole chain does on a match I did not tune on. Names come from the shirt number and the public team sheet, and I did not check them separately. I did measure the drawn pitch against the paint, on frames the software kept: typically (median) 0.16 m from a painted line, and 0.30 m from a point where two lines cross.

**Sample file:** [sample_output.csv](webapp/public/soccer-tracking/sample_output.csv) is 20 seconds of Man United 1-6 Man City, from 19:06, five moments a second, one row per dot. `x_m` and `y_m` are metres right of and down from the centre spot on an assumed 105 by 68 m pitch. When I lose a player or the camera cuts, his track ends, and he has a new `dot` number when he is found again. Do not measure speed or distance with it: the marks can jump.

[Write-up](docs/FOOTBALL_TRACKING.md) | [Questions and answers](docs/FOOTBALL_TRACKING_QA.md) | [Numbers in depth](https://neeljshah.github.io/court-vision/soccer-tracking/details/) | [Basketball and other sports](https://neeljshah.github.io/court-vision/tracking/)

## Verify it yourself

This scores the 7,558 published soccer forecasts against the closing price again. It needs Python 3.10 or later with NumPy.

```bash
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
python -m scripts.platformkit.eval_gate.verify_public
```

The last line should be `VERIFY: 1 recomputed and equal, 5 not recomputable, 0 different`. The 5 are expected and are not a failure: those table rows need private data. The command compares the new scores with the soccer row above and with the [saved figures](docs/evidence/CANONICAL_FIGURES.json) behind it. The close prints as 0.23895609, which rounds to the table's 0.2390. It does not re-make the forecasts, which carry the known fault above.

For the full scores, run `python -m scripts.platformkit.eval_gate.score_vs_close --csv docs/evidence/pregame_vs_close/soccer_ou25_holdout.csv --devig proportional`. The file holds probabilities and results, no raw prices; [its card](docs/evidence/pregame_vs_close/soccer_ou25_holdout_CARD.md) names the source and says what is still open: whether the source's terms cover publishing it.

A second command, `python scripts/platformkit/analytics_showcase/check_all.py`, checks the saved analytics results and recomputes no Brier score ([setup](REPRODUCE.md)). `no_check` counts scripts that have no self-check. [GitHub's run of 2026-12-30](https://github.com/neeljshah/court-vision/actions/runs/52680768241) printed:

```
total 111  pass 100  fail 0  no_check 11
```

[![Site build](https://github.com/neeljshah/court-vision/actions/workflows/deploy-demo.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/deploy-demo.yml) [![Site checks](https://github.com/neeljshah/court-vision/actions/workflows/webapp-qa.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/webapp-qa.yml) [![Saved-result checks](https://github.com/neeljshah/court-vision/actions/workflows/proof.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/proof.yml) [![Soccer row recomputed](https://github.com/neeljshah/court-vision/actions/workflows/verify.yml/badge.svg)](https://github.com/neeljshah/court-vision/actions/workflows/verify.yml)

## What is public, what is private

- **Public:** the evidence files, the [website source](webapp/), the [validation code](scripts/platformkit/eval_gate/), the [saved results and their checks](scripts/platformkit/analytics_showcase/) and the [paper order and fee code](scripts/platformkit/execution/).
- **Private:** the forecasting engine, the tracking code, the raw data and the trained models. Reviewers can request read access.
- **Small stand-alone repositories:** [removing the bookmaker's margin](https://github.com/neeljshah/shin-devig), [calibration checks](https://github.com/neeljshah/calibration-gate), [time-split leak checks](https://github.com/neeljshah/walkforward-guard), [pre-registration](https://github.com/neeljshah/prereg-cards), [a calibration audit](https://github.com/neeljshah/sdv-calibration-audit).
- All rights reserved: ask before reusing anything ([license](LICENSE)).

## Where to go next

- [Fifteen questions a reviewer asks](docs/FAQ.md)
- [One-page brief for a trading desk or quant team](docs/QUANT_BRIEF.md)
- [Audited account of every claim](docs/JOB_EVIDENCE_PACKET.md)
- [How games are split by date](scripts/platformkit/eval_gate/walkforward.py): a short code review
- [Every document, by topic](docs/INDEX.md), with the architecture, the known limitations and the public files behind each part

## Contact

Neel Shah. Three years of data-science coursework at the University of Iowa.

- Email: [neeljshah22@gmail.com](mailto:neeljshah22@gmail.com)
- [Resume (PDF)](docs/assets/NeelShahResume.pdf)
- Portfolio: [neelshahportfolio.netlify.app](https://neelshahportfolio.netlify.app)
