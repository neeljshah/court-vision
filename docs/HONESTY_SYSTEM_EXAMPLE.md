# The honesty system: one rejected model, and what the checks cost

> **Status:** companion to [HONESTY_SYSTEM.md](HONESTY_SYSTEM.md). The example is a private run of 2026-06-26 and has no public result file.

> **Repository layout note.** Files named here under `src/`, `api/`, `domains/`, `tests/`, `data/` and most of `scripts/` are in the private repository; reviewers can request read access.

## A claim dying honestly: CQR prop intervals (2026-06-26)

A concrete worked example, picked because it shipped a REJECT cleanly and shows how the checks
work. Commit `a642eac5` (`domains/basketball_nba: CQR prop intervals ->
HONEST REJECT 7/7 stats`) built a Conformalized Quantile Regression gate (Romano et al. 2019) for
NBA prop intervals: leak-free walk-forward, a chronological 50/25/25 train/calibration/test split,
LightGBM quantile heads at `alpha/2` and `1-alpha/2`, conformity scores computed on the held-out
calibration slice, and an adaptive-width band applied on the untouched test slice -- compared
against the incumbent constant-width split-conformal band already in production.

The ship gate required three things simultaneously: interval coverage closer to the 90% nominal
target than the incumbent, pinball loss no worse than the incumbent, and a planted-null check
(shuffled features) showing real-signal collapse. On 356k real out-of-fold rows across all 7 prop
stats (`ast pts reb fg3m stl blk tov`, n_test=11,896 each), CQR won on pinball loss and interval
width -- genuinely sharper bands, on every single stat. But it over-covered the 90% nominal target
(91-96% actual coverage) while the incumbent constant-width band sat closer to nominal (88-91%),
failing the gate's strict proximity check; the planted-null inflation ratio also came in below the
1.5x bar the gate required. Honest verdict: `SHIP=0 REJECT=7`. The existing constant-width band
ships unchanged; the module lands as a default-off measurement script with a reusable template for
the next conformal-interval attempt, not wired into pricing.

What makes this the right worked example: a genuinely sharper model, measured honestly, still
failed the calibration bar it was held to -- and the system reported that plainly instead of
quietly relaxing the proximity check to let a "better" number through.

---

## What it costs

The concrete costs:

- **Most signals tried die.** The reject ledger exists because REJECT is the modal outcome of a
  leak-free gate, not the exception -- most hypothesized edges are, correctly, market-efficiency
  noise once you check them properly.
- **A sharper model can still lose the gate.** The CQR example above is the general case, not an
  edge case: "better on the metric I optimized for" and "clears every independently-checked bar"
  are different claims, and only the second one ships.
- **Real numbers are reported even when they are unflattering.** [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md)
  documents an unpatched, measurable, publicly-surfaced bug (`sim_win_prob` polarity inversion)
  precisely because the alternative -- staying quiet about a known issue until it is convenient to
  fix -- is the same failure mode this whole stack exists to prevent.
- **A STUCK daemon is surfaced, not hidden.** The honest behavior for a settler that stops
  settling is to say so loudly (STUCK status, an ops alert), not to keep reporting a clean `OK`
  because nothing crashed.
- **Preregistration means a bar can be missed on the first real try.** A sha-pinned template that
  turns out to be too strict cannot be quietly loosened after seeing the result; it has to be
  re-registered as a new, honestly-labeled template, with the old one's history intact.

A check that only ever agrees with me is not much of a check. A rejection, a stuck warning or a withdrawn figure
is a normal part of the record and stays in it.

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
