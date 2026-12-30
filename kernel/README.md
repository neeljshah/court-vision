# kernel: the part of the system that knows no sport

**Status (2026-12-30): current.** 34 Python files. Four areas hold code; nine folders are reserved names; they hold only
`__init__.py` files with a one-line description. The production engine is in the private repository.

The idea: a sport describes itself (its clock, periods, court or pitch, statistics and events) in one object, `SportContext`. Shared
code reads that object and never imports a sport. A new sport then needs an adapter, not a new engine.

## What is here

| Path | Lines of code? | What it does |
|---|---|---|
| `config/` | yes, 12 files | the schemas a sport fills in: clock, court, entities, play-by-play, statistics, rosters, and the registry |
| `testing/` | yes, 6 files | checks that an adapter follows the contract, plus a made-up sport ("toyball") to test them on |
| `validation/proof_metrics.py` | yes | scoring: Brier score, calibration error, recalibration; needs NumPy and scikit-learn |
| `paths.py` | yes | where files live |
| `loop`, `sim_framework`, `decision`, `brain`, `calibration`, `fusion`, `spatial`, `data_infra`, `model_ops` | no | reserved names |

## Run one thing on a public clone

From the repository root:

```bash
python -c "from kernel.testing.fixtures import make_toyball_context as make; from kernel.testing.conformance import check_sport_context as check; print(check(make()))"
```

It prints `[]`: the made-up sport breaks no rule of the contract (run on the public tree, 2026-12-30). A wrong field would
show up in that list as a sentence.

## What this does not show

- That one engine predicts every sport equally well. The forecasts and their results are per sport, in the
  [evidence packet](../docs/JOB_EVIDENCE_PACKET.md).
- That a feature sees no future data. The check called truncation invariance here only confirms that the event log adds up to the
  final score.

## Read next

- [docs/kernel/README.md](../docs/kernel/README.md): each part in detail, and what has code today
- [docs/kernel/module-reference.md](../docs/kernel/module-reference.md): file by file
- [docs/domains/README.md](../docs/domains/README.md): the four sport adapters, which are private
