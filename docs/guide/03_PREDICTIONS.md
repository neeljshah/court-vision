# 03 - How To See Predictions

> **Status (2026-12-30): partly superseded.** It describes the private web app and API of mid-2026. On the public site several of
> these pages are now redirects; the current site map is [ANALYTICS_SITE.md](../ANALYTICS_SITE.md).

> **Repository layout note.** This page describes the full private tree. The engine, adapters, API, most operational scripts, fixtures, packaging files and corpora it names (`src/`, `api/`, most of `domains/`, `scripts/` and `tests/`, `data/`) are not in the public repository, so most commands here do not run on a public clone; reviewers can request read access. What does run is listed in [REPRODUCE.md](../../REPRODUCE.md).

This guide shows where the system's predictions appear -- the web pages, the
JSON APIs behind them, and the one-shot CLI -- and explains **every number you will see**
on screen.

Read this first so the framing is clear:

- This is a **calibrated predictor**, not a betting product. Pregame it trails the devigged closing line on MLB moneyline and
  soccer O/U 2.5, and 372 NBA games are too few to tell (recomputed 2026-09-24).
  The soccer row is provisional ([known limitations](../KNOWN_LIMITATIONS.md)). I do **not** claim to beat the close.
- **In-game**, adding the realized score improves a static pregame forecast ([stricter re-run](../evidence/harness/S261_ingame_headline_rederive_v2_attempt2_2026-09-04.md): NBA Brier 0.2188 -> 0.1632, MLB 0.2490 -> 0.1280).
  Most of the gain is the score itself, and the live MLB price is still closer to the outcome ([cleaned MLB comparison](../evidence/harness/S541_gate_a0_rederive_2026-09-29.md)).
- Everything is **units / probability only -- there is no dollar figure anywhere**, paper
  mode only, and real-money execution is **default-DENY**. (Truth source for any claim:
  `docs/JOB_EVIDENCE_PACKET.md`.)

---

## The two front ends

There are two surfaces, both read-only over the same backend:

```
  Next.js webapp (/bets, /games, /p6)  ->  reads  ->  Auto-API  http://127.0.0.1:8099
  FastAPI/Jinja dashboard (/tonight ...) ->          (api/main.py, ~99 endpoints, + predict_service/app.py)
```

The webapp's API base is `NEXT_PUBLIC_P5_BASE`, defaulting to `http://127.0.0.1:8099`
(`webapp/lib/p5api.ts`). The typed client lives in `webapp/lib/p5api.ts` /
`webapp/lib/api.ts`; every fetch degrades to an explicit **Unavailable** sentinel on
error -- it is **never green-on-missing** and never fabricates a slate.

The five sports served are `nba`, `mlb`, `soccer`, `soccer_intl`, `tennis`
(`SPORTS` in `webapp/lib/p5api.ts`).

---

## The pages

On the public site `/bets` now redirects to `/desk/` and `/p6` to `/games/`
(`webapp/lib/redirects.ts`); the descriptions below are of the original terminal pages.

### `/bets` -- Best Bets card board

The flagship view (`webapp/app/(terminal)/bets/page.tsx`). Cards are grouped into **Live / Pregame /
Done** sections and ordered by model-vs-market divergence, confidence and closing-line value.
That order is not evidence that the top card is right: a large divergence is often a stale price or a
model error. A "no bet" result is a normal outcome and is shown as one. Backed by `GET /api/bestbets/board`.

Each card (its component is no longer in the tree) shows:

| On the card | Field | What it means |
|---|---|---|
| `NYK @ SAS` | `matchup` | The two sides. |
| `prop:pts +24.5 over` | `market_type` + `line` + `side` | Market, the posted line, and which side the model leans. |
| **Model p** | `model_prob` [0,1] | The **calibrated** model probability for that side. |
| **Market p** | `market_prob` [0,1] | The **devigged** market probability (vig removed). |
| **Calibrated divergence** | `edge_vs_market` = `model_prob - market_prob` | A signed calibration signal. **Not a profit/edge claim.** Negative is a valid under/away lean, never an error. |
| **Best book** `+105` | `best_book` + `best_odds` | Best price across books, shown in American odds. |
| **Units** `0.50u` | `units` | Quarter-Kelly stake **in units, never dollars** (can be <1 or >1). |
| **Tier** `S/A/B/C` | `tier` | Confidence/quality bucket from the gate; `--` / null means **no actionable bet**. |
| **CLV** | `clv` | See below. `null` renders as `INSUFFICIENT_DATA`. |
| **signal 60%** | `confidence` | A derived proxy from EV magnitude (`|ev|*5`, clamped). **Not** a profit claim. |

Honesty guards baked into the component: a `degenerate_model` card renders an explicit
`no_bet`; settled games render a settled label; divergence colour is keyed to *magnitude*,
never sign (a negative divergence is never red).

### `/games` -- the slate

Per-sport list of game cards (`webapp/app/(terminal)/games/page.tsx`). Each card is one matchup +
the **one coherent prediction** (probability) + a few key markets + a best-bet chip
(units + tier, or an honest **NO BET**; the published snapshot shows no chip). Click through to `/games/[sport]/[gameId]`.

### Card detail -- `/bets/[sport]/[gameId]`

The full per-game view (the "View detail" link on every card). Same numbers as the card,
expanded with the multi-book line comparison and per-prop line-move history.

### `/p6` -- the dashboard

The operator dashboard (`webapp/app/(terminal)/p6/page.tsx`), read-only over the Auto-API. Panels
include the slate browser, a live CLV scoreboard, the parity grid (cross-sport
coverage/loop health -- a broken cell goes **red** and fails the gate), the self-improve
ratchet (off until its switch file exists; `go.ps1` creates it, see [07](07_RUN_AND_MONITOR.md)), the in-game panel, ops/health, and
the paper trail streamed over SSE. It **reads** canonical values; it never recomputes them.

