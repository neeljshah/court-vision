# Architecture Decisions: Execution Logic

> **Status:** decision log. DEC-001 to DEC-013 date from March 2026, DEC-014 to DEC-017 from June 2026; checked 2026-12-30. The tracking decisions (DEC-001 to DEC-006) describe the basketball pipeline paused since 2026-09-17, not the [football work](FOOTBALL_TRACKING.md).

Part of [decisions.md](decisions.md), moved here on 2026-12-30 to keep both pages short. It holds DEC-014 to DEC-017.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

---

## Execution Decision Logic

### DEC-014: Bet on divergence, not on the prediction

**Decision:** A bet candidate is a *divergence* between the calibrated model
probability and the Shin-devigged market probability -- never the raw prediction.

**Why:** A model number that agrees with the market gives no reason to act. A difference is not an advantage either: no model
here scored better than the close, so most differences are probably model error. The unit of decision is
`edge = model_prob - market_prob`, and the thing that gets sized is the
divergence, not the projection. This is enforced structurally in
`frontend/exec_decision.py::decide_row` and `src/prediction/bet_selector.py`.

**Reference math (`exec_decision.py`):**

```
market_prob = shin_devig(best two-way price)      # odds_shop.devig_twoway
edge        = model_prob - market_prob
EV          = model_prob * decimal_odds - 1        # odds_shop.ev_vs_price
```

EV is recomputed against the **best bettable price across books**, not a flat
fiction. (Reading the market's own devigged lean instead of the model, and
pricing at a flat -110, is precisely the artifact behind the retracted pregame
figure -- see `docs/JOB_EVIDENCE_PACKET.md`.)

---

### DEC-015: Tier floors on EV, with a no-bet default

**Decision:** EV is bucketed into tiers by hard floors; anything below the lowest
floor is **not a bet**.

| Tier | EV floor (true close) | EV floor (proxy close) |
|---|---|---|
| A | >= 0.08 | >= 0.09 |
| B | >= 0.04 | >= 0.05 |
| C | >= 0.02 | >= 0.03 |
| (none) | < 0.02 -> `decision="no_bet"`, `stake_units=0` | < 0.03 -> no bet |

`assign_tier()` returns the **strongest** tier whose floor the EV clears, or
`None`. When the settle line is only a proxy (not a true settled close) every
floor is raised by `PROXY_FLOOR_BUMP = 0.01`, so a proxy line must clear a
stricter bar and its CLV is flagged `clv_is_proxy`.

**Why a no-bet default:** no forecast here beat the closing price, so most candidates should not clear a
floor, and the correct action is to pass. Emitting a "best available" bet every
slate is how a system manufactures a fake edge. No-bet is the modal, intended
outcome.

**Layered policy floors.** On top of the EV tier, `bet_selector.py` applies
per-policy guards (`src/prediction/bet_policy.py`): a per-stat raw-unit edge
floor, a closing-line cap, a stat-direction filter (e.g. BLK OVER is dropped as
zero-edge), and a **playoff-AST regime guard** (AST bets on playoff game ids are
skipped unless explicitly allowed, because gated playoff AST does not hold up).
These only ever *remove* bets or shrink stakes -- they never invent one.

---

### DEC-016: Dual edge + CLV gate before sizing

**Decision:** A candidate must clear **both** an edge bar and a predicted-CLV bar
before it is sized.

```
keep iff  |edge| > edge_min (~0.04)   AND   predicted_CLV > clv_min (~1.5%)
```

**Why:** a large model-to-market gap is more often a model error than an opportunity; predicted CLV is
meant as a second check. It has not been tested on real closes. Requiring both drops bets the model expects to lose
closing-line value even when the nominal edge looks fine. The CLV predictor
**degrades gracefully** -- if `clv_predictor.pkl` has not been trained yet (no
settled history), the gate is skipped and the pipeline falls back to edge-only
filtering rather than crashing the slate.

---

### DEC-017: Units-only sizing, paper-only, human-gated live

**Decision:** Stakes are emitted as **unit counts**, never dollars; live capital
is off by default and human-gated.

- Two units per accepted bet: a flat `1.0u` (for unbiased CLV tracking) plus a
  capped quarter-Kelly `kelly_units = min(0.25 * f*, 4.0)`.
- `exec_decision.py` has **no `$` field by construction**; the in-game
  `decision_engine.py` Kelly is a bankroll *fraction* (capped at 0.25), again not
  a dollar amount.
- `LIVE_BETTING=0` is enforced in `bet_selector.py` (non-zero exit otherwise);
  a person may consider real money only after all six gates of September 2026 pass
  ([GO_LIVE_GATES.md](GO_LIVE_GATES.md)). None has.

**Why:** units keep the public record free of any dollar or return claim. CLV (closing-line value) was the yardstick planned in
June 2026 and has no reading. The paper series that began in October 2026 scores Brier and log loss instead, with the venue's
mid price as the reference ([JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 5).


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
