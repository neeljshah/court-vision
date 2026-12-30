# Possession Simulator: Joint Probabilities

> **Status:** design page of May 2026 for the NBA simulator in the private repository, corrected 2026-12-30. It mixes what is built with what is planned (marked). It reports no result against the market.

Part of [possession-simulator.md](possession-simulator.md), moved here on 2026-12-30 to keep both pages short. It covers how several outcomes in one game are priced together.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

---

## SGP Joint Distribution

When evaluating a multi-leg Same Game Parlay, pass all legs to the simulator simultaneously:

```python
def evaluate_sgp(legs: list[BetLeg], n_paths=10_000) -> float:
    """Returns joint probability of all legs hitting."""
    results = simulate_game(...)
    hits = sum(
        all(
            results[leg.player_id][i][leg.stat] > leg.threshold
            for leg in legs
        )
        for i in range(n_paths)
    )
    return hits / n_paths
```

The joint probability naturally carries the correlation inside a game (legs that depend on pace, opponent defense or game script tend to hit or miss together). Compare to the book's SGP price (multiply individual leg probabilities x formulaic discount). When yours is higher, the two prices disagree; no real parlay prices have been captured, so nothing is claimed.

### How the joint matrix is built (it isn't a matrix -- it's the samples)

There is no covariance matrix to estimate. The "joint distribution" *is* the N x stats
block of per-sim realizations that the engine already produced. Each leg is a boolean
mask over the N sims; the joint is the fraction of sims where ALL masks are true
(`src/sim/sgp_from_sim.py`, `joint_prob`). The correlation lift is the joint divided by
the independence product of the same marginals:

```
  sim      Brunson    Brunson    Towns
  index    pts        ast        pts        Brunson 24+ pts  &  Brunson 6+ ast
  -----    -------    -------    -------     (same player: positive corr)
   0        27         8         15            hit   &  hit   -> joint hit
   1        19         5         22            miss  &  miss
   2        31        10         14            hit   &  hit   -> joint hit
   3        23         4         20            miss  &  miss
   ...      (N sims)
                                            joint = (#both-hit) / N
                                            indep = P(pts24) * P(ast6)
                                            lift  = joint / indep
```

- **Same-player legs** (Brunson pts AND ast) are positively correlated -- a high-usage
  game lifts both -- so `lift > 1` and pricing the legs as independent UNDER-prices the
  parlay.
- **Teammate scoring legs** (Brunson pts AND Towns pts) share the scoring pie, so
  `lift < 1` (negative corr) and independence OVER-prices.

`describe()` reports `joint | independent | correlation lift xN | fair odds 1/joint`
for any leg list, so the direction of the error in an independence assumption is explicit. **Scope:** the joint
structure can be checked -- `validate_joint_calibration` grades the sim-joint vs the
realized joint outcome on historical games at the sim's own median lines (each leg
~50/50, isolating the joint), and compares the sim-joint with the independence model on
Brier; those scores are not published here. **No SGP ROI is claimed**: the repo has no real
same-game-parlay price capture to grade against. See
[KNOWN_LIMITATIONS.md](../KNOWN_LIMITATIONS.md).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](../INDEX.md) - [Home](../../README.md) - [Glossary](../GLOSSARY.md)
