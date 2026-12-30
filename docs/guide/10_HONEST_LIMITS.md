# 10 - Honest Limits: What May and May Not Be Claimed

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

> **Status (2026-12-30): current.** The claims page of this guide: what I say, what I took back and what is still
> open. Dated figures carry their date. The record behind it is
> [docs/JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md); where the two differ, the packet wins.
>
> **Honesty rule.** The retracted numbers (+18.38% / 0.119 / +54% / 78.11 / 8.94 / 54.57)
> are measurement artifacts. They appear here ONLY inside the retraction section below,
> never as live results. Rule source: .claude/rules/no-edge-claims.md *(private repository)*.

---

## The single most important statement in this guide

The calibrated model **TRAILS** the devigged close on MLB moneyline (+0.0039 Brier, 95% CI [+0.0028, +0.0051]) and soccer O/U 2.5 (+0.0076, [+0.0059, +0.0092]) and is indistinguishable from it on NBA moneyline at an underpowered n=372 (corrected 2026-10-06 from DM_RECOMPUTE_2026-09-24).
On the NBA row "indistinguishable" means too few games to tell a match from a small deficit; it is not a shown match.
The model does **NOT beat** the close in any pregame market measured, and no candidate signal shipped.
That is what I would expect of an efficient market. It does not prove that the market is efficient:
these are the models and signals I tried, on the data I had.

---

## What may be said, with its scope

### 1. Pregame: the model trails the close, or cannot be separated from it

The rule for a candidate signal was >= 2 independent corpora, plus walk-forward folds, a truncation check, a
shuffled-label test, false-discovery control and a clustered Diebold-Mariano test against the close. 0 of 60 candidate
classes shipped. Only the verdicts were archived, so I cannot show that every class met every test (section 4).
The forecast results:

```
Sport       Market        Metric  N       Our model   Close     Gap       Standing
---------------------------------------------------------------------------
NBA         moneyline     Brier   372     0.1735      0.1672    +0.0063   UNRESOLVED (underpowered)
MLB         moneyline     Brier   13,992  0.2429      0.2390    +0.0039   TRAILS
Soccer      O/U-2.5       Brier   7,558   0.2465      0.2390    +0.0076   TRAILS (provisional)
NBA         total O/U     RMSE    372     19.17       18.11     +1.06     BEHIND
MLB         total O/U     RMSE    1,679   4.72        4.44      +0.28     BEHIND
Tennis ATP  match-win     Brier   7,374   0.2177      0.2028    +0.0149   BEHIND
```

The gate prints MATCHES_CLOSE for the NBA row because its interval contains zero; with 372 games that means
"cannot tell". The MLB and soccer gaps are small, and their 95% CIs exclude 0. The three BEHIND rows come from an
older scoreboard that carries no interval. Totals and tennis may trail because the model does not see same-day news
(injuries, starting pitchers, weather). I have not isolated that cause.

The soccer row is provisional: the league goal average could include results from earlier the same day, and one average served six divisions ([known limitations](../KNOWN_LIMITATIONS.md)). A private diagnostic removed the same-day part; the gap stayed near +0.0074 and the model still trails.

The NBA close in this table (0.1672) uses the proportional devig. Section 3 uses the Shin devig, which
gives 0.1666 on the same 372 games.

**Claim this as:** "The calibrated model trails the devigged close by small margins on MLB moneyline
and soccer O/U 2.5, and cannot be separated from it on NBA moneyline at n=372. It beats the close
nowhere."

### 2. In-game: sharper than a static pregame prior, behind the live price

Adding the score so far to a pregame forecast lowers its Brier score. A [stricter re-run](../evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md) (2026-09-04) is the version to quote:

| Sport | Games | Pregame forecast held fixed | Score only, no ratings | Ratings and score | What the ratings add beyond the score |
|---|---|---|---|---|---|
| NBA | 1,313 | 0.2188 | 0.1724 | 0.1632 | 0.0091 |
| MLB | 23,279 | 0.2490 | 0.1282 | 0.1280 | 0.00023 |

