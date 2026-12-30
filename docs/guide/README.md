# Guide -- The System, End to End

> **Status (2026-12-30): current as an index.** Eleven chapters, five of them in two parts, about how the private system was built, mid-2026. Results were
> updated on this date. The table below says which pages are current and which are kept as a record.

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

This guide explains a system for **calibrated sports prediction** across four sports, NBA, MLB, soccer and tennis, with a
supervised serving stack and a **paper-only** decision layer. It turns data (statistics feeds, prices from several
books, historical results) into **probabilities**, and compares them with the closing price. The product is
*forecast quality and decision support*, not profit or picks.

What the measurements say:

- **Pregame**, the model trails the devigged close on MLB moneyline and soccer O/U 2.5 (soccer provisional, [known limitations](../KNOWN_LIMITATIONS.md)).
  On NBA moneyline 372 games are too few to tell. It is ahead nowhere.
- **In-game**, adding the score improves a static pregame forecast ([stricter re-run](../evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md)), mostly because of the score itself. Against the
  live MLB price the model is behind ([cleaned MLB comparison](../evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).
- **Signals**: 0 of 60 candidate classes shipped.
- **Forward paper record**: since 2026-10-06, with no qualifying game yet ([day by day](../PAPER_DESK_RECORD.md)).

Everything is **units, never dollars**; real money is **default-DENY** and no real order has been placed.

> **Rule.** Every number in this guide should trace back to
> [docs/JOB_EVIDENCE_PACKET.md](../JOB_EVIDENCE_PACKET.md) and follow
> .claude/rules/no-edge-claims.md *(private repository)*. A rejected idea is written down as a result.

---

## Run something now

On a public clone, two commands need no private data:

```bash
python -m scripts.platformkit.eval_gate.verify_public                 # recomputes the soccer row, names what it cannot
python -m scripts.platformkit.eval_gate.claim_consistency             # checks every page against the figures file
```

The first needs NumPy. [REPRODUCE.md](../../REPRODUCE.md) has the setup and the saved-result check.

The full stack needs the private repository:

```powershell
.\go.ps1          # starts the 45-process supervised stack and opens the web app
.\stop.ps1        # stops it
```

Then open `http://localhost:3000/system` (is it healthy?) and `http://localhost:3000/models` (the recalibration record).
The full runbook is [07_RUN_AND_MONITOR.md](07_RUN_AND_MONITOR.md).

---

## Start here (reading order)

```
00 Overview ---> 02 What the AI Does ---> 03 Predictions ---> 10 Honest Limits
   (one page)       (end-to-end flow)       (where they show)    (read before you cite)

then go deep on whatever you care about:
   01 Architecture    04 Paper Trading     05 Execution      06 How It Gets Better
   07 Run & Monitor   08 Live Stack        09 Data & Signals
```

1. **[00_OVERVIEW.md](00_OVERVIEW.md)** -- what the system is, in one page.
2. **[02_WHAT_THE_AI_DOES.md](02_WHAT_THE_AI_DOES.md)** -- the full DATA->PREDICTIONS flow in plain language.
3. **[03_PREDICTIONS.md](03_PREDICTIONS.md)** -- where to actually see the numbers (pages, APIs, CLI).
4. **[10_HONEST_LIMITS.md](10_HONEST_LIMITS.md)** -- what may and may not be claimed (read before quoting anything).
5. Then dive into any deep-dive below.

---

## The 11 chapters

| # | Page | What it covers | Is it current? |
|---|-----|----------------|----------------|
| 00 | **[Overview](00_OVERVIEW.md)** | What the system is, and the results in short. | current |
| 01 | **[Architecture](01_ARCHITECTURE.md)** | The layers, the adapters, the data flow, what has code today and what is a reserved name. Part two: [serving and the stack](01b_SERVING_AND_STACK.md). | layout of mid-2026, results current; short version: [architecture.md](../architecture.md) |
| 02 | **[What the AI Does](02_WHAT_THE_AI_DOES.md)** | One game from raw data to calibrated markets, in plain language. Part two: [simulation, calibration, live](02b_SIMULATION_AND_LIVE.md). | walkthrough of mid-2026, results current |
| 03 | **[How To See Predictions](03_PREDICTIONS.md)** | The pages, JSON APIs and command line, and what each number means. | partly superseded by [ANALYTICS_SITE.md](../ANALYTICS_SITE.md) |
| 04 | **[Paper Trading](04_PAPER_TRADING.md)** | The first paper system: what is recorded, how it is graded. Part two: [pages, map and files](04b_PAGES_AND_FILES.md). | older record; current: [PAPER_DESK_RECORD.md](../PAPER_DESK_RECORD.md) |
| 05 | **[Execution + Line Shopping](05_EXECUTION_AND_LINES.md)** | Comparing prices across books, removing the margin, choosing bets. Part two: [sizing and gates](05b_SIZING_AND_GATES.md). | older build; current: [CLV_AND_MARKOUT.md](../CLV_AND_MARKOUT.md) |
| 06 | **[How the AI Gets Better](06_HOW_IT_GETS_BETTER.md)** | The recalibration loop: learn from settled games, propose, check, accept or refuse. | counts of 2026-07-15 |
| 07 | **[Run and Monitor](07_RUN_AND_MONITOR.md)** | Operator runbook: start, stop, status pages, the three human switches. Part two: [quick checks, serving and files](07b_SERVING_AND_FILES.md). | private repository, mid-2026 |
| 08 | **[The Live, Independent Stack](08_LIVE_STACK_INDEPENDENCE.md)** | How the 45 processes start in order, are watched and are restarted. | design of mid-2026 |
| 09 | **[Data, Signals & Intelligence](09_DATA_AND_SIGNALS.md)** | What goes in per sport, how candidate signals are judged, the earlier video pipeline. | row counts of mid-2026, results current |
| 10 | **[Honest Limits](10_HONEST_LIMITS.md)** | What may and may not be claimed, and what was withdrawn. | current |

## Papers and other folders

| Read this | The question it asks | Sample | What was corrected later | What a public clone can check |
|---|---|---|---|---|
| [Pregame versus the close](../papers/PREGAME_VS_CLOSE_2026.md) | Is a pregame model from public data as close to the outcome as the closing price? | 13,992 MLB games, 7,558 soccer matches, 372 NBA games | labels corrected 2026-09-24; soccer marked provisional after 2026-12-27 | the soccer row, from its per-game file |
| [In-game versus the market](../papers/INGAME_VS_MARKET_2026.md) | On the same live tick, is the model or the market price closer? | 177 MLB games after cleaning (227 before) | the first files failed a join check; the cleaned MLB figure is the one to quote | the saved record only; the ticks are private |
| [In-play latency](../papers/INPLAY_LATENCY_2026.md) | How old is the game state when it reaches the desk? | 20 nightly records, September to October 2026 | none | every table, from committed files |

Also: the [analytics pages](../analytics/README.md) (what the player and team numbers mean), the [kernel](../kernel/README.md), the
[platform tools](../platformkit/README.md) and the [sport adapters](../domains/README.md).

---

## The funnel at a glance

```
 DATA          SIGNALS         MODELS          ENGINES         PREDICTIONS      INTELLIGENCE
broadcast CV -> signal      -> prop XGB (7) -> possession  -> calibrated    -> concept graph
NBA/odds APIs  factory         win-prob        Monte Carlo    markets +         (playstyles,
multi-book     (60 tested)     MOV-Elo         sim ->         Shin/Platt        schemes,
scrapers       + 151-file      (per sport)     coherent       calibrated        dossiers)
4-sport        intel layer                     markets        probabilities
   \_____________________ propose / check / SHIP-or-REJECT loop _____________________/
```

A candidate change goes through a gate that refuses by default
(expanding walk-forward + shuffled-label test + ablation + false-discovery control). The gate
exists to **refute**, not confirm. In the search across 4 sports and 6 corpora it
accepted none of the 60 candidate classes.

---

## Where to look in the repo

- `docs/guide/` -- this guide (the 11 chapters above + this index).
- `docs/JOB_EVIDENCE_PACKET.md` -- truth source for every claim + the do-not-claim list.
- `.claude/rules/no-edge-claims.md` -- the calibration-not-edge honesty rule.
- `go.ps1`, `boot.ps1` -- one-command start/stop for the whole supervised stack.
- `webapp/app/(terminal)/system/page.tsx`, `webapp/app/(terminal)/models/page.tsx` -- the old `/system` and `/models` routes, which now redirect to `/desk/health/` and `/desk/model-cards/`.
- `kernel/` + `domains/<sport>/` -- sport-blind machinery + per-sport adapters.
- `api/main.py` -- the FastAPI surface that serves the live page.
