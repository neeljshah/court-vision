# Contributing to CourtVision

The most useful contribution is a correction. If a number or sentence here is wrong, stale or
overstated, open a "Report an error in a number or claim" issue. If a public command or a site page is
broken, open a "Bug report". A pass or fail from running [REPRODUCE.md](REPRODUCE.md) on your own
machine is welcome too: open a "Reproduction attestation".

The code is not open source ([LICENSE](LICENSE)): ask by email before preparing a code change.
Security problems go by email, see [SECURITY.md](SECURITY.md).

What is public: the analytics site, the documentation and evidence, the eval gate and the
sport-blind kernel. The production engine, adapters, API and bulk data are private by design;
reviewers can request read access.

## Run the public checks

```bash
git clone --depth 1 https://github.com/neeljshah/court-vision.git
cd court-vision
pip install "numpy>=1.24" "pandas>=2.0" "matplotlib>=3.8" pytest
python scripts/platformkit/analytics_showcase/check_all.py
python -m scripts.platformkit.eval_gate.verify_public
python -m pytest scripts/platformkit/eval_gate/test_shin.py -q
```

Run test files one at a time, never the whole suite.

What will not run on a public clone: anything that imports `src/`, `api/` or a sport adapter, and anything that reads
`data/`. Such a command stops on a missing module or prints `CORPUS MISSING`; that is expected, not a bug. The full list of
what ran and what did not is in [the audit of 2026-10-20](docs/evidence/REPRODUCE_AUDIT_2026-10-20.md).

## Rules for any change

- One logical change per pull request, with the test file that covers it.
- A model or signal change needs walk-forward results on at least two independent corpora, and
  features at time T must not change when future events are removed.
- A rejected idea is written down, not dropped.
- Every published number points to a file here. No betting-edge, ROI or profit wording.
- Commit messages say what changed and why in plain words; register ids are explained in
  [docs/GLOSSARY.md](docs/GLOSSARY.md).

## How this repository was built

This repository was built by one person directing coding agents. The owner set the goals, the validation rules, and the acceptance bars; agents wrote most of the code, tests, and documentation, and a second agent reviewed each landed change against those bars. Counted from git log at commit 4f033b5a5 on 2026-10-21, 1,620 of the 6,556 commits on the public master branch (24.7%) carry a Co-Authored-By trailer naming Claude or Codex (`git rev-list --count 4f033b5a5`; `git log 4f033b5a5 -i --grep='^Co-Authored-By:.*\(Claude\|Codex\)' --format=%H | wc -l`). The true agent-authored share is higher, because older and automated commits carry no trailer. One person directed, reviewed, and is accountable for every change; most lines were not hand-written, and nothing here claims otherwise. What the owner owns is the specification, the leak-free evaluation design, and the decisions to keep, reject, or retract results.

Retractions are part of the audit trail, not something hidden. The public history holds 137 commits whose message mentions retract or revert (counted at commit 4f033b5a5), and 23% of public commits mention fix, revert, or retract. Find them with `git log -i --grep="retract\|revert" --oneline` (this needs the full history, not a shallow clone). The system is a calibrated forecaster, not a profit claim. Every number links to a committed artifact; start from [EVIDENCE.md](EVIDENCE.md).

Note: some non-master branches and older commits predate the public/private split (2026-09-17) and still contain earlier engine and working files; the maintained public tree is `master`, and the full engine lives in a private repository.

## Commit messages

- The first line says what changed and why, in words a reader outside the project understands.
- A register id (an `S` or `G` number such as `S317`) is only a pointer. Any commit that names one must follow it with a plain-English clause, for example `S317: verifier memo accepts the fill-realism check`, never the bare id.
- Prefer `area(scope): what changed and the measured result`.
- A `(PAPER ONLY)` tag at the end means the change touches paper-trading or calibration material only: no order was placed on any venue and nothing in it is a return figure.
- Terms and ids are defined in [docs/GLOSSARY.md](docs/GLOSSARY.md).

---
**Navigate:** [Up: full doc map](docs/INDEX.md) - [Home](README.md) - [Glossary](docs/GLOSSARY.md)