Most of the gain is the scoreboard, which anybody watching has. The first published values were higher or lower than
these and did not reproduce: NBA Brier 0.209 -> 0.159 and MLB 0.241 -> 0.126. They stay here as history only.

**Against the live market price the model is BEHIND.** The [cleaned MLB comparison](../evidence/harness/S541_gate_a0_rederive_2026-09-29.md) (177 games, 30,940 ticks) gives model 0.1691 and
market 0.1522, a gap of +0.0170 (95% CI [0.0083, 0.0254]). The first run had MLB Brier 0.2377 vs 0.2067 on 227 games and
soccer 0.2279 vs 0.1427 on 51 ([Gate A-0](../evidence/ingame/GATE_A0_2026-09-14.md)); both sets of files later failed a
check of how games and prices were joined. After cleaning, soccer is too small for a verdict.

**Claim this as:** "Adding the live score improves a static pregame forecast (stricter re-run: NBA 0.2188 to 0.1632,
MLB 0.2490 to 0.1280). Most of that is the score itself, and on MLB the live market price is closer to the outcome."

### 3. Held-out moneyline test and full-season walk-forward: neither beats the close

- Brier 0.1735 (MOV-Elo model) vs 0.1666 (Shin-devigged close), n=372 held-out games, 95% CI
  of the gap includes 0 (underpowered);
  the earlier full-season pair was withdrawn 2026-09-14.
- An earlier full-season backtest (2025-26) reported spread and total closing-line value near 0
  (correlation with the outcome 0.001; 0.13% and 0.29% of the move explained). Its output is private and
  no public file supports it, so it is history here, not a reading to quote.

**Claim this as:** "On 372 held-out NBA games the MOV-Elo model scores Brier 0.1735 vs 0.1666 for
the Shin-devigged close. The 95% CI of the gap includes 0 and the test is underpowered, so it settles
nothing. The model does not beat the market."

### 4. No candidate signal shipped

0 of 60 candidate classes (schedule, fatigue, form, head-to-head, totals and others) shipped. Several looked good on the
full sample and changed sign out of sample, which is what overfitting looks like.

Limits of that statement: the archive holds verdicts, not the statistic for each class, so the test across the whole
family cannot be computed ([multiplicity memo](../evidence/MULTIPLICITY_MEMO_2026-09-22.md)). The rejections show that
the gate can refuse. They do not show that every survivor would be real.

### 5. Prop MAE (leak-free, 20,354-row production-model chronological holdout)

- PTS MAE ~4.83, REB ~1.92, AST ~1.39, FG3M ~0.89 (last-20%-by-date holdout scored
  through the production inference path by `scripts/verify_production_mae.py`,
  re-measured 2026-07-20; the script fail-closes on >0.02 drift)

These are not compared here with a published prop-model benchmark. The separate walk-forward
OOF measurement (~51K rows/stat, `data/cache/pregame_oof.parquet`; OOF predictions
byte-identical to the calibration frame, max abs diff 0.0 over 319,081 rows) reads
PTS 4.58 / BLK 0.515 with a small consistent PTS under-bias (~-0.45) -- quote it only
under that OOF label, never mixed with the holdout numbers above.

---

## What you may NOT claim (retracted -- measurement artifacts)

The table below states what happened, why it failed, and what to say instead. The retracted
numbers appear here to quarantine them; they do **NOT** appear anywhere else in this guide as
live results.

