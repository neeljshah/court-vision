# Roadmap

*Written 2026-12-30. An order of work, not a schedule: no dates are promised. A result that ends a line of work gets published like any other.*

## Where the project stands at the end of 2026

| Program | State | The one figure to know |
|---|---|---|
| Forecasting against the closing price | No model here scored better than the close | MLB winner: Brier 0.2429 against the close's 0.2390, 13,992 games. It trails by 0.0039 (95% interval 0.0028 to 0.0051) |
| Football tracking from TV footage | Runs on full recorded broadcasts | The map is on for 99.2 of 587 minutes (17%), six matches |
| Basketball tracking on my own models | In development, no full-game result | NBA court lines: 94 of 118 readings fully on the painted lines (79.7%); my pass mark was 80% |
| Public site and evidence | Live, a frozen export with dated snapshots | 110 saved-result scripts: 95 pass, 0 fail, 15 have no check (my run of 2026-12-30) |

Sources: [evidence packet](JOB_EVIDENCE_PACKET.md), [football write-up](FOOTBALL_TRACKING.md), [tracking plan by sport](https://neeljshah.github.io/court-vision/tracking/), [README](../README.md). Football and basketball checks were read by AI models or measured by code; no person has marked the pictures yet.

## Next, in order

Each row says what I will build, the measurement that decides it, and the result that would make me stop.

### Forecasting

I do not promise to beat the close. These rows are about finding out more, with enough games to tell.

| # | What I will build | What decides it | What would make me stop | Depends on |
|---|---|---|---|---|
| 1 | A larger NBA test against the close | Today's 372 games can only detect a Brier gap of about 0.0152; the gap seen is 0.0069. I add games until the test can detect 0.0069 | The interval lies wholly above zero: the NBA model trails, as MLB and soccer do, and I stop tuning this rating model. A gap below zero counts for nothing until a second, separate set of games repeats it | More seasons of NBA closing prices I may use |
| 2 | Lineup and injury records stamped with the time I received them | Forecast error with and without them, on the same games, using only items received before the close | No drop in error: I withdraw "the market has fresher information" as my explanation for trailing on totals and tennis | A feed that records when each item arrived |
| 3 | The 60 signal classes run again as one family, keeping every game's score | One test over all 60 together, so that a lucky one does not pass. I kept only the first verdicts, so that test cannot be run today | None passes: I close the catalog and add no further variations of rest days and recent form | The private game data |
| 4 | The live-price comparison repeated on the files separated by game | The model's Brier score minus the live price's, by game. On 177 MLB games the model is behind by 0.0170 (95% interval 0.0083 to 0.0254) | It is behind again: I keep the in-game model only as an update of my own forecast and stop comparing new versions with the live price | The separated price files |
| 5 | A forward paper record large enough to read | At least 30 games in a cell. In the published window (2026-10-06 to 2026-10-22) no cell reached 30 and none of 61 games judged passed the data-quality check | Games still fail that check once the recording gaps are closed: it stays a log of operations and I stop calling it a test. If a full cell shows the model behind the price, I publish that | A computer that stays on, and complete price recordings |

No real money is part of any row. The conditions for that are [written down separately](GO_LIVE_GATES.md), and none is claimed as met.

### Football tracking

Rows 1 to 3 are in order of how much they lose today. Rows 4 and 5 check the output and do not wait for them; row 4 is the first measurement I want.

| # | What I will build | What decides it | What would make me stop | Depends on |
|---|---|---|---|---|
| 1 | A camera fit that holds on more wide shots. This is the largest loss: in sampled wide shots the map had 45 of 586 outfield player sightings (8%) | Minutes with the map on, above today's 99.2 of 587 (17%), with the added frames read against the paint like the first 90 (82 of 90 on the lines) | Two different methods in a row add minutes only by letting worse fits through: I publish 17% as the limit of this approach | Nothing; the final figure needs a match I have not used |
| 2 | Links that keep one player across a camera cut, from shirt number and kit colour | The median unbroken stretch of a club dot, 1.2 seconds today, and the share of sampled links that are right | Fewer than 90% of the links are right: I show short paths only | Row 1, and shirt numbers that can be read |
| 3 | A ball finder that misses less. It marked 10 of 53 visible balls on one match and 14 of 65 on another | 10 percentage points more visible balls on each of two matches, with at least 85% of drawn marks still on the ball. One retrained network already missed this mark | A second one misses it too: I keep the present finder and show nothing about who has the ball | More labelled ball pictures |
| 4 | The distance in metres between my dot and the spot a person marks | Median and 90th percentile, on a match I have not used. Today only the drawn lines are measured: a median 0.16 m to the side of the paint, 0.30 m at a crossing | The median is over 2 metres, the margin my penalty-area check used: I stop publishing positions and keep only zones | A person to mark the points, and a new match |
| 5 | One check that does not rest on AI readers | A person reads the same pictures the AI readers saw; I publish how often they agree | They agree on fewer than 90%: every result that rests on those readers is marked as unchecked until it is read again | A person who has not seen my answers |

### Basketball tracking

| # | What I will build | What decides it | What would make me stop | Depends on |
|---|---|---|---|---|
| 1 | Court lines that hold on NBA floors | 80% of readings fully on the paint, on NBA games not used before. Last time: 94 of 118 without four special floors, 119 of 148 with them | It falls short on a second new set: I work on international and US college courts only, where the check passed (98 of 110, development games) | New NBA games |
| 2 | A people finder with fewer extra boxes | At least 90% found with at most 2 extra boxes a frame, on games kept out of training. Last time: 1,113 of 1,190 found (93.5%), 2.12 extra | The extra boxes fall only when people are lost below 90%: I keep the present one and state its error | More labelled frames |
| 3 | Joining the broken tracks of one person | 95% of clearly judged joins right. The last joiner got 46 of 52 | The next joiner is under 95% as well: paths stay short and I name no players | Row 2 |
| 4 | A position check on one full NBA game | Gap in metres between mapped feet and known points across the court, and the share of the game with a map. So far only players standing on a painted line are measured: a median 0.37 metres, on development games | The map is on for too little of the game to sample the whole court: I go back to row 1 before any other game | Rows 1 to 3 |

Finding the ball (182 of 296 frames right) and reading shirt numbers (47 of 138 readable tracks right) are not good enough yet. They come after row 4.

### Public site and evidence

| # | What I will build | What decides it | What would make me stop | Depends on |
|---|---|---|---|---|
| 1 | More rows of the results table that a visitor can recompute. Today it is one, soccer | The public command prints the same figures as the table | The price data may not be published: the row keeps its "cannot be recomputed here" label | The terms of each price source |
| 2 | A check for the 15 saved results that have none | Scripts with a check, out of 110, and zero failures | A result cannot be re-checked from public files: it is labelled so, or leaves the site's front pages | Nothing |
| 3 | A five-minute read of the main pages by people who do not know the project. So far AI models did this | The reader can say what was measured and what failed | A page still fails after two rewrites: I fold it into another page | Willing readers |

## Not planned, and why

- **Betting with real money.** No measurement here supports it.
- **More pregame signals of the same kind.** None of the 60 classes shipped; the family test (forecasting, row 3) comes first.
- **Live tracking.** I work from recorded matches, and the map is off for most of a broadcast.
- **Speed and distance per player.** Gaps and jumps in the paths make them unreliable.
- **Tennis and baseball tracking now.** Both are on the [plan by sport](https://neeljshah.github.io/court-vision/tracking/), after the football camera and the NBA court lines.

## Done, kept for the record

This page was a phase log until 2026-12-30, last updated in detail on 2026-04-15 with a 2026-05-25 snapshot. The [last published copy](https://github.com/neeljshah/court-vision/blob/7cfcdec9d1e1b726fce635484b3b4081866232fb/docs/ROADMAP.md) has it in full, before later corrections. "Done" there meant that the code existed, not that a result held up. Everything below is private work from March to May 2026 on the earlier basketball system. **These are not current results**; those are in the [evidence packet](JOB_EVIDENCE_PACKET.md).

| Phases | What was built |
|---|---|
| 1 to 3.5 | Database (9 tables, 2 views), schedule and lineup data, tracker fixes, NBA data: 622 game logs, 221,866 shots, 3,627 games of play-by-play (98.4%), 569 players, 1,225+ closing lines, 523 contracts, 736 Basketball-Reference players. Odds feed and full injury history stayed partial |
| 4 to 4.9 | First models (winner, seven player stats, five game models, shot quality, availability), 30 to 57 input features, stake sizing, paper trading, backtester |
| 5 to 7, G | Injury, referee and price monitors; 88 game videos collected against a target of 80; 266 enriched possessions; second shot model |
| 8 to 12 | Possession simulator (seven models in a chain, 10,000 runs in under 30 s), nightly retraining, 15 smaller models, live models |
| 13, 13.5 | API (24 endpoints in April, about 99 by May), 100-game readiness work |
| Gate 1 | 8,360 walk-forward bets regraded at DraftKings, FanDuel, BetMGM and BetRivers closes: no edge found. A comparison with Pinnacle closes had not run |
| 14 to 18, as planned then | 80-game cloud run (never recorded as done; the pipeline has been paused since 2026-09-17), dashboard, chat, live win-probability network, infrastructure, full-season scale |

Figures this page used to print, relabelled:

- **Winner model:** 0.7094 correct, Brier 0.193 (three-fold walk-forward), the pair the packet still carries; 0.717 and 0.188 on a single split; 69.1% correct at first training.
- **Player stats, mean absolute error, two older sets:** registry holdout PTS 4.12, REB 1.84, AST 1.52, FG3M 0.91, TOV 0.76, STL 0.48, BLK 0.42; walk-forward on 99,818 rows PTS 4.62, REB 1.90, AST 1.36, FG3M 0.89, TOV 0.89, STL 0.72, BLK 0.44. Superseded by the [packet's holdout](JOB_EVIDENCE_PACKET.md) (PTS 4.83, 20,354 rows).
- **Other fit scores, not re-measured:** shot quality Brier 0.226, availability AUC 0.979, matchup R2 0.796, points R2 0.47, steals R2 0.18.
- **Targets, never results:** winner 71 to 73%, then 74 to 76%; points R2 0.55, then 0.65; shot quality Brier 0.200, then 0.185.
- **Volume in May 2026:** 85 model files, about 120 prediction modules, 75 games attempted, 29 usable, 17 of good quality (an ingest label: no game later passed the coordinate audit). Tests: 2,661 passed and about 26 failed on the cloud machine; 1,040 passed on the laptop's core set.
- **Speed of the earlier tracker:** 2 to 15 frames a second, court matching 44 s to about 4 s. Withdrawn as a claim; the packet reads about 7 to 11 frames a second.
- **Issues open then:** end-to-end wiring of the calibration layer, low forecasts on all seven player stats (only points was measured later, about 0.45 low), an empty correlation matrix, the fatigue input. Current status: [known limitations](KNOWN_LIMITATIONS.md).

What changed release by release: [changelog](../CHANGELOG.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
