# Hire Package -- Neel Shah

> **Status:** current, figures checked 2026-12-30. In one line: no model here scored better than the closing price, and
> the work I would show first is how that was measured.

> **A systems engineer with three years of data-science coursework at the University of Iowa, who builds
> end-to-end CV -> ML -> full-stack -> agentic systems, and builds the tests that separate what
> holds up from what does not -- including catching his own inflated numbers.** Solo human architect /
> director of an agentic build pipeline; the work and the record of its corrections are below.
>
> One-line: *I built a 4-sport calibrated forecasting platform and the tests that
> show it trails the closing price in baseball and soccer, cannot be told apart from it in a small NBA sample,
> and gained nothing from any candidate signal. The same tests caught my own inflated numbers.*

Honesty truth-source (every number here reconciles to it; the retracted-figure list lives there,
never here): [docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md). Open gaps:
[docs/KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

**On this page:** [Five things to open first](#five-things-to-open-first) - [1. What I built (lead with the engineering)](#1-what-i-built-lead-with-the-engineering) - [2. How I test my own work](#2-how-i-test-my-own-work) - [3. Reproduce it on a fresh public clone (about 5 minutes, no private data)](#3-reproduce-it-on-a-fresh-public-clone-about-5-minutes-no-private-data) - [4. What I am and where I fit](#4-what-i-am-and-where-i-fit)

## Five things to open first

| If you have | Open | Why |
|---|---|---|
| 1 minute | [the football tracking page](https://neeljshah.github.io/court-vision/soccer-tracking/) | broadcast video turned into a moving map of the players I could see |
| 3 minutes | [the results in a few short tables](scoreboard.md) | every main comparison with its interval, the bad ones included |
| 5 minutes | [what I got wrong](evidence/retraction-story.md) | six withdrawn figures and how each was caught |
| 10 minutes | [verify_public.py](../scripts/platformkit/eval_gate/verify_public.py) | run it and score one published result again |
| 20 minutes | [the evidence packet](JOB_EVIDENCE_PACKET.md) | every claim, its file, and a list of what I do not claim |

---

## 1. What I built (lead with the engineering)

A single git history spanning computer vision, ML, a serving platform, and an agentic
build/validation loop -- about six months (2026-03-09 to 2026-09-07, 5,504 commits at the audit date;
[JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) section 4), architected and directed by one person,
with most commits agent-authored under direction.

### Earlier basketball computer-vision pipeline
Broadcast NBA video -> court coordinates -> behavioral features, on a single consumer RTX 4060
(paused since 2026-09-17; the frozen audit accepted no game as coordinate-quality evidence, see
[TRACKING.md](TRACKING.md)). The detector is built on Ultralytics YOLO; the tracker was written from scratch:
- **YOLOv8n** custom ball detector, exported PyTorch -> ONNX -> TensorRT.
- **SIFT + RANSAC homography** for broadcast-frame-to-court rectification, hardened with an
  inlier gate, EMA smoothing, and drift re-anchoring for moving cameras / replays / scene cuts.
- **Kalman filter + Hungarian assignment** multi-object tracker (6D constant-velocity motion
  model, blended IoU + appearance cost) written from scratch.
- **OSNet omni-scale re-ID** reimplemented in PyTorch with a layered inference backend
  (TensorRT -> torchreid -> standalone -> MobileNetV2 -> HSV-histogram fallback chain).
- Built the step that assigns anonymous tracker slots to NBA player identities and ran it on 241 games
  (that counts assignments made, not correct ones).

*(Scope: an early estimate put correct per-player attribution at about 4%, with no published scored sample. The re-ID
network ran with ImageNet weights, and the matcher in use was a colour histogram. No forecast gain from tracking was shown.)*

Football broadcast tracking (December 2026) is a separate work sample; the error of a player's
position is not measured yet: [write-up](FOOTBALL_TRACKING.md).

### ML modeling + a converged 4-sport predictor
- Leak-free prop models on a 20,354-row chronological holdout (PTS MAE ~4.83, REB ~1.92, AST ~1.39, FG3M ~0.89,
  re-measured 2026-07-20 on the grown corpus; the separate walk-forward out-of-fold measurement reads
  4.58/1.90/1.34/0.88).
- A possession-level **Monte Carlo simulator** where teammate scoring competes for a shared pie
  -- the correct negative teammate correlation EMERGES from the mechanics instead of a
  hand-tuned matrix.
- Converged this into a **4-sport (NBA / MLB / Soccer / Tennis) calibrated forecaster**: one
  win-probability anchor per sport drives a coherent pregame surface plus an in-game repricer,
  behind a sport-blind kernel + per-sport adapters (adding a sport is an adapter, not a rewrite).

### Full-stack + data platform
- **FastAPI** serving layer (~99 endpoints across 12 routers; REST + WebSocket + SSE).
- A fleet of long-running daemons with a watchdog/registry supervisor; a Slack/Discord alerting module
  with rate limiting, dead-letter queue, and per-channel circuit breakers (written and unit-tested, not
  part of the running system).
- Dual-backend persistence (PostgreSQL-first, transparent SQLite fallback) with idempotent
  migrations; real CI/CD (GitHub Actions) and multi-target Docker packaging.

### Agentic orchestration (current-era signal)
- Authored a **multi-agent build/validation loop**: a planner model orchestrates cheaper
  executor models under hard ship gates, parallel branch-isolated, crash-safe, unattended --
  without corrupting the repo.
- An LLM-free signal proposer enumerates thousands of candidate transforms; a strict ship
  gate (walk-forward + permutation null + ablation-vs-full-model + Benjamini-Hochberg FDR)
  decides. Most candidates are correctly REJECTED, by design.

---

## 2. How I test my own work

I build the models, then the tests that try to refute them, and I publish the negative results.

### A. Four sports against the closing price
I compared forecasts with prices in **4 sports, on 6 separate price data sets**. The result
(recomputed 2026-09-24 with game-clustered intervals): my own calibrated model is **indistinguishable
from the devigged close on NBA moneyline at an underpowered n=372, and trails it by small,
interval-resolved margins on MLB moneyline and soccer O/U 2.5**. Nothing beats the close.

| Sport | Market | Metric | N | Our model | Close | Verdict |
|---|---|---|---|---|---|---|
| NBA | moneyline | Brier | 372 | 0.1735 | 0.1672 | MATCHES_CLOSE (CI includes 0; underpowered, MDE 0.0150) |
| MLB | moneyline | Brier | 13,992 | 0.2429 | 0.2390 | TRAILS_CLOSE (95% CI [+0.0028, +0.0051]) |
| Soccer | O/U-2.5 | Brier | 7,558 | 0.2465 | 0.2390 | TRAILS_CLOSE (95% CI [+0.0059, +0.0092]) |
| NBA | total O/U | RMSE | 372 | 19.17 | 18.11 | BEHIND |
| MLB | total O/U | RMSE | 1,679 | 4.72 | 4.44 | BEHIND |
| Tennis (ATP) | match-win | Brier | 7,374 | 0.2177 | 0.2028 | BEHIND |

The NBA close above is the proportional-devig close printed on the proof page; the Shin-devigged
close is 0.1666 (gap +0.0069, 95% CI [-0.0038, +0.0175]). Totals and tennis trail by more.
Late news (injuries, lineups, weather, starting pitcher) may explain part of that; I did not isolate how much.
The soccer result is provisional: a forecast could use results of matches played earlier the same day. A diagnostic without them still trails the close, and a corrected run is pending ([known limitations](KNOWN_LIMITATIONS.md)). Write-up:
[docs/MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md), intervals in the
[2026-09-24 recompute memo](evidence/pregame/DM_RECOMPUTE_2026-09-24.md).

### B. No candidate signal was shipped, and some had fooled the full sample
None of 60 candidate signal classes was shipped. Only the verdicts were saved, not each test's statistic, so the 60
cannot be tested as one family ([memo](evidence/MULTIPLICITY_MEMO_2026-09-22.md)). The most useful check: several NBA schedule
signals looked positive on the full season and **changed sign** between its two halves, which is what overfitting looks like.

| Candidate (sample) | Corpora | Verdict | Overfit signature |
|---|---|---|---|
| NBA b2b / rest / 3-in-4 / travel diff | 2026 H1/H2 | REJECT | sign flips H1<->H2 |
| NBA altitude / home-court probe | 2026 H1/H2 | REJECT | altitude consistently worse (BSS -0.0014, p 0.162); home court already in the price |
| MLB rest / streak / h2h x3 | NL + AL | REJECT | reject on BOTH leagues |
| MLB totals slice | NL + AL | REJECT | the close beats us |
| open->close CLV capture | MLB NL + AL | REJECT | NL/AL sign disagree |

CLV exists as a market phenomenon (the close is sharper than the open; MLB DM on log-loss
p=0.0010, N=27,975) but a leak-free open-time model has ~0 correlation with the open->close move
(corr +0.0038, CI [-0.046, +0.055]) -- it is the market's own sharpening, not ours to harvest.
The scoreboard that prints this table runs in the private tree; its recorded output is in
[MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md).

### C. During the game: better than my own pregame forecast, behind the live price
Knowing the score improves on a fixed pregame forecast. Brier score, lower is better ([stricter re-run of 2026-09-04](evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)):

| Sport | Games | Pregame forecast only | Score only | Score plus pregame ratings |
|---|---:|---:|---:|---:|
| NBA | 1,313 | 0.2188 | 0.1724 | 0.1632 |
| MLB | 23,279 | 0.2490 | 0.1282 | 0.1280 |

Most of the gain is the score itself. My ratings add 0.0091 in NBA and 0.00023 in MLB ([INGAME_PROOF.md](INGAME_PROOF.md)).
The first published values (NBA 0.209 to 0.159, MLB 0.241 to 0.126) did not reproduce.

A live market also sees the score, and against the live Kalshi price I am **behind**: on 177 cleaned MLB games my
model trailed by 0.0170 Brier (95% interval 0.0083 to 0.0254;
[file](evidence/harness/S541_gate_a0_rederive_2026-09-29.md)). The first run (MLB 0.2377 vs 0.2067, 227 files) was
also behind, but 126 of those files turned out to mix more than one game. The paired test on the split-up files is
still open (gate G2 in [GO_LIVE_GATES.md](GO_LIVE_GATES.md)). No dollar edge is claimed.

### D. I caught and retracted my own inflated numbers (the strongest signal)
The same harnesses that grade the market were pointed inward and fired on me:
- A headline pregame "ROI" was a **market-follow artifact** (the grader bet the book's own
  devigged favorite, the model was never read, at a flat -110 fiction with in-sample-tuned
  filters). I root-caused it to specific lines of code and retired the claim.
- An in-play win-probability result was inflated by a **fourth-quarter look-ahead leak**; an in-play ROI
  was an **L5-proxy ceiling**, not realized edge.
- A grid-search showed 0.79 CV R^2 vs 0.06 leak-free holdout -- I hard-coded the corrective
  regularization so it cannot silently reappear.

Every one of those retracted figures lives, in full retraction context, in
[docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md) -- and nowhere as a current result.
The full story of each is in [the retraction page](evidence/retraction-story.md).

---

## 3. Reproduce it on a fresh public clone (about 5 minutes, no private data)

```
pip install "numpy>=1.24" "pandas>=2.0" "matplotlib>=3.8" pytest
python -m scripts.platformkit.eval_gate.verify_public                     # VERIFY: 1 recomputed and equal, 5 not recomputable, 0 different
python scripts/platformkit/analytics_showcase/check_all.py                 # 0 FAIL is the bar
python -m scripts.platformkit.eval_gate.claim_consistency --repo-root .   # claim_consistency: 0 finding(s)
python -m pytest scripts/platformkit/eval_gate/test_shin.py -q            # the Shin devig: 7 passed
```

The engine-side scoreboards (`edge_hunt_scoreboard`, `beat_the_close_scoreboard`, `ingame_scoreboard`,
`predict_matchup`) and their committed fixtures live in the private repository and are not runnable
from this tree; their recorded outputs are transcribed in
[MARKET_EFFICIENCY_PROOF.md](MARKET_EFFICIENCY_PROOF.md) and [INGAME_PROOF.md](INGAME_PROOF.md). The full
public command list is [REPRODUCE.md](../REPRODUCE.md) and [QUANT_BRIEF.md section 6](QUANT_BRIEF.md);
proof-module index: [docs/PROOFS.md](PROOFS.md).

---

## 4. What I am and where I fit

- **Strongest fit:** ML-infra / applied-ML / CV / data-platform / founding-or-early generalist
  roles where validation rigor and ownership matter. I own the full stack from frame decode to
  served endpoint, and I treat every result as guilty until proven leak-free OOS.
- **Engineering, not betting.** The sports-betting domain was the forcing function -- a live,
  adversarial, ground-truth-rich grader that punishes self-deception immediately. The
  transferable product is the CV pipeline, the calibrated multi-sport forecaster, the systems
  breadth, and the validation methodology. I make **no dollar-edge / ROI / +EV / picks claim**;
  "my models match or trail the close, and I can show how I know" is the pitch.
- **Gaps:** on a public clone only the soccer row can be scored again, and a full rebuild of any row needs
  private data. Cross-team-process maturity is the thing solo work cannot demonstrate,
  and is exactly why I want a team.

Contact: [neeljshah22@gmail.com](mailto:neeljshah22@gmail.com) -
[About page](https://neeljshah.github.io/court-vision/about/)

---

*All prediction numbers here are calibration / sharpness (Brier, RMSE, BSS), never a dollar
edge; `edge_claimed = False`. The single honesty truth-source is
[docs/JOB_EVIDENCE_PACKET.md](JOB_EVIDENCE_PACKET.md); the retracted measurement artifacts
listed there appear on this page only in explicit retraction context (section 2D).*


---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
