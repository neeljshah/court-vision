# analytics_showcase: saved results and the scripts that check them

**Status (2026-12-30): current.** The results were built from private data, mostly in July 2026. The checks run on a public clone.

Each script here takes one question about the data or the forecasts, writes its answer to `out/<name>.json`, and in most cases can
check that file again with `--check`. The [website](../../../webapp/README.md) reads many of these files.

## Contents

- [Run it](#run-it)
- [What a pass means](#what-a-pass-means)
- [What is in the folder](#what-is-in-the-folder)
- [Results worth opening](#results-worth-opening)
- [What needs private data](#what-needs-private-data)

## Run it

From the repository root, with NumPy, pandas and Matplotlib installed (`requirements.txt` in this folder has the versions):

```bash
python -m scripts.platformkit.analytics_showcase.reject_graveyard --check    # one result
python scripts/platformkit/analytics_showcase/check_all.py                   # all of them, one after the other
```

A full run on 2026-12-30 ended with `total 111  pass 100  fail 0  no_check 11`. A newer clone may have more files. The run rewrites
`out/check_all_report.json`; [REPRODUCE.md](../../../REPRODUCE.md) shows how to restore it.
The run ends with an error if any tracked file changes while it works, so do not edit the clone meanwhile.

## What a pass means

- **It means** that the saved file exists, has the expected shape, and agrees with what its script can check without private data.
- **It does not always mean** that the result was computed again. Some checks recompute; others only read the saved file.
- **It never means** that a forecast is better than a market price.
- The 11 files without a check are 5 test files and 6 helper modules.

## What is in the folder

| Item | Count | What it is |
|---|---|---|
| Result files, `out/*.json` | 104 | the saved answers |
| Modules on the site list | 77 | 69 complete, 8 partial; `out/site_manifest.json` |
| Player and team cards | 1,549 | counted in the same file |

A *module* is one script with one result. It is not one finding: some modules are helpers, and several results are null.

## Results worth opening

| File in `out/` | The question | The short answer |
|---|---|---|
| [`reject_graveyard.json`](out/reject_graveyard.json) | Which signal ideas were turned down? | 804 recorded verdicts; 68 sport-and-signal pairs whose latest verdict is a rejection |
| [`mechanism_ledger_export.json`](out/mechanism_ledger_export.json) | Which mechanisms were tested? | 287 entries: 130 confirmed, 126 not, 31 not testable |
| [`claims_corpus_meta.json`](out/claims_corpus_meta.json) | Do published numbers follow from their recipe? | 101,864 of 101,865 recomputed claims matched |

For the forecast results themselves read the [evidence packet](../../../docs/JOB_EVIDENCE_PACKET.md).

## What needs private data

Building a result again. The builders read `data/`, which is not published, and some load the sport adapters. Without them, use
`--check`.
