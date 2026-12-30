# execution: fees, paper quotes and an order state machine

**Status (2026-12-30): current; paper only. No code here can place a real order.** The order code runs against a mock
exchange. The live client was never connected, and asking for it raises an error.

This folder is the public part of the paper-trading code. What the paper desk recorded, day by day, is in
[PAPER_DESK_RECORD.md](../../../docs/PAPER_DESK_RECORD.md). No qualifying result exists yet.

## The files

| File | What it does | Runs on a public clone |
|---|---|---|
| `venue_fees.py` | entry fees for Kalshi and Polymarket sports markets; raises an error for a venue whose schedule was not confirmed | yes |
| `thresholds.py` | the limits, fixed on 2026-07-15 before any forward measurement | yes |
| `circuit_breaker.py` | caps the number of paper records per day when the median closing-line value is negative or missing | yes |
| `executor/mock_exchange.py` | an exchange in memory: accepts, fills, rejects and cancels; standard library only | yes |
| `executor/lifecycle.py` | the order state machine: allowed transitions, one key per order so that a retry cannot send it twice | no, needs a private rate limiter |
| `executor/dryrun.py`, `executor/reconcile.py` | a dry run, and a comparison of my order book with the exchange's | no, need the private order-book replay |
| `markout.py` | how the mid price moved after a paper fill | no, needs a private statistics helper |
| `paper_maker.py` | paper quotes that count as filled only when the price trades through them | no, needs the private in-game feed |

## Run one thing

From the repository root (needs pytest):

```bash
python -m pytest scripts/platformkit/execution/executor/test_mock_exchange.py -q
python -m scripts.platformkit.execution.circuit_breaker
```

On 2026-12-30 these printed `9 passed` and `circuit_breaker self-check OK` on the public tree.

## The fees, as an example

For 10 contracts at a price of 0.50, with a payout of 1.00 each:

| Venue and role | Fee for the whole order | Formula |
|---|---|---|
| Kalshi, taker | 0.18 | 0.07 x C x P x (1 - P), rounded up to a cent once per order |
| Kalshi, maker | 0.05 | 0.0175 x C x P x (1 - P), rounded up the same way |
| Polymarket sports, taker | 0.125 | 0.05 x shares x P x (1 - P) |
| Polymarket sports, maker | 0 | none |

C is the number of contracts and P the price. The schedules were read on 2026-09-01 and may have changed since. The Kalshi maker ratio
was taken from an earlier note and not confirmed again; the file says so.

## Why the breaker uses the median

A few longshots can have a huge closing-line value and pull the mean far up. The rule therefore uses the median, and it was written
down before the forward record began. The definition of closing-line value is in
[CLV_AND_MARKOUT.md](../../../docs/CLV_AND_MARKOUT.md).

## What stands between this folder and real money

A live client that does not exist, a double switch in the code, the six gates of
[GO_LIVE_GATES.md](../../../docs/GO_LIVE_GATES.md), and a person's decision.
