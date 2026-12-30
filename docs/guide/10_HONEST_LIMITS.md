# 10 - Honest Limits: What May and May Not Be Claimed

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

> **Single truth source.** Every claim in this guide traces back to
> [docs/JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md), the adversarially-audited
> record. Read it first. When in doubt, defer to it.
>
> **Honesty rule.** The retracted numbers (+18.38% / 0.119 / +54% / 78.11 / 8.94 / 54.57)
> are measurement artifacts. They appear here ONLY inside the retraction section below,
> never as live results. Rule source: .claude/rules/no-edge-claims.md *(private repository)*.

---

## The single most important statement in this guide

The calibrated model **TRAILS** the devigged close on MLB moneyline (+0.0039 Brier, 95% CI [+0.0028, +0.0051]) and soccer O/U 2.5 (+0.0076, [+0.0059, +0.0092]) and is indistinguishable from it on NBA moneyline at an underpowered n=372 (corrected 2026-10-06 from DM_RECOMPUTE_2026-09-24) on team-strength
markets (NBA/MLB moneyline, soccer O/U). It does **NOT beat** the close pregame. The market
is efficient; every candidate pregame edge was tested on >= 2 independent corpora and
correctly REJECTED. This is the expected, correct result for an efficient market, and the
instrument that proves it is the credential, not a failure.

---

## What you MAY claim (verified, leak-free, scoped)

### 1. Pregame calibration: we match or trail the efficient close

A 4-sport / 6-corpus real-data edge hunt ran every candidate signal through the full
leak-free gate (expanding walk-forward, truncation-invariance, null-shuffle permutation,
Benjamini-Hochberg FDR, clustered Diebold-Mariano vs the close, >= 2 independent corpora).
The results:

```
Sport       Market        Metric  N       Our model   Close     Gap       Standing
---------------------------------------------------------------------------
NBA         moneyline     Brier   372     0.1735      0.1672    +0.0063   MATCH (underpowered)
MLB         moneyline     Brier   13,992  0.2429      0.2390    +0.0039   TRAILS
Soccer      O/U-2.5       Brier   7,558   0.2465      0.2390    +0.0076   TRAILS
NBA         total O/U     RMSE    372     19.17       18.11     +1.06     BEHIND (freshness)
MLB         total O/U     RMSE    1,679   4.72        4.44      +0.28     BEHIND (freshness)
Tennis ATP  match-win     Brier   7,374   0.2177      0.2028    +0.0149   BEHIND (freshness)
```

NBA moneyline is indistinguishable from the close at an underpowered n=372; MLB moneyline and
soccer O/U 2.5 trail by small margins whose 95% CIs exclude 0. Totals and ATP trail by the
**freshness gap** -- same-day information (injuries, starting pitchers, weather) the model
cannot see; this is a data-bound limit, not a model defect.

The NBA close in this table (0.1672) uses the proportional devig. Section 3 uses the Shin devig, which
gives 0.1666 on the same 372 games.

**Claim this as:** "The calibrated model trails the devigged close by small margins on MLB moneyline
and soccer O/U 2.5, and cannot be separated from it on NBA moneyline at n=372. It beats the close
nowhere."

### 2. In-game conditioning: the one measured calibration win

Fusing the pregame rating prior with the realized mid-game state sharpens the win-probability
forecaster:

