# intel_validation: recomputing the player and team claims

**Status (2026-12-30): the code is current; the totals below were saved on 2026-07-22.** The source tables are private.

A *claim* is one published number with its recipe: the source file, the filter, the formula and the minimum sample. A made-up example:
"this player's free-throw rate, rank 12 of 330, at least 200 attempts". This folder writes such claims and then checks
them with separate code.

## The three parts

| Part | Files | What it does |
|---|---|---|
| Builders | `*_claims.py` and `claims_factory.py` | read a private table and write claims for one family |
| Checkers | `claims_validator.py`, `aggregate_recompute.py`, `safe_formula.py`, `validate_store.py` | recompute each number from the source table without importing the builder |
| A gate for model claims | `fit_validity_gate.py` and its helpers | refuses by default; asks whether a rating predicts games it has not seen |

`safe_formula.py` reads a formula written as text and allows only a short list of operations, so a claim file cannot run
arbitrary code.

## What the check found

| | Count |
|---|---|
| Claims written, in 103 families | 103,048 |
| Recomputed | 101,865 |
| Same number again | 101,864 |
| Different number | 0 |
| Could not be checked | 1 |

4 families have no check file. Families and claims per sport:

| Sport | Families | Claims |
|---|---|---|
| NBA | 31 | 62,227 |
| MLB | 18 | 21,519 |
| Tennis | 16 | 13,709 |
| Soccer | 15 | 4,275 |
| No sport label | 13 | 1,236 |
| WNBA | 6 | 57 |
| Cross-sport | 1 | 12 |
| NPB and KBO baseball | 2 | 10 |
| International baseball | 1 | 3 |

Source: [`claims_corpus_meta.json`](../analytics_showcase/out/claims_corpus_meta.json).

**"Verified" in this folder means that the arithmetic repeats.** It does not mean that the source table is right, that a
rank will hold next month, or that a number helps a forecast. Almost all claims are rankings from box-score tables.

## Run one thing on a public clone

From the repository root (needs pandas, NumPy and pytest):

```bash
python -m pytest scripts/platformkit/intel_validation/test_safe_formula.py -q
python -m pytest scripts/platformkit/intel_validation/test_claims_validator.py -q
```

They printed `15 passed` and `5 passed` on the public tree on 2026-12-30. The second builds a small table, writes true and false
claims about it, and checks that the false ones are caught.

## What needs private data

- The builders need the source tables under `data/`, which is not published.
- Of the 167 Python files here, 123 can be imported on a public clone. The other 44 load private packages, mostly
  sport adapters.
- Many tests check real rows and fail without the tables. For example, `test_wnba_claims.py` gives 5 passed and 4 failed.
- `test_fit_validity_gate.py` stops at import.
