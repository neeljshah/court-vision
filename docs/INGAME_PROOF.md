# Forecasting during the game -- better than my own pregame forecast, behind the live price

> **Status:** current, figures checked 2026-12-30. The stricter re-run of 2026-09-04 comes first; older values are labelled.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

> Pregame, the market is efficient: across 4 sports and 6 independent corpora my
> leak-free forecaster TRAILS the devigged close on MLB moneyline (+0.0039 Brier, 95% CI [+0.0028, +0.0051]) and soccer O/U 2.5 (+0.0076, [+0.0059, +0.0092]) and is indistinguishable from it on NBA moneyline at an underpowered n=372 (corrected 2026-10-06 from DM_RECOMPUTE_2026-09-24) and BEATS
> nothing (see [MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md)).
> The soccer result is provisional: a forecast could use results of matches played earlier the same day. A diagnostic without them still trails the close, and a corrected run is pending ([known limitations](KNOWN_LIMITATIONS.md)).
> The one place
> I measured a gain is during the game: fusing the pregame rating prior with the
> realized mid-game state improves win-probability calibration. A live book sees the
> score too -- so this is a CALIBRATION result, not a claim of beating anyone. Every
> number below is Brier / MAE / row-count, each carrying its source artifact path.
> `edge_claimed = False` throughout; no dollar, ROI, or edge figure appears anywhere.
>
> Honesty truth-source for any number: [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

**On this page:** [1. The one-paragraph story](#1-the-one-paragraph-story) - [2. The numbers (each with its receipt)](#2-the-numbers-each-with-its-receipt) - [2a. What the model actually adds (three-arm decomposition)](#2a-what-the-model-actually-adds-three-arm-decomposition) - [2b. Against the live market price](#2b-against-the-live-market-price) - [3. How it is checked, and what the checks do not cover](#3-how-it-is-checked-and-what-the-checks-do-not-cover) - [4. The leak I found in my own model](#4-the-leak-i-found-in-my-own-model) - [5. Reproduce it](#5-reproduce-it) - [6. Honest limits](#6-honest-limits)

---

## 1. The one-paragraph story

Before a game, no candidate signal I tested in NBA, MLB, soccer or tennis was shipped. So I asked a different
question: does my forecast get better once the game is under way? It does, against my own fixed pregame forecast.
Brier score (lower is better) fell from 0.219 to 0.163 in 1,313 NBA games and from 0.249 to 0.128 in 23,279 MLB
games. Most of that is the score itself: beyond the score alone, my ratings reduced Brier by 0.0091 in NBA and
0.00023 in MLB. A live market also sees the score, and against the live Kalshi price the in-game models are
**behind** (Section 2b). The checks have limits too: the look-ahead test compared feature values at one mid-game
cut of one game. An earlier end-of-Q3 model of mine did have a leak, described in Section 4.

---

## 2. The numbers (each with its receipt)

| Claim | Number | Honesty label | Source artifact |
|---|---|---|---|
| NBA in-game forecast against my fixed pregame forecast | Brier **0.2188 -> 0.1632**, 1,313 games | calibration only. First published as 0.209 -> 0.159, which did not reproduce | [stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md) |
| Same, MLB | Brier **0.2490 -> 0.1280**, 23,279 games | calibration only. First published as 0.241 -> 0.126, which did not reproduce | same re-run |
| End-of-Q3 player-projection MAE, learned-head value-add over a naive in-game carry-forward baseline | **~26%** reduction (walk-forward) | the part the model adds | leak-clean 14-feature schema; two independent WF harnesses |
| End-of-Q3 player-projection MAE vs the *pregame* baseline (pooled) | **~46%** reduction | mostly *mechanical* -- 3 of 4 quarters of box score are observed | same as above |
| Recorded live prices joined to results, MLB | **27,351** ticks / **178** games | a data volume, not a result. An earlier join reported 178 files / 67,519 rows; a check on 2026-09-16 found that 126 of the then 227 files mixed more than one game ([audit](../webapp/public/data/audits/mlb-ingame-regeneration.json)) | `scripts/platformkit/ingame/ticker_settlement_join.py` -> `data/cache/ingame_grade_joined/mlb/` |
| Same, international soccer | **4,265** ticks / **27** games | a data volume, not a result. An earlier join reported 48 files / 8,700 rows; 27 of the then 51 files were kept (same audit) | `data/cache/ingame_grade_joined/soccer_intl/` |

The NBA and MLB figures are measured on real private data. A small **synthetic** test set also exists; it only
checks that the code runs, and on it the NBA row shows no in-game gain.

**Never** pair the end-of-Q3 MAE numbers with any end-of-Q3 Brier number: the MAE heads
use a clean 14-feature schema, but the separate endQ3 win-prob model had a Q4 leak (see
Section 4). They are different models measured on different targets.

---

## 2a. What the model actually adds (three-arm decomposition)

The static -> conditional Brier endpoints in Section 2 bundle two very different sources
of lift, so the honest split is measured with a third arm: a RATING-BLIND baseline that
conditions on the realized score/state alone, with no pregame model prior. Same corpora,
same harnesses (`scripts/platformkit/proof_nba/ingame_accuracy.py`,
`scripts/platformkit/proof_mlb/ingame_accuracy.py`; real-corpus OOS,
VALIDATION_PENDING without the private corpora).

The stricter re-run ([2026-09-04](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)):

| Sport | Games | Pregame forecast only | Score only | Score plus ratings | Share from the score | Added by my ratings |
|---|---:|---:|---:|---:|---:|---:|
| NBA | 1,313 | 0.2188 | 0.1724 | 0.1632 | 84% | 0.0091 |
| MLB | 23,279 | 0.2490 | 0.1282 | 0.1280 | 99.8% | 0.00023 |

The first published run, kept as a historical record. It did not reproduce:

| Sport | static (prior only) | score-only (rating-blind) | combined (prior + state) | mechanical share | model-prior share |
|---|---|---|---|---|---|
| NBA | 0.209 | 0.172 | 0.159 | -0.037 of -0.050 (~73%) | -0.014 (~27%) |
| MLB | 0.241 | 0.128 | 0.126 | -0.113 of -0.115 (~99%) | -0.001 (~1%) |

In plain words: most of the gain is the scoreboard, which anyone watching the game gets for free. My pregame
ratings add 0.0091 Brier in NBA and almost nothing in MLB. Only that last column is the model's own part.

---

## 2b. Against the live market price

This is the harder comparison, and I am behind. Each row scores my in-game forecast and the Kalshi price at the
same moments. A positive gap means the market was better.

| Data | Games | My Brier | Market Brier | Gap | 95% interval | Verdict |
|---|---:|---:|---:|---:|---|---|
| MLB, cleaned (2026-09-29) | 177 | 0.1691 | 0.1522 | +0.0170 | 0.0083 to 0.0254 | behind |
| Soccer, cleaned (2026-09-29) | 11 | - | - | - | - | too few games |
| MLB, first run (2026-09-14) | 227 | 0.2377 | 0.2067 | +0.0310 | 0.0170 to 0.0454 | behind; files later found to mix games |
| Soccer, first run (2026-09-14) | 51 | 0.2279 | 0.1427 | +0.0852 | 0.0488 to 0.1270 | behind; same caveat |

Sources: [cleaned comparison](evidence/harness/S541_gate_a0_rederive_2026-09-29.md) and [first run](evidence/ingame/GATE_A0_2026-09-14.md).
The paired test on the per-game segmented data is still open (gate G2 in [GO_LIVE_GATES.md](GO_LIVE_GATES.md)).

---

## 3. How it is checked, and what the checks do not cover

Four checks, with their limits:

1. **Walk-forward, expanding window.** Train only on strictly-earlier states; the
   backtester asserts `max_train_date < min_test_date` every fold or fails. No K-fold on
   time-ordered data. Code: `src/prediction/walk_forward_backtester.py`. The NBA and MLB headline figures did not come from this check: their stricter re-run used blocked cross-validation (CPCV: eight blocks of time, two held out at once, a gap on both sides), so some folds train on later games.
2. **Truncation invariance (the leak property test).** A streaming feature at time T must
   have the same value whether or not later events exist. The test re-featurizes a
   truncated event stream and asserts that the values at one mid-game cut of one game are unchanged. It would miss a
   leak that shows only at other moments or in other games. Code: `tests/test_ingame_leak_free.py` (passes).
3. **Multi-corpus acceptance.** A single-window lift is treated as an artifact. A gain has
   to hold on >=2 independent corpora before it counts (the pregame edge hunt shows the
   inverse: candidates that looked positive full-sample sign-flipped across calendar
   halves and were rejected). Code: `scripts/validate_calibration_multicorpus.py`.
4. **Fail-closed.** In the private tree without the corpora, the live re-run
   prints `VALIDATION_PENDING` and falls back to the recorded table rather than
   fabricating a number. The synthetic fixture's no-improvement NBA row is reported as-is.

The first values in Section 2a did not reproduce in the stricter re-run. Checks like these lower the risk of a
wrong number; they do not remove it.

---

## 4. The leak I found in my own model

An earlier end-of-Q3 win-probability model quietly peeked at the quarter it was supposed
to predict. Two features were computed from 4th-quarter data, so the "end of Q3" forecast
had already seen part of Q4. The figure it produced is withdrawn, and it is
listed in the do-not-claim register, not quoted here.

- The honest, leak-free walk-forward endQ3 Brier after removing the two Q4-derived
  features is **~0.141**.
- A controlled A/B measured the leak's inflation at **~4% relative** -- I know the size of
  my own mistake because I ran the experiment to measure it.

This is why the MAE heads (Section 2) are kept strictly separate from any endQ3 Brier: the
14-feature MAE schema is confirmed leak-clean and does **not** share the Q4 contamination.
The full account is in [the retraction page](evidence/retraction-story.md).

---

## 5. Reproduce it

These commands run in the private tree only; on this public clone the page is a recorded result:

```
# NBA + MLB in-game calibration scoreboard, real corpus if present
python -m scripts.platformkit.ingame_scoreboard

# the per-sport proof harnesses directly
python -m scripts.platformkit.proof_nba.ingame_accuracy
python -m scripts.platformkit.proof_mlb.ingame_accuracy

# the leak property test (truncation invariance) -- private tree only, not in this repository
python -m pytest tests/test_ingame_leak_free.py -q

# rebuild the live in-game settlement join (model + market + outcome + close on one row)
python -m scripts.platformkit.ingame.ticker_settlement_join
```

---

## 6. Honest limits

- **This is calibration, not edge.** A live book sees the same score at the same time.
  The measured Brier improvement is forecaster sharpness on a real OOS corpus, not a
  demonstrated ability to beat a live in-game price. Measured against the contemporaneous
  Kalshi price on the same ticks, the in-game models are BEHIND (MLB Brier 0.2377 vs 0.2067,
  soccer 0.2279 vs 0.1427; [first run](evidence/ingame/GATE_A0_2026-09-14.md), on files later
  found to mix games). A paired re-run on a separately cleaned MLB corpus (177 games) is still BEHIND (+0.0170, CI [0.0083, 0.0254]); the re-run on the
  segmented corpus is open (gate G2 in [GO_LIVE_GATES.md](GO_LIVE_GATES.md), open).
- **Most of the Brier lift is mechanical too.** The three-arm decomposition (Section 2a)
  gives 84% of the NBA gain and 99.8% of the MLB gain to the score alone; my ratings add 0.0091 (NBA)
  and 0.00023 (MLB). The first run gave about 73% and 99%.
- **Most of the ~46% endQ3 MAE lift is mechanical.** Three of four quarters of box score
  are already observed by end of Q3. The learned-head value-add over a naive carry-forward
  baseline is the ~26% figure -- that is the one to lead with.
- **The synthetic test set shows no NBA gain.** It checks that the code runs and says nothing about real games.
- **Row counts are data volumes.** 27,351 MLB and 4,265 soccer ticks are what is left after files that mixed
  games were split or dropped ([audit](../webapp/public/data/audits/mlb-ingame-regeneration.json)). A count is not a result.
- **No end-of-Q3 Brier is quoted as a competitive number.** The only endQ3 Brier stated
  anywhere here is the ~0.141 leak-free figure, in the context of the leak I caught.

---

*edge_claimed = False everywhere. Every number is Brier / MAE / row-count vs a real
out-of-sample corpus, never a dollar figure. Retracted measurement artifacts appear only
in [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) and
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md), never on this page.*

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
