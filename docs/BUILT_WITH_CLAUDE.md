# Built with Claude -- the agentic build pipeline

> **Status:** describes the workflow of mid-2026, checked 2026-12-30. Model names and roles change; the rules have stayed. Codex agents work beside Claude as well.

**On this page:** [In short](#the-one-sentence-version) - [One change, traced](#one-change-traced-from-criterion-to-decision) - [What "built with" means here](#what-built-with-means-here) - [Roles](#the-roles) - [Working lean](#the-operating-model-work-hard-and-lean) - [The checks](#the-honesty-machinery-this-is-the-real-engineering) - [Rails](#memory-hooks-and-the-rails) - [The loops](#the-never-stop-builder--the-always-on-self-improve-loop)

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../REPRODUCE.md).

> **The system you see was designed by a human and built by a fleet of Claude agents under hard
> ship-gates.** This document explains that pipeline in depth: who plans, who writes code, how work
> stays checked, and why **no prediction is made by Claude** (an optional chat endpoint in the private API does call it).
>
> Navigation: [Index](INDEX.md) - [Home](../README.md)

---

## The one-sentence version

A single **Opus orchestrator** acts as a lean dispatcher; it plans the work, spawns as many
**Sonnet and Opus sub-agents** as the task needs, hands each a frozen interface + an acceptance
test, collects a short structured result, runs it through an **evaluation gate**, and only
then records it as done. It can loop like this unattended, without flipping a feature flag or
claiming a dollar edge.

Claude is the **factory**. The **runtime** -- the thing that actually makes predictions -- is
classical (XGBoost / LightGBM / NNLS / Monte-Carlo / isotonic calibration) plus a deterministic
self-improvement loop. There is **no LLM call on the prediction path**, by design: it keeps the
product cheap, repeatable, auditable, and free of model-provider lock-in.

---

## One change, traced from criterion to decision

The most useful example is one where my own published numbers failed.

| Step | What happened | Record |
|---|---|---|
| 1. The criterion, fixed first | Re-derive the published in-game scores through a stricter evaluator. The largest allowed difference from a published value was 0.000001. The plan was committed before any scoring | [plan of 2026-09-04](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_prereg_2026-09-04.md) |
| 2. The agent's run | All 1,313 NBA and 23,279 MLB games, no sampling. All four published values missed the bar and were marked NOT REPRODUCED | [result](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md) |
| 3. The separate check | A fresh rerun rebuilt the scores and the loss files; the files matched byte for byte. The work was accepted with its negative result | [verification](evidence/harness/S261_VERIFY_2026-09-04.md) |
| 4. The decision | The evidence index leads with the re-run and says that the first values did not reproduce | [EVIDENCE.md](../EVIDENCE.md), section B |

| Brier score, lower is better | First published | Re-run |
|---|---|---|
| NBA: pregame forecast only, then score plus ratings | 0.209, 0.159 | 0.219, 0.163 |
| MLB: pregame forecast only, then score plus ratings | 0.241, 0.126 | 0.249, 0.128 |

The evidence index still needed a wording fix for this on 2026-12-22, more than three months after the
re-run. That delay is a fair criticism of the process.

---

## What "built with" means here

Three different uses of AI models are easy to mix up:

| Use | Who does it | How far to trust it |
|---|---|---|
| Writing code and documents | Claude and Codex agents, under my direction | 1,620 of 6,556 public commits (24.7%, 2026-10-21) carry a trailer naming Claude or Codex. That count is not the share of code agents wrote, which is the large majority ([record](evidence/agent-fleet-direction.md)) |
| Judging tracking pictures | AI readers, often two runs of the same model | No person has marked those pictures yet, so agreement between readers is not proof ([football](FOOTBALL_TRACKING.md), [basketball](BASKETBALL_TRACKING.md)) |
| Making a forecast | No language model | Statistical models and simulation only |

---

## Why an agentic pipeline at all

A solo human cannot hold ~430 source modules, ~680 platform-tooling files, five sport adapters, a
Monte-Carlo simulator, an eval framework, an odds layer, and a front-end in one head at once. The
agentic pipeline is how one person directs a code-base of that size: the human supplies
**judgment** (what to build, which results to trust, where the honesty line is); the agents supply
**volume** (reading, searching, writing, testing in parallel). Agents wrote most of the code. What I
answer for is what was built, how it was tested and which results are stated.

---

## The roles

### Opus orchestrator -- the planner / dispatcher
One long-running Opus session is the control loop. Its job is to stay **lean**: it reads the live
ledger, decides the next slice of work, dispatches sub-agents, verifies their results, updates the
ledger, and repeats. It deliberately pushes reading/searching/building *into* sub-agents so its own
context never fills up. It proposes gate verdicts and schema decisions. The ship and reject decisions
and the test method are mine.