---

## The APIs (what the pages call)

All paths are relative to the Auto-API base (`http://127.0.0.1:8099`). Defined in
`webapp/lib/p5api.ts`; served by `api/main.py`.

| Endpoint | Returns |
|---|---|
| `GET /api/bestbets/board?sport=&tier=&status=` | Ranked best-bet cards (the `/bets` board). |
| `GET /api/predict/{sport}` | Latest snapshot **envelope** for a sport (`status: "ok"` when live). |
| `GET /api/predict/{sport}/{game_id}` | One game's coherent projection. |
| `GET /api/predict/props/{sport}?game_id=` | Player-prop board (`model_prob`, `line`, `tier`); degrades to **Unavailable** in the offseason. |
| `GET /api/results/{sport}?game_id=` | Settled finals -- real scores or nothing. |
| `GET /api/ingame/{sport}/{game_id}/full` | Composite live payload: score + win-prob + boxscore + prop projections + CLV status. |
| `GET /api/paper/clv` | Aggregate CLV scoreboard (units/probability only). |
| `GET /api/quant/{sport}/validate` | Per-game, per-market auditable verdicts (tier/units/edge/CLV/`gate_proven`). Most are `no_bet` / match-the-close -- a **success**. |
| `GET /api/status.all_honest` | The single product-wide honesty bit: `ok=true` only if **no** face violates a rail. |

Note the contract on `market_prob`: the backend derives it as **`1 / fair_odds`** (the
de-vigged fair probability), `null` when no line is available
(`predict_service/frontend/paper_predictions_routes.py`). So `fair_odds` is the
model's fair price; `market_prob` is its probability form; `model_prob` is the model's
own calibrated probability; and `edge_vs_market = model_prob - market_prob`.

---

## The CLI -- `predict-matchup`

For a one-off forecast without the web stack, use the `predict-matchup` skill, which wraps
the one-matchup command `scripts/platformkit/predict_matchup.py`:

```bash
# pregame
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL --markdown

# in-game (24 minutes elapsed, BOS 55 - LAL 50)
python -m scripts.platformkit.predict_matchup --sport nba --home BOS --away LAL \
  --elapsed 24 --home-score 55 --away-score 50 --markdown
```

It prints `p_home_win` for the pregame block, and -- when a complete live state is supplied
-- an `ingame` block with the re-priced `p_home_win` plus a `pregame_p_home` field so you
can see the conditioning move. The CLI is in the private repository, so it does not run on a
public clone. On a private clone with no local corpus it prints an
"unavailable" note and **exits 0** -- it never fabricates a number.

---

## How in-game predictions update live

A pregame number is static for a matchup. The **live** number is produced by feeding the
realized score state through the in-game repricer + recalibrator
(`src/prediction/live_engine.py`; CLI path `_ingame_block` in `predict_matchup.py`). On the
pages, the in-game payload comes from `GET /api/ingame/{sport}/{game_id}/full` and updates
via the per-game SSE stream:

```
  game in progress
        |
        v
  realized score state  --(repricer + in-game recalibrator)-->  conditional win-prob
        |                                                              |
        +------ SSE  /api/stream/game/{sport}/{gid}  ----> /p6 InGamePanel, card detail
```

The conditioned forecast is sharper than the static prior. That is calibration, **not a dollar edge**:
a live book sees the same score, and on MLB its price was closer to the outcome. When
no live in-play closing price exists (e.g. NBA offseason), **CLV shows
`INSUFFICIENT_DATA`** rather than a fabricated value.

---

## Reading CLV honestly

CLV (closing-line value) asks whether the recorded price was **better than the close**
([definition](../CLV_AND_MARKOUT.md)). It is shown carefully:

- `clv = null` -> renders `CLV: INSUFFICIENT_DATA` (amber, **never green**). This is the
  common case today because liquid in-play closing prices are not yet captured.
- A numeric CLV is coloured by sign and flagged `(proxy)` when computed against a
  last-seen pre-tip line rather than a true close (`clv_is_proxy`).

Do **not** read the divergence column or the units number as profit. No qualifying closing-line-value
reading exists yet. An earlier private backtest reported a value near **0**; no public file supports it.

---

## Where to look in the repo

- `webapp/app/(terminal)/bets/page.tsx` -- the `/bets` Best Bets board page.
- `webapp/app/(terminal)/games/page.tsx` -- the `/games` slate.
- `webapp/app/(terminal)/p6/page.tsx` -- the `/p6` dashboard and its panels.
- `webapp/lib/p5api.ts` -- the typed API client: every endpoint path, `P5_BASE`, `SPORTS`, the Unavailable sentinel.
- `webapp/lib/api.ts` -- product-status / honest-findings layer on top of `p5api`.
- `webapp/lib/types.ts` -- the wire types (`model_prob`, `line`, `tier`, CLV fields).
- `predict_service/frontend/paper_predictions_routes.py` -- the `market_prob = 1/fair_odds` contract.
- `scripts/platformkit/predict_matchup.py` -- the pregame + in-game command.
- `.claude/skills/predict-matchup/SKILL.md` -- how to invoke that CLI.
- `src/prediction/live_engine.py` -- the in-game projection / repricer.
- `api/main.py` -- the FastAPI surface (~99 endpoints across 12 routers) behind the Auto-API.
- `docs/JOB_EVIDENCE_PACKET.md` -- the truth source for every number and the do-not-claim list.
