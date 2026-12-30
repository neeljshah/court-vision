# Questions a reviewer asks

Fifteen short answers. Each links the file behind it. The truth source for forecasting numbers is the
[evidence packet](JOB_EVIDENCE_PACKET.md). Where no file answers a question, it says "not measured" or "not recorded".

## The work and the author

### 1. How much of this did you do, and how much did AI agents do?

The large majority of commits were written by AI agents under my direction. The engineering judgment, the
ship or reject decisions and the validation methods are mine. A split of who wrote each file or each
statistic is not recorded. See [how the agents are directed](BUILT_WITH_CLAUDE.md) and
[packet section 4](JOB_EVIDENCE_PACKET.md#4-retired-figures-retracted-or-unverifiable-not-claimed-anywhere-in-this-repository).

### 2. What are the pregame models?

NBA and MLB use a rating system (Elo) that takes the margin of victory into account. Soccer over/under 2.5
goals uses recent attack and defence ratings turned into a goals model, then a probability correction fitted
on the first half of the data. The closing price is never a model input in these three. See
[the paper, section 3.1](papers/PREGAME_VS_CLOSE_2026.md#31-models-all-walk-forward-nothing-after-the-cut).

## The results

### 3. Are you claiming a betting edge?

No. No model here scored better than the closing price, no return figure is claimed, and no real money has
been placed. See [known limitations](KNOWN_LIMITATIONS.md).

### 4. What would "matches the close" mean?

The rule was fixed in advance. A row reads "matches" when the 95% interval of the gap between my Brier score
and the closing price's includes zero, and "trails" when the whole interval is above zero. "Matches" means
the data could not separate the two, not that they were shown to be equal. See
[the paper, section 3.6](papers/PREGAME_VS_CLOSE_2026.md#36-verdict-rule-applied-mechanically).

### 5. Why can you not tell for the NBA?

The NBA holdout is 372 games. The gap to the closing price is +0.0069 Brier, with a 95% interval of -0.0038
to +0.0175, and the smallest gap this sample would reliably detect is 0.0152. MLB (13,992 games) and soccer
(7,558 matches) are large enough, and both trail. Tennis trails too, by 0.0149 over 7,374 men's (ATP) matches; no
interval was computed for it. See [the recompute](evidence/pregame/DM_RECOMPUTE_2026-09-24.md) and
[the tennis row](MARKET_EFFICIENCY_PROOF.md).

### 6. Which games and which closing price?

NBA is 2025-26, against a close from ESPN's odds feed, and it is not established that the cached price is the
final one. Soccer is scored against Pinnacle's closing price for matches from 2022-10-08. MLB uses the closing
moneyline in a public odds archive; its dates are not stated in the paper. See
[the paper, section 2](papers/PREGAME_VS_CLOSE_2026.md#2-data-and-licences).

### 7. What about during the game?

My MLB model is behind the live market price: Brier 0.1691 against 0.1522 over 177 games. The packet reports
that knowing the game state beats a fixed pregame forecast, which is not a market comparison. It gives no NBA
in-game comparison with a live price. See
[the MLB comparison](evidence/harness/S541_gate_a0_rederive_2026-09-29.md) and
[packet section 2C](JOB_EVIDENCE_PACKET.md#c-ml--validation-methodology-the-senior-grade-differentiator).

### 8. How were the six withdrawn figures found?

My own checks found them. A line-by-line read showed that the grader behind the main return figure never
read the model, and a check of the inputs showed fourth-quarter data leaking into an end-of-third-quarter
forecast. Others were graded against a stand-in line instead of real closing prices, or were computed in a
circle. See [the story](evidence/retraction-story.md) and
[the list](https://neeljshah.github.io/court-vision/evidence/retractions/).

### 9. Why did 60 signal classes ship nothing, and can they be re-tested?

Each was rejected at the gate. I kept the verdicts and not each signal's statistics, so the 60 cannot be
re-tested as a group. Whether each one could be rebuilt and run again from the private tree is not recorded.
See [the list of 60](../scripts/platformkit/eval_gate/spa_catalog_report.txt) and
[packet section 4](JOB_EVIDENCE_PACKET.md#4-retired-figures-retracted-or-unverifiable-not-claimed-anywhere-in-this-repository).

## Checking it

### 10. How do I recompute one number?

Clone the repository, install NumPy and run the command below. It scores the 7,558 published soccer
forecasts against the closing price; look for a model Brier of 0.2465 and a close Brier of 0.2390. See
[the steps in the README](../README.md#verify-it-yourself) and
[the per-game file](evidence/pregame_vs_close/README.md).

One caution: the model's league goal average was updated match by match, so a forecast could use results of matches played earlier on the same day (found 2026-12-27). A private diagnostic of 2026-12-27 that removes this moved the model's Brier score by -0.0002 (95% interval -0.0008 to +0.0004); the gap to the close stayed at about +0.0074. The command rescores the published forecasts; it does not correct them.

```bash
python -m scripts.platformkit.eval_gate.score_vs_close --csv docs/evidence/pregame_vs_close/soccer_ou25_holdout.csv --devig proportional
```

`python -m scripts.platformkit.eval_gate.verify_public` runs the same scoring, compares it with the stated figures and
names the rows it cannot recompute. A [workflow](../.github/workflows/verify.yml) runs it on every push to `master`.

### 11. What is private, and why?

The forecasting engine, the tracking code, the raw data and the trained models are private by design, and
reviewers can ask for read access. Some per-game files are also held back because their licence does not
allow publication or has not been read. The evidence files, the website source and the validation code are
public. See [the table of every part](INDEX.md#every-part-of-the-system-and-the-public-files-that-show-it),
[CONTRIBUTING](../CONTRIBUTING.md) and
[the paper, section 2](papers/PREGAME_VS_CLOSE_2026.md#2-data-and-licences).

## Football tracking

### 12. Why does the map show only 8% of the player sightings it sampled?

In 53 sampled wide shots the tracker had a box on 481 of 586 outfield player sightings, but the map was on at
only 5 of the 53 and showed 45 sightings. The main loss is the camera step: a frame reaches the map only when
the camera can be solved and the drawn pitch lines pass a check against the paint. Midfield views are lost
more often. See [the football write-up](FOOTBALL_TRACKING.md#results) and
[its questions](FOOTBALL_TRACKING_QA.md#what-share-of-a-broadcast-gets-positions-and-why-not-more).

### 13. Why has no person marked a frame, and how far is a dot from the player?

The reason is not recorded. The checks were scored by AI readers and code, and two AI readers are two runs of
the same model, so they can share a mistake. How far a dot is from the player's true spot is not measured.
It needs marks made by people on a match I did not tune on. See
[how the checks were made](FOOTBALL_TRACKING.md#how-the-checks-were-made).

## The record so far, and next

### 14. What is the paper record, and why has it no verdict?

It is a forward series started on 2026-10-06: games are named before they start, then scored against the
market's mid price. Paper only. Through 2026-10-22 every scoreboard cell was under its 30-game floor and 0 of
61 judged games passed the data checks, because of gaps such as laptop downtime, scorer time limits and
recorder outages. See [the record day by day](PAPER_DESK_RECORD.md) and
[packet section 5](JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23).

### 15. What would you do next?

For football: compare the dots, in metres, with positions that people mark on an unused match, then find out
why the camera is lost on wide shots. For forecasting: keep the forward series running until games pass the
data checks and cells reach their floor, and publish the maker-quoting result whether or not it passes. These
are plans, not results. See [what comes next for tracking](FOOTBALL_TRACKING.md#what-comes-next) and
[for forecasting](QUANT_BRIEF.md#4-what-runs-next-with-dates).

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
