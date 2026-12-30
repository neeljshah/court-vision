# REPRODUCE.md

Four commands, no private data. The October 20, 2026 audit timed the check itself at 23 seconds; clone and
install time varies. The evidence archive includes large per-game files; the 23 seconds cover only the check.

## Scope (read this first)

A fresh clone ships with **no `data/`** -- the private corpora, ledgers, and
model artifacts are local-only and gitignored. A command that needs
them may stop on a missing module, print `CORPUS MISSING` or `VALIDATION_PENDING`, or
return `no_data`. What you *can* verify on a bare clone: the code, the unit tests, the
committed `out/*.json` artifacts, and what each command
does without the data. This is a self-check: nobody independent has evaluated it. (An earlier version
used the ACM label "Artifacts Evaluated -- Functional"; that is withdrawn.) To report an independent run,
file the attestation issue template below.

## The four commands

Use a Git clone, not a downloaded archive: one asset check needs Git's list of tracked files.

```bash
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
pip install "numpy>=1.24" "pandas>=2.0" "matplotlib>=3.8"
python scripts/platformkit/analytics_showcase/check_all.py
```

These four commands need no pytest; the pytest commands in [EVIDENCE.md](EVIDENCE.md) need `pip install pytest` as well.

To recompute one published result instead of re-checking saved ones, run `python -m scripts.platformkit.eval_gate.verify_public` (NumPy is enough): it rescores the soccer over/under 2.5 row and names the rows that need private data. Look for this last line:

```
VERIFY: 1 recomputed and equal, 5 not recomputable, 0 different
```

It scores the published forecasts again; it does not rebuild them. Those forecasts carry a known fault, described in the [known limitations](docs/KNOWN_LIMITATIONS.md). A [workflow](.github/workflows/verify.yml) runs the same command on every push to `master`.

Expected output (final two lines; the saved report is of 2026-10-20, and the proof-harness workflow runs the check again every week,
`scripts/platformkit/analytics_showcase/out/check_all_report.json`):

```
total <N>  pass <N>  fail 0  no_check <N>  runtime <N>s
wrote <path to your clone>/scripts/platformkit/analytics_showcase/out/check_all_report.json
```

Treat "0 FAIL" as the bar: the counts change when a check is added or a rule for counting changes.

| Run | Files | Pass | Fail | No check | Why it differs |
|---|---:|---:|---:|---:|---|
| [Public audit, 2026-10-20](docs/evidence/REPRODUCE_AUDIT_2026-10-20.md) | 110 | 96 | 0 | 14 | a file counted as having a check if it contained a `--check` flag |
| Saved report in this repository, 2026-10-20 | 111 | 97 | 0 | 14 | includes one private module (`agent_fleet_history.py`) |
| [GitHub, 2026-12-30, first run](https://github.com/neeljshah/court-vision/actions/runs/52664485528) | 110 | 95 | 0 | 15 | the runner now also asks for a main guard, so a shared helper (`_clone_safe.py`) no longer counts |
| [GitHub, 2026-12-30, later run](https://github.com/neeljshah/court-vision/actions/runs/52680768241) | 111 | 100 | 0 | 11 | four files got a check of their own and one check file was added |

`no_check` modules have no self-check yet and are listed by name in the
report. The run also fails if a `--check` leaves a clean tracked file modified (when Git is available; a file
that was already modified is not caught). The runner then rewrites its own tracked `out/check_all_report.json`, so expect
that one file in `git status` (`git checkout -- scripts/platformkit/analytics_showcase/out/check_all_report.json` restores it). `check_all.py` runs each module
sequentially as `python -m <module> --check`; a module's `--check` reads
its own committed `out/*.json` or runs a synthetic case with a known answer.
How much it re-derives varies: some modules only check a status field and that
the files are there and not empty -- no network, no `data/`.

## What "green" does and does not mean

- Does mean: every module that has a self-check passes it, against its
  committed artifact or a synthetic case with a known answer. Modules whose
  inputs are private read the recorded artifact only; they do not
  regenerate it or rerun its formulas.
- Does not mean: any prediction claim is a betting edge, ROI, or dollar
  result. This repo claims calibration/sharpness only -- see
  [docs/evidence/README.md](docs/evidence/README.md) and
  [docs/JOB_EVIDENCE_PACKET.md](docs/JOB_EVIDENCE_PACKET.md).

## Known failure modes (read before filing "it failed")

1. **`VALIDATION_PENDING` / `no_data` / `CORPUS MISSING` / a missing module on a data-backed script** -- expected
   without `data/`; not a bug. Only `check_all.py`'s showcase `--check` paths
   are guaranteed data-free.
2. **Windows path separators** -- checks read JSON content, and some also need a
   non-empty PNG, so this should not surface; if it does, it is a real
   bug, please report it.
3. **matplotlib backend variance** -- some modules render PNGs during a full
   (non-`--check`) run; some `--check` paths require that the image exists and
   is not empty, and are not meant to compare its bytes.
4. **`No module named pytest`** -- the `python -m pytest ...` rows in
   [EVIDENCE.md](EVIDENCE.md) need one more package than the three above:
   `pip install pytest`.

## Reporting a result

File a [reproduction attestation](.github/ISSUE_TEMPLATE/reproduction-attestation.md)
either way -- pass or fail. The October 2026 audit of the commands in this file, EVIDENCE.md and the
evidence packet records which ran, which failed and which need private inputs: [docs/evidence/REPRODUCE_AUDIT_2026-10-20.md](docs/evidence/REPRODUCE_AUDIT_2026-10-20.md).
 A FAIL report gets fixed and thanked publicly,
same discipline as the disclosed `check_all` fix trail in
[docs/evidence/README.md](docs/evidence/README.md).

---

**Navigate:** [Home](README.md) - [Evidence pages](docs/evidence/) - [Evidence packet](docs/JOB_EVIDENCE_PACKET.md)