| Retracted number | Root cause | What to say instead |
|---|---|---|
| **+18.38% pregame ROI** (also +15.04% flat; per-stat splits BLK +26% / STL +17%) | Market-follow grading artifact. The grader bets the market's own devigged direction, never reads the model. Priced at flat -110 fiction. Filters tuned in-sample on the same file. An earlier version of this row offered other return ranges in its place (~-2% to -5%, and an assists figure of ~+4-5%); they are withdrawn too, because no public file supports them. | "No return figure is quoted. The grading was wrong, and I found it." |
| **endQ3 in-play Brier 0.1191 "inside Pinnacle's range"** | Two features computed from Q4 data (`halftime_pace_shift`, `trailing_team_q4_usg_hhi`) let the model peek at the quarter it predicts. Cited source file actually reports 0.1354, not 0.1191. | "Leak-free walk-forward endQ3 Brier ~0.141, after removing a Q4 feature leak I found in my own pipeline." |
| **+54.57% ROI / 78.11% hit rate on 55,073 in-play bets** | Graded against an L5 rolling-average line proxy, not real sharp closes. L5 lines are softer than Pinnacle/DK. | "L5-proxy model-quality ceiling only. No realized-ROI estimate quoted; nothing counts until graded against real closing lines (no such reading exists as of 2026-10-19). Not a tradeable result." |
| **+8.94pp aggregate CLV** | Circular: computed on the same model-unused, devig-direction corpus. No Pinnacle closing-line archive existed at computation time. | Do not quote a CLV figure. "Real sharp-book CLV can't be measured yet; I built the methodology that will measure it." |

Root causes documented in `docs/KNOWN_LIMITATIONS.md` (retraction table). Proof artifacts
in `docs/JOB_EVIDENCE_PACKET.md` section 4.

---

## Validation gaps: what is NOT yet measured

### Sharp-book CLV -- no reading yet (as of 2026-10-19)

No historical Pinnacle closing-line archive is publicly available. The Pinnacle scraper daemon
(`scripts/pinnacle_scraper.py`) was built to accumulate closes from October 2026; no Pinnacle-close
reading exists as of 2026-10-19. Until that gate runs, **vs-close CLV is UNPROVEN**. No real-money bet is justified on unverified CLV.

What exists now is a private walk-forward graded against DK/FD/MGM/BetRivers archives (8,360 bets reported, part of a
season). No return reading is drawn from it.

### In-game: a Brier comparison exists, closing-line value does not

The comparison with the live price in section 2 is done for MLB, and the model is behind. Closing-line value asks a
different question (was the recorded price better than the closing price?), and no in-game reading of it exists.
The desk has recorded prices on paper since 2026-10-06. As of 2026-10-23, 0 of 61 judged games passed its checks and every
scoreboard cell read INSUFFICIENT ([paper desk record](../PAPER_DESK_RECORD.md)).

### Video features: no measured forecast lift

Features from broadcast video are joined to the prop-model input table, but I have found no measured forecast lift from
them. An earlier version gave this as SHAP importance ~0. That was not a measurement: the recorded lift file is private
and says `has_cv_data = false`, so no video data was in it. The planned retrain did not run, and the pipeline that made the
features has been paused since 2026-09-17.

An earlier version also argued that low cost (about $0.48 per game, an estimate that was not re-measured) was an advantage
over tracking contracts. No source supports the contract prices, so the argument is withdrawn. "About 4% of players
attributed correctly" was an early estimate with no published sample. The newer football work has its own page with its own
limits: [FOOTBALL_TRACKING.md](../FOOTBALL_TRACKING.md).

**Do not claim:** "video features give me something sportsbooks lack."
**Do claim:** "The features exist. Whether they help a forecast has not been shown."

### Possession simulator: structure checked, prices not

In the player-level possession Monte Carlo (`src/sim/basketball_sim.py`, private) teammates share the same chances, so
a small negative correlation comes out of the mechanics. An early build printed about -0.10; no output file for that run
is published. Same-game combinations are priced from the same simulated games, so they agree with each other. I have no
real same-game prices to test them against, and **no return on them is claimed.**

---

## Execution layer: paper only, real-money default-DENY

All sizing, routing, and P&L tracking runs in **paper / units only**. No real money has
been placed. The system's real-money gate is hard-coded default-DENY:

