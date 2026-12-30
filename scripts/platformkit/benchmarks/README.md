# benchmarks: my model against market prices, with saved outputs

**Status (2026-12-30): the code is current; the saved outputs are July 2026 trial runs.** The results to quote are in the
[evidence packet](../../../docs/JOB_EVIDENCE_PACKET.md), section 3, not here.

## What is here

| Folder | The question | What works without private data |
|---|---|---|
| `crps_market/` | At a fixed moment of a game, whose forecast was closer to the final result: mine or the price? | reading the five `last_run_*.json` files; `market_dist.py`, which fits a distribution to a set of price lines |
| `clv_replay/` | Did an earlier price differ from the same bookmaker's last price before the game? | `test_replay_mlb.py`, on hand-made rows |
| `sim_heatmap/` | In which game situations is the simulator worst calibrated? | 3 of its 6 tests; the other 3 read private files |

Run one thing, from the repository root (needs pandas, NumPy and pytest):

```bash
python -m pytest scripts/platformkit/benchmarks/clv_replay/test_replay_mlb.py -q
```

It printed `7 passed` on the public tree on 2026-12-30.

## What the saved runs say

Brier score, lower is better. The difference is market minus model, so **a negative number means that the market was closer**.

| Sport and moment | Games | Model | Market | Difference (95% interval) | Reading |
|---|---|---|---|---|---|
| NBA, end of quarter 1 | 1,592 | 0.2006 | 0.1922 | -0.0084 [-0.0161, -0.0008] | market closer, provisional |
| NBA, halftime | 1,593 | 0.1677 | 0.1638 | -0.0040 [-0.0098, +0.0015] | no verdict (the file's label: underpowered) |
| NBA, end of quarter 3 | 1,593 | 0.1233 | 0.1244 | +0.0011 [-0.0028, +0.0052] | no verdict (the file's label: underpowered) |
| NBA, 5 minutes left | 1,593 | 0.0938 | 0.0957 | +0.0019 [-0.0010, +0.0048] | no verdict (the file's label: underpowered) |
| Soccer internationals, minute 60 | 22 | 0.2961 | 0.2030 | -0.0931 [-0.1570, -0.0336] | no verdict (the file's label: underpowered) |
| Soccer internationals, minute 75 | 17 | 0.3719 | 0.2645 | -0.1075 [-0.1885, -0.0316] | no verdict (the file's label: underpowered) |

- The market was closer after the first quarter. At the other three NBA moments the interval includes zero.
- The NBA prices come from one capture window. The file marks its verdicts provisional for that reason.
- In soccer the market was closer at both moments. The label stays "no verdict" because 22 and 17 matches are below the minimum
  number that the code asks for.

The baseball runs use CRPS, a score for a whole distribution (lower is better):

- Total runs before the game, 300 games: model 2.9331, market 2.8808;
  difference -0.0523, interval [-0.1657, +0.0482]. No verdict.
- During the game, 10 cells with 20 to 55 games each: 7 have no verdict. The other 3, all total runs after the
  sixth inning or later, carry the label `MODEL_SHARPER_PROVISIONAL`. **Do not read that as better than the market.**
  The market distribution is rebuilt from a few quoted lines, and a quote may be up to ten minutes older than the score
  that the model already knows. On the cleaned win-probability data (177 games) the
  [market was closer](../../../docs/papers/INGAME_VS_MARKET_2026.md).

`last_run_ingame_nba_winprob.json` is a five-game trial, kept as a record.

## What needs private data

Recorded prices, play-by-play, the sport adapters (`domains.*`) and the simulator. Most scripts in `crps_market/` stop at
import on a public clone, because they load those adapters.