- NBA: Brier 0.209 -> 0.159 (real-corpus OOS)
- MLB: Brier 0.241 -> 0.126 (real-corpus OOS)
- The first published values did not reproduce in the [stricter re-run](../evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA 0.219 -> 0.163, MLB 0.249 -> 0.128.

Proof files: `scripts/platformkit/ingame_scoreboard.py`,
`scripts/platformkit/proof_nba/ingame_accuracy.py`,
`scripts/platformkit/proof_mlb/ingame_accuracy.py`. `edge_claimed = False` throughout.

**Important scope:** this is forecaster quality / calibration, not a dollar edge. A live
book also sees the score. Against the contemporaneous Kalshi price on the same ticks the in-game models are BEHIND (MLB Brier 0.2377 vs 0.2067, soccer 0.2279 vs 0.1427; [Gate A-0](../evidence/ingame/GATE_A0_2026-09-14.md), on a corpus that later failed the join-integrity check; the segmented MLB revision keeps the direction; soccer has not been re-established), and no $ claim follows.

**Claim this as:** "In-game conditioning is the one measured, calibrated win: fusing the
pregame prior with mid-game state sharpens the win-prob forecaster by ~0.05-0.12 Brier
(real-corpus OOS). Calibration only -- the book sees the score too."

### 3. Held-out moneyline test and full-season walk-forward: neither beats the close

The NBA held-out test and the 2025-26 season backtest (truncation-invariance proven) show:

- Brier 0.1735 (MOV-Elo model) vs 0.1666 (Shin-devigged close), n=372 held-out games, 95% CI
  of the gap includes 0 (underpowered);
  the earlier full-season pair was withdrawn 2026-09-14
- Season backtest: spread/total pregame CLV ~= 0 (corr-with-outcome = 0.001; explains 0.13%/0.29% of the move)

**Claim this as:** "On 372 held-out NBA games the MOV-Elo model scores Brier 0.1735 vs 0.1666 for
the Shin-devigged close. The 95% CI of the gap includes 0 and the test is underpowered; the model
does not beat the market. Season-backtest CLV ~= 0. An honest validation framework
is supposed to produce this result."

### 4. Every candidate signal correctly REJECTED

Every schedule / fatigue / form / h2h / totals candidate was REJECTED on >= 2 independent
corpora. Signals that looked positive full-sample **sign-flipped** out-of-sample -- the
overfit signature, caught in real time by the gate.

This is a SUCCESS: it means the gate works and the surviving claims can be trusted.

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
| **+18.38% pregame ROI** (also +15.04% flat; per-stat splits BLK +26% / STL +17%) | Market-follow grading artifact. The grader bets the market's own devigged direction, never reads the model. Priced at flat -110 fiction. Filters tuned in-sample on the same file. Model vs real closes: ~-2% unfiltered (`gate1_full_analysis.json`). | "Break-even-minus-vig vs real closes (~-2% to -5%). No dollar/ROI edge is claimed -- the earlier 'AST ~+4-5% durable edge' is retracted (2026-07-21, regime-dependent)." |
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

What exists now: a walk-forward graded against DK/FD/MGM/BetRivers archives (8,360+ bets),
sufficient for the current honest read (break-even-minus-vig) but not a multi-season sharp-line
sample.

### The in-play CLV gap

NBA offseason means no liquid in-play closing prices exist at testing time. In-game
conditioning is measured as sharper than a static pregame prior (Brier, OOS real-corpus) but **not** on
vs-close CLV for the in-game layer. The distinction matters: calibration shows the
forecaster is sharper; CLV would show whether that sharpness translates to a market
advantage when a live book also sees the score. That test awaits in-season liquid prices.

### CV features: plumbing built, edge NOT demonstrated

CV-derived features (spatial / behavioral / biomechanical from broadcast video) are wired
into the feature matrix and fully plumbed. They do **NOT** yet move the model:
`cv_lift_report.json: has_cv_data = false`; SHAP ~= 0 in production prop models.

The moat thesis is the **cost barrier** (about $0.48/game at ~6 hours of compute, an estimate that was not re-measured, vs six/seven-figure optical-tracking
contracts), not a demonstrated predictive edge. Per-player CV attribution is ~4% accurate;
MOTA/IDF1/positional-RMSE are not benchmarked against labeled ground truth.

**Do not claim:** "CV features are a betting edge sportsbooks lack."  
**Do claim:** "CV features are wired in as a credible future edge; they don't yet move the
model (SHAP ~0). Complete plumbing and an honest thesis, not a demonstrated advantage."

### Possession sim: structure validated, betting edge NOT claimed

The player-level possession Monte Carlo (`src/sim/basketball_sim.py`) is validated on
structure -- teammate correlation rho ~= -0.10 emerges correct from the mechanics without a
hand-tuned matrix. Same-game-parlay pricing is structurally coherent. **No SGP ROI is
claimed.** No real SGP price capture exists to grade against.

---

## Execution layer: paper only, real-money default-DENY

All sizing, routing, and P&L tracking runs in **paper / units only**. No real money has
been placed. The system's real-money gate is hard-coded default-DENY:

- `src/prediction/betting_portfolio.py`: fractional-Kelly sizing, drawdown kill-switch,
  correlation-penalty, isotonic-calibrated inputs -- all wired but gate is DENY.
- `src/betting/pnl_ledger.py`: append-only ledger, cross-platform file locking, atomic
  writes. Records paper outcomes only.
- `api/risk/status`: live drawdown kill-switch, engages automatically.
- Human gates required before any real-money flip: verified sharp-book CLV over a
  multi-season sample, real-money review, autostart confirmation.

**Do not imply any P&L track record.** There is no verified leak-free profitable edge
and zero real money placed.

---

## The self-caught leaks ARE the pitch

Every item above is evidence of senior validation discipline, not a failure:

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

The pitch: "I build ambitious systems and then build the instruments that disprove my own
hype. Here is exactly what works and exactly what I have not yet validated."

---

## Summary: the three-sentence honest position

1. **Pregame:** markets are efficient; the calibrated model matches (NBA moneyline, underpowered)
   or trails (MLB moneyline, soccer O/U 2.5) the devigged close and does not beat it; every candidate edge was correctly REJECTED on
   >= 2 corpora.
2. **In-game:** the one measured calibration win is in-game conditioning (NBA Brier 0.159
   vs pregame 0.209; MLB 0.126 vs 0.241); calibration only, `edge_claimed=False`, vs-close
   CLV is unproven pending liquid in-season prices.
3. **Execution:** paper/units only; real-money gate is default-DENY; no P&L track record.

---

## Where to look in the repo

- `docs/JOB_EVIDENCE_PACKET.md` -- the single truth source; every claim + do-not-claim list.
- `docs/KNOWN_LIMITATIONS.md` -- retraction table + validation gaps.
- `docs/MARKET_EFFICIENCY_PROOF.md` -- the 4-sport / 6-corpus efficiency proof + REJECT table.
- `.claude/rules/no-edge-claims.md` -- the calibration-not-edge honesty rule.
- `scripts/platformkit/edge_hunt_scoreboard.py` -- reproduce the pregame REJECT table.
- `scripts/platformkit/beat_the_close_scoreboard.py` -- reproduce the MATCH/BEHIND table.
- `scripts/platformkit/ingame_scoreboard.py`,
  `scripts/platformkit/proof_nba/ingame_accuracy.py`,
  `scripts/platformkit/proof_mlb/ingame_accuracy.py` -- the in-game calibration win.
- `src/prediction/walk_forward_backtester.py` -- per-fold leak guard.
- `tests/test_ingame_leak_free.py` -- truncation-invariance leak test.
- `scripts/validate_calibration_multicorpus.py` -- multi-corpus calibration gate.
- `src/loop/gate.py` -- the ship gate (WF + permutation + ablation + FDR).
- `src/prediction/prop_cv_split.py` -- the self-caught 0.79-vs-0.06 overfit and fix.
- `data/cache/gate1_full_analysis.json` -- the -2.00% unfiltered vs-close result.
- `data/cache/pregame_oof.parquet` -- the walk-forward OOF measurement (byte-verified
  OOF predictions; the headline holdout MAE comes from `scripts/verify_production_mae.py`).
