# CourtVision for a trading desk -- the one-page brief

**Neel Shah** -- three years of data-science coursework at the University of Iowa -- [resume (PDF)](assets/NeelShahResume.pdf) -- [neeljshah22@gmail.com](mailto:neeljshah22@gmail.com) -- [GitHub](https://github.com/neeljshah/court-vision) -- [LinkedIn](https://linkedin.com/in/neeljshah22) -- [live analytics site](https://neeljshah.github.io/court-vision/)

> **Status (2026-12-30):** current. The paper record stops at 2026-10-23, its last published summary.

CourtVision makes probability forecasts for NBA, MLB, soccer and tennis and scores them against market prices. This page
says, in desk terms, where the forecasts stand, what is still open, and what you can check in five minutes. Each figure
comes from [EVIDENCE.md](../EVIDENCE.md), [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md),
[MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md), [GO_LIVE_GATES.md](GO_LIVE_GATES.md) or a memo linked beside it.
No return is claimed anywhere. A check looks for five of the six withdrawn figures and for betting-advantage wording on the
site's pages; Markdown pages like this one are covered by command 2 in section 6, for chosen figures only.

**The answer in four lines**

| Question | Answer |
|---|---|
| Better than the closing price? | No, on any of six markets |
| Better than the live price? | No. On 177 cleaned MLB games it is behind by 0.0170 Brier (95% interval 0.0083 to 0.0254) |
| A forward record? | 130 games served on paper, 61 judged, 0 with complete enough records. No verdict |
| Recomputable by you? | One row: 7,558 soccer forecasts, with their closing prices |

**On this page:** [pricing](#1-pricing-quality-against-the-market) - [what exists](#2-what-exists-and-what-it-is-evidence-of) -
[paper record](#forward-record-update-2026-10-23) - [what is not shown](#3-what-is-not-shown----read-before-the-call) -
[what runs next](#4-what-runs-next-with-dates) - [verify it](#6-five-minute-verification-public-clone-no-private-data)

## 1. Pricing quality against the market

**Pregame, leak-free walk-forward, scored against the devigged close on the same outcomes**
(source: [MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md) for the rows; the game-clustered
intervals, Diebold-Mariano p-values and verdicts for the three win-market rows are from the
[2026-09-24 recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md), which reproduces each row to four decimals from the harness's own
functions before attaching the interval; the NBA close is Shin-devigged there, 0.1666, where the proof
page prints the proportional-devig close, 0.1672, on the same 372 scored games):

| Sport | Market | Metric | Devig method | N | Model | Close | Gap | Standing |
|---|---|---|---|---|---|---|---|---|
| NBA | moneyline | Brier | Shin | 372 | 0.1735 | 0.1666 | +0.0069, 95% CI [-0.0038, +0.0175], DM p 0.20 | MATCHES_CLOSE (CI includes 0; underpowered: MDE 0.0152) |
| NBA | total O/U | RMSE | not recorded | 372 | 19.17 | 18.11 | +1.06, no interval | BEHIND |
| MLB | moneyline | Brier | proportional | 13,992 | 0.2429 | 0.2390 | +0.0039, 95% CI [+0.0028, +0.0051], DM p 3.6e-12 | TRAILS_CLOSE (small, measurable) |
| MLB | total O/U | RMSE | not recorded | 1,679 | 4.72 | 4.44 | +0.28, no interval | BEHIND |
| Soccer | O/U 2.5 | Brier | proportional | 7,558 | 0.2465 | 0.2390 | +0.0076, 95% CI [+0.0059, +0.0092], DM p 1.1e-19 | TRAILS_CLOSE (small, measurable; provisional, see below) |
| Tennis (ATP) | match-win | Brier | not recorded | 7,374 | 0.2177 | 0.2028 | +0.0149, no interval | BEHIND |

Reading: the model scored better than the close nowhere. On NBA winner the gap cannot be told apart from zero, and a gap
the size of the MLB one could not be seen at n=372. On MLB winner and soccer O/U 2.5 the close is measurably sharper: the
gaps are 1.6 and 3.2 percent of the close's Brier. Totals and ATP trail by more. Late information may explain part of that;
its contribution was not isolated.

**The soccer row is provisional.** The published run let a forecast use results of matches played earlier on the
same day. A private diagnostic that removes this still trails the close by about 0.0074. A corrected public run is
pending ([known limitations](KNOWN_LIMITATIONS.md)).

The NBA price comes from saved ESPN odds; it is not established that it is the final one.

**Candidate signals.** None of 60 catalogue classes shipped. Only the verdicts were kept, so no family-wide test can be
made now, and not every candidate went through the same tests. On the NBA schedule signals, full-sample gains changed sign
between the two halves of the 2026 season ([reject table](MARKET_EFFICIENCY_PROOF.md),
[multiplicity memo](evidence/MULTIPLICITY_MEMO_2026-09-22.md)).

**In-game, against the live market reference on paired ticks** (source: [EVIDENCE.md](../EVIDENCE.md) sections B and C):

| Checkpoint | Model vs market | Verdict |
|---|---|---|
| **MLB win probability, Kalshi in-play, cleaned data** ([paired test](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)) | Brier 0.1691 vs 0.1522, model minus market +0.0170 [+0.0083, +0.0254], 177 games | BEHIND (the current result) |
| MLB win probability, the first run (Gate A-0) | Brier 0.2377 vs 0.2067, model minus market +0.0310 [0.0170, 0.0454], 227 games | BEHIND; superseded, its files mixed games and failed the join check |
| Soccer, the first run (Gate A-0) | Brier 0.2279 vs 0.1427, 51 games | BEHIND; superseded for the same reason. The cleaned sample has 11 games: no verdict |
| NBA end of Q1, win probability | Brier 0.2006 vs 0.1922, market minus model -0.0084 [-0.0161, -0.0008], n=1,592 | MARKET_SHARPER_PROVISIONAL |
| NBA halftime / end Q3 / Q4 under 5:00 | market minus model -0.0040 / +0.0011 / +0.0019, all CIs include 0, n=1,593 | UNDERPOWERED |
| MLB total runs, end of innings 6 / 7 / 8, CRPS | market minus model 0.6392 / 0.7327 / 1.4201, CIs exclude 0, n=49-55 | MODEL_SHARPER_PROVISIONAL: small, looked at afterwards, and from data that later failed the join check. Not evidence of doing better than the market |
| Soccer home-win probability, minute 60 / 75 | market minus model -0.0931 / -0.1075, n=22 / 17 | UNDERPOWERED, same data fault |

The subtraction order follows each source: in the first three rows a positive number means the market is closer, and in
the other four a negative number does. The re-run on the split data that [gate G2](GO_LIVE_GATES.md) asks for is open.

**Against my own fixed pregame forecast (not the market)**, stricter re-run of 2026-09-04: NBA 0.219 -> 0.163 on 1,313 games
and MLB 0.249 -> 0.128 on 23,279 ([record](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)). The score alone gives 0.172 and 0.128, about 84% of the NBA gain. The
first published values, NBA 0.209 -> 0.159 and MLB 0.241 -> 0.126, did not reproduce.

**Player props, NBA, production model, chronological holdout of 20,354 player-games:** MAE PTS 4.83,
REB 1.92, AST 1.39, FG3M 0.89. Accuracy only; no market comparison exists for these.

## 2. What exists, and what it is evidence of

- **A forecast made from public box scores and schedules:** gaps of +0.0069,
  +0.0039 and +0.0076 Brier to the devigged close on NBA moneyline, MLB moneyline and soccer O/U 2.5
  respectively; the NBA gap cannot be told apart from zero at n=372, the MLB and soccer intervals
  exclude zero, and totals and ATP trail by more
  ([recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md), [MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md)).
- **In-game models** that improve on my own fixed pregame forecast. Where a live price was measured on enough clean games
  (MLB), it is sharper than they are ([EVIDENCE.md sections B and C](../EVIDENCE.md)).
- **Devig:** four methods implemented from scratch, including the Shin (1992) model through a
  stable bisection solver, wired into the private engine's API (source not in this repository;
  [JOB_EVIDENCE_PACKET section 2C](JOB_EVIDENCE_PACKET.md)).
- **Checks a desk would recognise** ([eval_gate/](../scripts/platformkit/eval_gate/) is public): splits by date with a date
  check per fold, a test that cuts off future events (one mid-game cut of one game), a two-data-set rule for changes,
  Diebold-Mariano tests clustered by game, Benjamini-Hochberg correction, a smallest detectable effect for the rows that
  have an interval ([power page](evidence/POWER_PAGE_2026-09-22.md)), and thresholds fixed in dated code
  ([thresholds.py](../scripts/platformkit/execution/thresholds.py)).
- **Execution controls, paper only, published as readable source (not runnable from this
  repository):** a full order lifecycle whose live path is unreachable behind two gates
  plus a hard refusal in the code, a venue fee model that fails closed, a circuit breaker gated on the median, a CLV ledger that filters off-market prices without
  changing the record and whose writer passed a two-process write test
  ([EVIDENCE.md section G](../EVIDENCE.md)); the API kill switch that fails closed is in the
  private engine, status in [GO_LIVE_GATES.md](GO_LIVE_GATES.md) G4.
- **An automatic page check:** the site QA run fails when one of five retracted figures appears outside retraction
  framing in the exported pages; it does not cover Markdown or block the deploy
  ([HONESTY_SYSTEM.md](HONESTY_SYSTEM.md)).

## Forward record update (2026-10-23)

This is the last published summary of the forward record.

The forward paper series has run since 2026-10-06, with a schedule on 14 of the 17 days to 2026-10-22 (the 2026-10-05 version of this page said it had
not started). All numbers come from
[JOB_EVIDENCE_PACKET.md section 5](JOB_EVIDENCE_PACKET.md#5-forward-paper-record-2026-10-06--2026-10-22-as-of-2026-10-23), which carries the receipt paths under
`docs/evidence/forward/`. PAPER ONLY.

- **Served:** 130 Kalshi in-game games on prospective schedules over 2026-10-06 to 2026-10-22 (mlb 16,
  nba 39, nfl 4, soccer 24, tennis 30, ncaaf 17). There was no schedule on 10-11, 10-17 or 10-18:
  the laptop was dark.
- **Nights:** 13 receipts, 4 COMPLETE (10-12, 10-16, 10-21, 10-22) and 9 PARTIAL. 10-13 and 10-14 lost their scoreboard to a
  time limit; the limit was raised and a faster scorer landed on 2026-10-23. Night 10-15 was not run. Night 10-20 failed
  because of a shortened copy of the version history; its rerun on 2026-10-23 is COMPLETE. Games that finished while the
  laptop was off are unsettled and unscored (all 26 on 10-10, 6 of 7 on 10-21, 3 of 3 on 10-22). Day by day: [PAPER_DESK_RECORD.md](PAPER_DESK_RECORD.md).
- **Scoreboard:** every cell is INSUFFICIENT against the 30-game floor. Arm A is the venue mid, not
  a devigged price. The fitted arms scored ticks on two nights only (10-06 and 10-09), none since, before the 10-20 rerun added one MLB game.
  Pooled C-minus-A Brier for MLB (descriptive, no interval; positive means the model trails the mid):
  +0.2073 on 4 games, -0.0648 on 3 and +0.0283 on 1, across three seals, before the 10-20 rerun; with it, the 10-22 roll-up
  ([cumulative/2026-10-22.md](evidence/forward/cumulative/2026-10-22.md)) reads +0.0989 on 2 games for the third seal.
  That is no verdict in either direction. The roll-up skips the one NFL game the fitted arms scored (10-06): Brier 0.9895 in
  each of three segments, against about 0.12, 0.04 and 0.01 for the mid ([scoreboard](evidence/forward/scoreboard/2026-10-06.json)).
- **Qualification:** 0 of 61 judged games passed (through 2026-10-22). Every one failed the coverage and linkage checks. In
  one replayed game part of the coverage failure came from the check's own reservation rule; without it that game still
  covers only 87.9%, under the 90% floor ([replay](evidence/harness/S831_PATH_PROOF_2026-10-22.md)). Other causes: gaps in
  the trade and game-state records, a sleeping laptop, and outages of the forecast recorder.
- **Fill realism:** counts only, unqualified tape: 188 fills credited at a 5 s quote life and 732 at
  30 s (10-08 to 10-22). Every fee-netted markout cell in the receipts is INSUFFICIENT.
- **NBA from 2026-10-20:** seven regular-season games were served from 10-20 to 10-22 under the rules sealed on 2026-10-07.
  Three of them have scored cells (two on 10-20 after the rerun, one on 10-21), for the market's own middle price and its
  lagged version only. Every cell is INSUFFICIENT. The fitted models wait for about 20 settled regular-season games. The
  recorder was down from 04:58Z on 10-21 to 19:55Z on 10-23. An NBA-specific draft of the rules exists; the desk used the
  consolidated ones.
- **Gate G6** (eight weeks of fee-netted shadow markout) has not started as of 2026-10-19 (zero weeks collected): the
  desk runs, but fill realism is counts-only, every fee-netted markout cell in its receipts is INSUFFICIENT, and no qualifying series exists yet. No game has qualified in
  any sport.

## 3. What is not shown -- read before the call

- **No model better than the close before the game, and none shown to be better than the live price.**
  The one MODEL_SHARPER_PROVISIONAL row (MLB total runs, n=49-55) is a small-sample retrospective
  diagnostic recorded in EVIDENCE.md; it is not treated here as evidence of market outperformance. No dollar,
  ROI or return figure is claimed; retracted figures appear only inside retraction framing. Six
  earlier headline figures were retracted after the project's own instruments traced each one to
  a leak or a grading artifact; an overfit and a regime-dependent assists claim were withdrawn as well
  ([the six figures, packet section 4](JOB_EVIDENCE_PACKET.md), [the retraction record](evidence/retraction-story.md)).
- **Forward record: running since 2026-10-06, no verdict yet.** 130 prospective games served through
  2026-10-22, every scored cell below its 30-game floor (details in the update above). The consolidated
  scoreboard pre-registration, `PREREG_2026-10-07.json`, was sealed 2026-10-07 and covers every served
  sport, NBA included; `PREREG_2026-10-23.json` replaced it from 2026-10-23. Six go-live gates were pre-registered on 2026-09-17
  ([GO_LIVE_GATES.md](GO_LIVE_GATES.md)). Gate G6 requires at least eight consecutive weeks of
  shadow maker quoting, fee-netted markout positive with a game-clustered 95 percent interval
  excluding zero, on at least two independent market families, with a pre-registered single-game and single-week
  concentration check and a calendar-half sign-flip reject. Gate G6 itself (eight weeks of fee-netted
  shadow markout) has not started as of 2026-10-19 (zero weeks collected). The fee-aware paper sizing policy returns
  zero because every cell is refused (the in-game result is underpowered, the second corpus is
  unsealed); it has no caller ([S400 memo](evidence/harness/S400_paper_sizing_2026-09-22.md)).
- **No live order path exists.** No real order has ever been placed.

## 4. What runs next, with dates

- In-game capture (Kalshi order books plus game state) is scheduled under prospective, committed
  schedule files; the earliest records its selection at 2026-09-22T03:03Z
  ([schedules](evidence/forward/schedules/)).
- NBA in-game scoring through night 2026-10-22 ran under the consolidated scoreboard pre-registration
  `PREREG_2026-10-07.json`, sealed 2026-10-07, which covers every served sport (arm A and B_lag cells
  so far; every cell below the 30-game floor); later nights fall under its successor,
  `PREREG_2026-10-23.json`. The NBA-specific draft ([S382 draft r1](evidence/ingame/S382_NBA_PREREG_DRAFT_r1_2026-09-21.md))
  was not sealed on its own.
- The G6 maker-quoting series (eight weeks, fee-netted markout) has not started as of 2026-10-19 (zero weeks collected): a
  markout series needs qualified tape, and 0 of 61 judged games have qualified (through 2026-10-22). Its verdict is published on
  schedule whether or not the gate is met; the pre-registered expected year-end outcome is
  "G6 not met, N weeks collected" ([GO_LIVE_GATES.md](GO_LIVE_GATES.md)).

## 5. How to read the rest

[EVIDENCE.md](../EVIDENCE.md) is the claim-to-artifact index. [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md)
is the adversarially audited narrative with the retired-figures list. [RECEIPTS.md](../RECEIPTS.md) holds
the benchmark rows, each checked by opening the committed JSON it names, and [REPRODUCE.md](../REPRODUCE.md) lists the
commands that re-check the showcase artifacts on a fresh clone.

## 6. Five-minute verification (public clone, no private data)

Run from the repository root of a fresh clone with Python 3.10+, numpy and pytest. On 2026-12-30 the five commands were
run on the working copy of the public tree; the printed result is beside each.

| # | Command | Expected | What it checks |
|---|---|---|---|
| 1 | `python -m scripts.platformkit.eval_gate.verify_public` | the soccer row recomputed: model 0.24653, close 0.23896, gap 0.0075757 | 7,558 published forecasts scored again against the closing price. It does not make the forecasts again |
| 2 | `python -m scripts.platformkit.eval_gate.claim_consistency --repo-root .` | `claim_consistency: 0 finding(s)`, exit 0 | the chosen figures in [CANONICAL_FIGURES.json](evidence/CANONICAL_FIGURES.json) agree on the pages it covers, and no withdrawn figure stands outside a withdrawal. It does not check every number |
| 3 | `python -m pytest scripts/platformkit/eval_gate/test_dm_recompute_pregame.py -q` | `4 passed` | the test behind the pregame intervals, on made-up data (the real rows are in the [recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md)) |
| 4 | `python -m pytest scripts/platformkit/eval_gate/test_shin.py -q` | `7 passed` | the Shin (1992) devig used for the NBA close |
| 5 | `python -c "from scripts.platformkit.execution.venue_fees import fee_kalshi_maker as m, fee_kalshi_taker as t; print(m(10, 0.50), m(1, 0.50), t(10, 0.50))"` | `0.05 0.01 0.18` | the venue fee schedule in [KALSHI_NOTE.md](KALSHI_NOTE.md): rounding once per order, maker coefficient a quarter of the taker one |

Not runnable on the public subset: the markout, paper-maker and CLV-ledger modules are published as
readable source but import private-tree modules; their definitions are on
[CLV_AND_MARKOUT.md](CLV_AND_MARKOUT.md). `scripts/platformkit/test_clv_ledger_io.py` does run
there: it covers the ledger writer's race fix and needs pytest.

---
**Navigate:** [README](../README.md) - [Evidence index](../EVIDENCE.md) - [Job Evidence Packet](JOB_EVIDENCE_PACKET.md) - [Doc map](INDEX.md)
