# In-Game & Pregame -- what's actually strong (and how I know)

> Honest framing up front: against **closing** betting lines the market is
> efficient -- so I treat this as **model accuracy and validation rigor**, not a
> betting edge. No edge is claimed. The full honest
> accounting is in [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

## In-game is the model's strongest signal -- as *calibration*

Observed mid-game state (a starter yanked in a blowout, a player in foul
trouble, an ejection) is information a pregame model structurally cannot see.
Conditioning on that state sharpens the win-probability forecast against a **static pregame
prior** (NBA Brier 0.209 -> 0.159, MLB 0.241 -> 0.126; the first published values did not reproduce in the [stricter re-run](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA 0.219 -> 0.163, MLB 0.249 -> 0.128). Most of that is the score itself: a
score-only forecaster reaches 0.172 (NBA) and 0.128 (MLB) ([INGAME_PROOF.md](INGAME_PROOF.md)).
Against the Kalshi in-play price on the
same ticks, measured on MLB and soccer only, the in-game models are **behind** (MLB Brier 0.2377
vs 0.2067, 227 games; soccer 0.2279 vs 0.1427, 51 games; corpus caveats in
[QUANT_BRIEF.md](QUANT_BRIEF.md)). An earlier player-prop comparison on this page was removed: it
has no public artifact. See [JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md).

The method is walk-forward fitting plus truncation-invariance tests (a feature at time *T* is
equal in value with or without future events). Most candidate signals were rejected.

> Honest limit: no real money has been placed and no in-play return is claimed.
> In-game is reported as a **calibration** result against a static prior only.

## Pregame -- an efficient market, honestly reported

Against real DK/FanDuel/MGM **closing** lines, the production prop model is
**roughly break-even-minus-vig** overall. The strongest candidate (assists)
was stress-tested hard -- and ultimately **retracted (2026-07-21)**: it was
regime-dependent (broke in the playoffs), and under the no-edge-claims rail
no ROI edge is claimed anywhere (see
[JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md)). Calibrating the other stats
moves them *toward* the line -- which is why "calibrate everything" converges
to break-even, and why I claim no edge.

## The methodology is the point

Walk-forward CV with per-fold leakage assertions / truncation-invariance
streaming tests / a multi-corpus calibration acceptance gate / shadow-logging
of passed *and* blocked bets / two-skeptic adversarial grading. These harnesses
caught my own flagship "+18% ROI" as a market-follow measurement artifact and a
Q4 data leak in my own metrics -- and I documented the honest numbers.
**Telling a real result from an artifact is the actual deliverable.**
