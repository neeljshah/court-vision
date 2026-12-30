# What the AI Does, part two: simulation, calibration, live, signal search

> **Status (2026-12-30): a dated walkthrough, mid-2026, with results updated.** Steps 5 to 9 of
> [What the AI does](02_WHAT_THE_AI_DOES.md). For what may be quoted, use [10_HONEST_LIMITS.md](10_HONEST_LIMITS.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

## Step 5 -- Possession Monte Carlo simulation

This is the architectural centerpiece. Everything in steps 3 and 4 is an input to the
simulator; the simulator is what makes the outputs **coherent with each other**.

### The problem a simulator solves

If you price player props and the game moneyline from separate models, nothing prevents
them from contradicting each other. A player projected at 35 PTS but a team win-prob of
30% is internally inconsistent. The simulator eliminates that contradiction by generating
joint samples -- thousands of synthetic game paths where all players, all possessions, and
the final scoreline are drawn from the same process.

### How the simulator works

The implementation lives in `src/sim/basketball_sim.py`.

```
TeamModel.from_cache("BOS")
  -> loads player_rates.parquet + team_rates.json
  -> attaches role propensities, defensive ratings, recency weights, PBP assist network
  -> builds lineup sampling distribution from real stint minutes

simulate_game(home, away, n_sims=1000)
  -> for each simulated game:
       sample a starting lineup (from real stint-minute weights)
       for each possession:
         route to ONE player (weighted by usage per minute, role, creation propensity)
         sample shot zone (rim / paint / mid / 3) from that player's zone distribution
         apply per-zone make probability
         apply defender-suppression (opponent interior/perimeter defensive ratings)
         branch: made -> AST routing via real PBP assist network; missed -> OREB chain
         track pace, FTs, TOVs via team-level rates
       accumulate player totals
       at game end: record winner, scores, individual stat lines
```

The key calibration decision: teammates compete for the **same scoring pie** (a fixed
number of possessions per game, derived from pace). This means if player A takes more
possessions, player B gets fewer. A slightly negative teammate correlation comes out of the
mechanics rather than from a hand-tuned matrix. An early build printed -0.104, against +0.645
for an earlier simulator; no output file for either run is published.

### From simulation to all markets

```
simulate_game() -> GameSimResult
    |
    +-- moneyline:    fraction of sims won by each team
    +-- total O/U:    distribution of total points across sims
    +-- player props: distribution of each player's PTS/REB/AST/etc across sims
    +-- SGP pricing:  joint probability of multiple legs hitting (src/sim/sgp_from_sim.py)
                      = the fraction of sims where ALL legs hit simultaneously
```

Because everything comes from the same paths, a 4-leg same-game parlay is priced off the
simulated joint distribution, not the product of independent chances. The
correlation structure is inherited, not assumed.

Scope: the joint structure was checked in development only. The repo holds no real same-game
parlay prices, so these prices have never been tested against a market.

---

## Step 6 -- Calibration: Shin and Platt

Raw model probabilities are not the same as well-calibrated probabilities. A model that
says "60% win probability" should be right about 60% of the time, not 55% or 65%.

### Devigging (Shin 1992)

Before comparing model output to market prices, the market's implied probabilities must
be extracted from vigged (over-round) odds. The system implements four methods in
`src/prediction/devig.py`:

- **Proportional / additive**: divide by the overround (naive retail default).
- **Multiplicative**: log-odds shift that finds k such that sum(p_i^k) = 1.
- **Power**: n-th root before renormalizing.
- **Shin (1992)**: numerically-stable bisection solver for the insider-trading model.
  Recovers an estimate of z (the inferred fraction of informed bets) and loads the vig
  asymmetrically -- more onto the longshot to protect against informed flow. This is
  the production default (`POST /api/devig` defaults to `shin`).

The production version has unit tests in `tests/test_devig.py` (private). A public
implementation and its 7 tests are in `scripts/platformkit/eval_gate/` (`shin.py`, `test_shin.py`).

### Platt / isotonic calibration

For win probability, a Platt scaling layer (logistic regression fit on OOS holdout
predictions) maps raw model scores to calibrated probabilities. The acceptance gate
(`scripts/validate_calibration_multicorpus.py`) only ships a calibration update if it
beats the raw model on **two or more independent corpora** -- preventing single-window
overfit from masquerading as a durable gain.

For prop intervals, `src/prediction/quantile_calibration.py` applies per-stat q10/q90
scale factors for 80% empirical coverage, derived from `data/models/quantile_calibration.json`.
Conformal prediction intervals (`src/prediction/conformal_props.py`) aim at a set coverage
without assuming a distribution. The guarantee needs past and future games to be exchangeable,
which a season does not promise.

---

## Step 7 -- Pregame predictions served via API

The FastAPI layer (`api/main.py`, ~99 endpoints across 12 routers) serves the outputs:

- `GET /predictions/props/{player}` -- per-player stat predictions with calibrated intervals
- `GET /predictions/winprob/{home}/{away}` -- calibrated win probability
- `GET /predictions/shot` -- xFG (expected field goal probability) for a shot descriptor
- `POST /api/devig` -- convert vigged odds to fair probabilities via any of four methods
- `GET /sse/live_edges` -- SSE stream of price differences between books

The dashboard (`api/templates/`, 18 Jinja templates by the evidence packet's count) renders the slate, CLV tracking,
parlay prices, line scanner, and results pages server-side.

---

## Step 8 -- In-game (live) predictions

### What changes during the game

Once the game starts, three quarters of the final box score are eventually observable.
The system fuses the pregame prediction (the prior) with the realized mid-game state:

```
pregame base prediction (q50 prop models)
  + endQ1 period snapshot head     (learned residual from quarter stats so far)
  + endQ2 period snapshot head
  + foul_change residual           (PTS adjustment from foul stratum change)
  + blowout_flip residual          (lineup/usage adjusts in garbage time)
  + heat_check shrinkage           (stratified dispatch for hot/cold streaks)
  + learned Q4 minute trajectory   (projects remaining minutes from current pace)
  = live projection
      + calibrated q10/q90 bands   (80% empirical coverage)
```

Entry point: `src/prediction/live_engine.py::project_from_snapshot()`.

### What conditioning on the score is worth

Lower Brier is better. These are the values of the [stricter re-run](../evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md) (2026-09-04):

| Sport | Games | Static prior | Score only, no ratings | Ratings and score |
|-------|-------|-------------|------------------------|-------------------|
| NBA | 1,313 | 0.2188 | 0.1724 | 0.1632 |
| MLB | 23,279 | 0.2490 | 0.1282 | 0.1280 |

The middle column matters: the score alone gives most of the gain. The ratings add 0.0091 in the NBA and 0.00023 in MLB.

The first published values are kept as history. NBA and MLB did not reproduce; soccer and tennis have not been re-run:

| Sport | Checkpoint | Static Brier | Conditional Brier | Difference |
|-------|-----------|-------------|-------------------|------|
| NBA | end Q1/Q2/Q3 | 0.209 | 0.159 | -0.050 |
| MLB | after inning 3/5/7 | 0.241 | 0.126 | -0.115 |
| Soccer O/U-2.5 | half-time | 0.264 | 0.176 | -0.088 |
| Tennis | after set 1 | 0.219 | 0.151 | -0.068 |

This measures forecast quality, not an edge. A bookmaker sees the score too, and against the live MLB price the model is
behind: 0.1691 vs 0.1522 on 177 games ([cleaned MLB comparison](../evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).

For props, the evidence packet gives an end-of-Q3 MAE about 46% below the pregame baseline (pooled;
an earlier version of this page said 47-55%).
Most of that reduction is mechanical (three of four quarters of box score are observed).
Against a simple carry-forward baseline the reduction is about 26%, in a private
walk-forward run.

---

## Step 9 -- The signal search

New candidate signals are proposed by code. `src/loop/discovery.py`
enumerates candidate feature transforms (unary: square, log1p, zscore; binary: interact,
ratio, diff) over the existing leak-safe feature matrix, screens them cheaply by target
correlation and orthogonality, and feeds the top candidates to the honest gate.

The gate (`src/loop/gate.py`) applies five criteria before anything ships:

1. **Walk-forward**: expanding folds, all folds must show MAE improvement.
2. **Null-shuffle**: the real delta must beat a shuffled-label null distribution
   (z >= 3).
3. **Ablation vs full**: the marginal delta of adding the signal column to the FULL
   production feature matrix must be positive.
4. **Calibration**: reliability / coverage for interval and win-prob targets.
5. **CLV**: closing-line value vs the sharpest available line. No reading exists yet, so this
   one is recorded as pending and does not block or pass anything.

Multiple-comparisons protection: Benjamini-Hochberg FDR correction across all tested
signals, plus a final held-out set meant to be used once. None of the 60 candidate classes
in the archive shipped.

---
<!-- nav-footer -->
**Navigate:** [Up: guide index](README.md) - [Part one](02_WHAT_THE_AI_DOES.md) - [Home](../../README.md)
