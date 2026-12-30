# Start here

CourtVision forecasts NBA, MLB, soccer and tennis games as probabilities and scores them against market
prices. No model here scored better than the closing price, and no betting edge is claimed. Pick the path that
fits your time.

## Five minutes

1. [README](../README.md): what was measured and the results table.
2. [Questions a reviewer asks](FAQ.md): fifteen short answers, each with its source.
3. [Withdrawn figures](https://neeljshah.github.io/court-vision/evidence/retractions/): what I took back, and why.

## Thirty minutes

1. [One-page brief for a trading desk or quant team](QUANT_BRIEF.md).
2. [Pregame pricing against the close](papers/PREGAME_VS_CLOSE_2026.md): models, method, intervals.
3. [Evidence packet](JOB_EVIDENCE_PACKET.md): sections 3 to 5 hold the numbers, the retired figures and the paper record.
4. [Known limitations](KNOWN_LIMITATIONS.md).
5. [The paper desk in October 2026](PAPER_DESK_RECORD.md), day by day: 130 games served, no verdict, and why.
6. [Football tracking](FOOTBALL_TRACKING.md): a separate work sample, with its checks and limits.
   [Basketball tracking](BASKETBALL_TRACKING.md) is in development, with no full-game result.

## A code review

1. [Architecture](../ARCHITECTURE.md): two diagrams, then the detail. It marks what is private.
2. [Date-ordered train and test splits](../scripts/platformkit/eval_gate/walkforward.py) and
   [its test](../scripts/platformkit/eval_gate/test_walkforward.py).
3. [Scorer against the close](../scripts/platformkit/eval_gate/score_vs_close.py) and
   [its test](../scripts/platformkit/eval_gate/test_score_vs_close.py).
4. [Removing the bookmaker's margin](../scripts/platformkit/eval_gate/shin.py) and
   [its test](../scripts/platformkit/eval_gate/test_shin.py).
5. [The check that stops documents disagreeing](../scripts/platformkit/eval_gate/claim_consistency.py).
6. [Run the public checks](../REPRODUCE.md). [One of them](../scripts/platformkit/eval_gate/verify_public.py) recomputes a results row.

Looking for one part of the system? [This table](INDEX.md#every-part-of-the-system-and-the-public-files-that-show-it)
lists each part, the public files that show it, and what is private.

The forecasting engine, the tracking code, the data and the trained models are private. Reviewers can ask for
read access: [neeljshah22@gmail.com](mailto:neeljshah22@gmail.com).

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