### Sonnet executors -- the builders
The bulk of mechanical volume runs on a parallel fleet of Sonnet agents: connectors, capture
daemons, ingest builders, UI components, per-file tests, refactors, cleanup. Each gets **one
discrete task** with a cold context, a **frozen interface** (not the upstream agent's reasoning),
and an **acceptance test**. They return a <=10-line structured summary -- what changed, the
signatures, the test result, file:line refs -- never a wall of pasted code.

### Specialist agents & skills
- **Explore / search agents** map the code-base on demand so the orchestrator never loads it whole.
- **Honesty-gate agent** adjudicates any market-beating claim -- default *refuted* until a
  leak-free, out-of-sample, real-price proof survives.
- **Code-review agent** reviews a diff before it counts as done.
- **Skills** (under `.claude/skills/`) package repeatable analyses as one-command tools:
  `eval-gate`, `calibration-report`, `signal-audit`, `cross-sport-benchmark`, `predict-matchup`,
  `state-roadmap`, `memory-curate`, plus the CV-pipeline skills (`benchmark`, `run-pipeline`,
  `train-checkpoint`, `debug-cv`).
- **Two standing roles** run continuously: **MEMORY** (curate durable facts) and **ORGANIZATION**
  (keep the repo + docs pristine), with a pass after every phase so quality compounds.

Deeper write-ups on these agent patterns (anthropic-agent-patterns, agentic-orchestration,
claude-skills) live in the internal research corpus, not the public clone.

---

## The operating model: work hard *and* lean

The hard part of running one session for days is **context hygiene** -- if the orchestrator's
window fills with file contents and tool output, it degrades. The pipeline enforces:

- **Externalize all state to files, not chat.** A live phase ledger (`NOW.md`), a single
  source-of-truth status doc (`STATUS.md`), and durable per-fact memory files. A fresh orchestrator
  can resume cold from those alone.
- **Saturate the fleet, keep the controller empty.** Many sub-agents in flight; the orchestrator
  transcript stays minimal. Independent calls are batched into one turn so they run concurrently.
- **Never re-read an established file; reference by `path:line`.** Targeted greps, never broad dumps.
- **Pre-assign disjoint write-ranges** to parallel agents so two builders never collide on the same
  file (a lesson learned the hard way -- concurrent appenders clobbered each other until ranges were
  partitioned up front).

---

## The honesty machinery (this is the real engineering)

Anyone can have an LLM generate code that *looks* like it beats a market. The value here is the
machinery built to stop that from happening:

- **The eval gate** (`src/loop/gate.py`, the `eval-gate` skill) -- a fail-closed golden-set
  validator: expanding-window walk-forward + permutation null-shuffle + ablation-vs-full +
  Benjamini-Hochberg FDR + a noise-p0 control. It votes SHIP / REJECT / HOLD / INSUFFICIENT_DATA.
- **The 5-gate ratchet** (`improve/`) -- a candidate ships only if it wins on *all* proper scores,
  replicates across **>=2 independent corpora** (single-fold lifts are treated as artifacts), and
  survives seed-stability. Versioned artifacts with atomic swap + auto-rollback.
- **The reject-ledger** -- every REJECT is recorded with its reason. The corpus of honest nulls is
  itself a deliverable: it shows what was tried and failed.
- **Prices, not small-sample profit** -- forecasts are compared with the closing price, or the live
  price, on proper scores. Closing-line value is planned as a second check; it has no reading yet.

The same harnesses were pointed *inward* and retired the project's own early over-claims (a
market-follow ROI artifact, a Q4 look-ahead leak, an L5-proxy "edge" that was really a ceiling).
Building the instrument that refutes your own hype is the point. Full account:
[JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md) - [KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md).

Design blueprints for the eval gate, calibration-scoring, and evals-quality live in the
internal research corpus.

---

## Memory, hooks, and the rails

- **Persistent auto-memory** -- durable facts (locked decisions + why, what shipped + its honest
  verdict, landmines, cross-session state) live in an indexed memory store, curated under a size
  cap. It is how a fresh session knows what already failed and why, instead of re-deriving it.
  Design notes on the memory architecture live in the internal research corpus.
- **Hooks enforce the invariants mechanically**, not on trust. A PreToolUse hook hard-blocks
  `--force` and a full `pytest` run (which freezes the box); a pre-push guard refuses any public push
  that carries a path outside the reviewed allowlist. Other guards block edits to human-gated
  trees and block flipping a feature flag on while unattended.
- **The binding rails** (in `.claude/rules/`): public pushes only through the allowlist guard, never forced;
  no `data/` or `vault/` ever committed; human-gated paths (`src/`, `kernel/`, `api/`) are not
  edited autonomously; per-file tests only; **no dollar-edge claim anywhere**; ASCII-only output.

These rails lower the risk of an unattended build: the destructive or irreversible moves they
cover are blocked by code, and the one genuinely irreversible action -- a real-money flip --
is reserved for an explicit human decision.

---

## The never-stop builder + the always-on self-improve loop

The build is designed as a **never-stop** loop: the orchestrator self-continues on every wake,
ending only on an explicit stop. Each cycle is a small, reversible, per-file-tested, smoke-verified
step that leaves the stack working.

The *product* has its own loop -- a Claude-free, deterministic **self-improvement daemon**: per
settled game it updates ratings, re-fits calibration on a rolling window, widens the
search, requires cross-corpus replication, and atomically swaps in a new artifact (with
auto-rollback on regression). It emits proposals but never touches memory, the registry, or feature
flags directly. The design goal is a system that updates without a human or an LLM in the loop; no forward
improvement has been measured. Design blueprints for the build loop, freshness pipeline, and in-game blend live in the
internal research corpus.

---

## Where to go next
- The deeper AI-leverage research corpus (patterns, MCP, skills, eval/proving-spine wiring) is internal / local-only
- The honest results that machinery produced: [PROOFS](PROOFS.md) - [ML_MODELS](ML_MODELS.md)
- Back to the map: [INDEX](INDEX.md)

---

*Claude is the factory, not part of the prediction path. Every prediction number this pipeline produced is
calibration / sharpness, never a dollar edge; truth-source [JOB_EVIDENCE_PACKET](JOB_EVIDENCE_PACKET.md).*