- `src/prediction/betting_portfolio.py`: fractional-Kelly sizing, drawdown kill-switch,
  isotonic-calibrated inputs. The correlation matrix is filled, but the bet selector does not pass the open
  exposure, so the penalty has no effect and bets are sized as independent.
- `src/betting/pnl_ledger.py`: append-only ledger, cross-platform file locking, atomic
  writes. Records paper outcomes only.
- `api/risk/status`: live drawdown kill-switch, engages automatically.
- All six gates in [GO_LIVE_GATES.md](../GO_LIVE_GATES.md) must pass before a real order is
  considered, and then a person decides. None had passed as of its last update.

**Do not imply any P&L track record.** There is no verified leak-free profitable edge
and zero real money placed.

---

## Errors I found in my own work

- Built three independent harnesses that **debunked the +18.38% ROI** and traced the artifact
  to specific lines of grader code.
- Found and removed a **Q4 lookahead leak** in the win-prob features; documented it.
- Caught a **0.79-CV vs 0.06-holdout overfit**; hard-corrected it in
  `src/prediction/prop_cv_split.py`.
- Ran a **full-season walk-forward + PBP replay** that produced two clean negative results (no
  gain over the close in the first; a win-probability Brier worse than a coin flip, with no market comparison, in the second)
  and documented them.
- Ran a **4-sport / 6-corpus edge hunt** that caught own full-sample lifts sign-flipping
  out-of-sample -- and published the REJECT table.
- Found that the soccer forecasts could see results from **earlier the same day** (2026-12-27) and labelled the row
  provisional until it is run again.

---

## Summary in three points

1. **Pregame:** the model trails the devigged close on MLB moneyline and soccer O/U 2.5 (provisional) and cannot be
   separated from it on 372 NBA games. 0 of 60 candidate signal classes shipped.
2. **In-game:** adding the score improves a static forecast (stricter re-run: NBA 0.2188 to 0.1632, MLB 0.2490 to
   0.1280), mostly because of the score itself. Against the live MLB price the model is behind.
3. **Execution:** paper units only, no real order ever placed, and no record of returns to show.

---

## Where to look in the repo

- `python -m scripts.platformkit.eval_gate.verify_public` -- recomputes the soccer row on a public clone and names the
  rows that need private data.
- `docs/JOB_EVIDENCE_PACKET.md` -- the single truth source; every claim + do-not-claim list.
- `docs/KNOWN_LIMITATIONS.md` -- retraction table + validation gaps.
- `docs/MARKET_EFFICIENCY_PROOF.md` -- the 4-sport / 6-corpus efficiency proof + REJECT table.
- `.claude/rules/no-edge-claims.md` -- the calibration-not-edge honesty rule.
- `scripts/platformkit/edge_hunt_scoreboard.py` -- reproduce the pregame REJECT table.
- `scripts/platformkit/beat_the_close_scoreboard.py` -- reproduce the pregame table above.
- `scripts/platformkit/ingame_scoreboard.py`,
  `scripts/platformkit/proof_nba/ingame_accuracy.py`,
  `scripts/platformkit/proof_mlb/ingame_accuracy.py` -- the first in-game measurements.
- `src/prediction/walk_forward_backtester.py` -- per-fold leak guard.
- `tests/test_ingame_leak_free.py` -- truncation-invariance leak test.
- `scripts/validate_calibration_multicorpus.py` -- multi-corpus calibration gate.
- `src/loop/gate.py` -- the ship gate (WF + permutation + ablation + FDR).
- `src/prediction/prop_cv_split.py` -- the self-caught 0.79-vs-0.06 overfit and fix.
- `data/cache/gate1_full_analysis.json` -- private file of an earlier unfiltered backtest; no return is quoted from it.
- `data/cache/pregame_oof.parquet` -- the walk-forward OOF measurement (byte-verified
  OOF predictions; the headline holdout MAE comes from `scripts/verify_production_mae.py`).
