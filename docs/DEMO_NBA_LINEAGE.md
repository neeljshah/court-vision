# Demo Guide, part 2: the older NBA application and video pipeline

> **Status:** guide to private code, split from [DEMO.md](DEMO.md) 2026-12-30; the commands were not re-run that day. The video pipeline has been paused since 2026-09-17. None of these commands runs on a public clone; what does run is listed in [REPRODUCE.md](../REPRODUCE.md).

**On this page:** [The FastAPI app](#the-fastapi-app-nba-computer-vision-lineage) - [Prediction commands](#nba-prediction-cli-demo-lineage) - [Video pipeline](#cv-pipeline-demo-nba-computer-vision-lineage) - [Architecture](#architecture-reference)

---

## The FastAPI App (NBA computer-vision lineage)

The NBA serving layer is part of the CV lineage, not the predictor product. It is
a substantial engineering demonstration of the decision-layer mechanics.

Start the server:

```bash
uvicorn api.main:app --reload --port 8000
```

Open `http://localhost:8000/docs` for the Swagger UI (~99 endpoints, 12 routers).

### Key routes to explore

| Endpoint | What it shows |
|---|---|
| `GET /tonight` | Tonight's slate: predicted props per player |
| `GET /results` | Historical prediction vs actual results |
| `POST /api/predict/player` | Single-player prediction (JSON) |
| `POST /api/devig` | Strip vig from any two-sided market (Shin default) |
| `GET /api/props/edges` | Model vs live book lines -- **estimated edge, not realized ROI** |
| `GET /api/risk/status` | Drawdown kill-switch state + bankroll health |
| `GET /health/ops` | Scraper lag, CLV hit-rate, drift flags |
| `WebSocket /ws/live` | Real-time in-game projection stream |
| `GET /sse/live_edges` | Server-sent events: cross-book line discrepancies |

### Honest framing for the betting views

Any "edge %" or "EV" displayed in the `/api/props/edges` view is an
**estimate** from a model that has not beaten closing prices on any market
tested. The strongest candidate signal (assists) was withdrawn on 2026-07-21
after it reversed in the playoffs; no return or dollar edge is claimed anywhere.
A displayed "edge" is a difference between two numbers, not a reason to bet.

The dashboard is useful for observing the decision-layer mechanics
(de-vig -> edge -> Kelly -> CLV tracking) as an engineering demonstration.

---

## NBA Prediction CLI Demo (lineage)

These are the original NBA-only prop CLIs from the CV lineage. Any displayed
"edge %" or "EV" is an estimate from a model that has not beaten closing prices
(the assists claim was withdrawn 2026-07-21); treat them as an engineering
demonstration, not a claimed edge. The
product-level predictor is the `predict_matchup` CLI in [DEMO.md](DEMO.md).

### Single player

```bash
python scripts/predict_player.py --name "Nikola Jokic" --opp LAL --home --rest 2
```

Output: 7 stat predictions (PTS / REB / AST / FG3M / STL / BLK / TOV) with
80% quantile intervals (q10-q90), L5/L10 baselines, and a Kelly-sized estimate
if `|edge| > 0.5` vs a supplied line.

### Full slate

```bash
python scripts/predict_slate.py
python scripts/predict_slate.py --save    # writes data/predictions/<date>.csv
```

Runtime: ~3 min for a 15-game slate.

### Compare to sportsbook lines

```bash
# Edit example_lines.csv with tonight's lines, then:
python scripts/compare_to_lines.py example_lines.csv --kelly --bankroll 1000
```

Output: predictions ranked by estimated EV with Kelly-sized stake suggestions.
These are estimates from a model that has not demonstrated a net edge vs real
closing lines on any stat (the assists candidate was retracted 2026-07-21). Use as an engineering demonstration.

### Daily orchestrator (full ingest -> predict -> compare chain)

```bash
# Morning
python scripts/daily_run.py --auto-lineups --auto-lines --kelly --bankroll 1000

# Evening (settle against actuals)
python scripts/daily_run.py --settle --date 2026-05-24
```

---

## CV Pipeline Demo (NBA computer-vision lineage)

The earlier basketball computer-vision pipeline (paused since 2026-09-17; the newer football sample is in
[FOOTBALL_TRACKING.md](FOOTBALL_TRACKING.md)) converted broadcast video into player court
coordinates and behavioral features. Cost on a consumer RTX 4060: an estimated ~$0.48 per game in compute (about 6 hours at $0.08 an hour; not re-measured; 
[CV_TRACKING](CV_TRACKING.md)).

```bash
# Requires a local NBA broadcast video file
python scripts/run_clip.py --video data/videos/game.mp4 --no-show
```

**What to look for in the output:**

- `data/tracking_data.csv`: per-frame player (x, y) in court feet
- Console: homography RMSE, tracked-slot counts, re-ID hit rate
- The tracker maintains ~5-6 stable slots per frame on the calibration clip;
  reliable 10-player tracking on full broadcast footage is not yet demonstrated

**Status of the video features:** they have a path into the feature pipeline, but
no forecast gain from them was ever measured. See `docs/KNOWN_LIMITATIONS.md`.

---

## Architecture Reference

```
broadcast video
      v
YOLOv8n ball/player detector
      v
SIFT homography (with EMA smoothing + replay suspension)
      v
6D Kalman + Hungarian tracker (AdvancedFeetDetector)
      v
OSNet re-ID + HSV histogram (player identity)
      v
EasyOCR scoreboard + jersey
      v
EventDetector (shots, fouls, rebounds, turnovers)
      v
data/tracking_data.csv
      v (joins with NBA API data)
src/features/feature_engineering.py
      v
prop models (XGB/LGB/MLP stack, ~51K player-games OOF)
win-prob model (XGBoost, expanding walk-forward)
Monte Carlo possession sim (src/sim/basketball_sim.py)
      v
FastAPI serving layer (~99 endpoints)
Jinja dashboard (18 templates)
Next.js frontend (webapp/)
```

---
<!-- nav-footer -->
**Navigate:** [Up: full doc map](INDEX.md) - [Home](../README.md) - [Glossary](GLOSSARY.md)
