# webapp -- the CourtVision site and the local dashboard UI (:3000)

**Status (2026-12-30): current.** The public site is the live part; the local dashboard needs private services.

**Open the site:** [home](https://neeljshah.github.io/court-vision/) -
[football tracking](https://neeljshah.github.io/court-vision/soccer-tracking/)
([sample coordinates](public/soccer-tracking/sample_output.csv), [limits](../docs/FOOTBALL_TRACKING.md)) -
[tracking by sport](https://neeljshah.github.io/court-vision/tracking/) -
[forecast calibration](https://neeljshah.github.io/court-vision/analytics/calibration/)
([data check](scripts/verify-public-json.mjs))

This Next.js app has two builds. The **public site**
(https://neeljshah.github.io/court-vision/) is a static export of committed
snapshot data, built with `NEXT_PUBLIC_DATA_MODE=snapshot` by
[deploy-demo.yml](../.github/workflows/deploy-demo.yml);
[docs/ANALYTICS_SITE.md](../docs/ANALYTICS_SITE.md) maps its pages. The rest of
this file covers the **local build** in front of the live services. `go.ps1`, the
predict-service and the boards API are not in the public repository.

Next.js app served by the supervised stack (`go.ps1` -> supervisor `m1_ui`).
Read-only over the predict-service Auto-API (:8099) and boards API (:8098).
Paper/units only -- no $ fields, no edge claims anywhere in the UI.

## Production build only (the .next gotcha)

`go.ps1` sets `NBA_AI_UI_CMD=npm run start`, so the stack serves the
**production build** in `webapp/.next/`, NOT the dev server. The dev server's
incremental compile was corrupting under load (unstyled pages), which is why
prod-serve is the default.

Consequences:

- A production build must exist. First clone or missing `.next/`:

      cd webapp
      npm install     # first time only
      npm run build   # compiles to webapp/.next/

- **Every front-end change requires `npm run build`** before it appears on
  :3000. Editing a component and restarting the stack is NOT enough -- the old
  compiled assets in `.next/` keep serving.
- If :3000 serves stale or unstyled pages after a build, delete `.next/` and
  rebuild (`rm -rf .next && npm run build`) -- a partially-written `.next/cache`
  can poison subsequent incremental builds.
- Backend changes (predict_service/, scripts/platformkit/) do NOT need a
  front-end rebuild.

Dev server (hot reload) when you want it:

    $env:NBA_AI_UI_CMD = "npm run dev"
    .\go.ps1

## Layout

- `app/(analytics)/analytics/` -- the research pages (calibration, papers,
  findings, players, lab, Ask Scout).
- `app/(terminal)/` -- the home page, `games/`, `desk/`, `paper-trading/`,
  `evidence/`, `receipts/`, `methodology/`, `graveyard/`, `how-it-works/` and
  `about/`. Older routes such as `p6/`, `system/`, `bets/` and `risk/` are
  redirect pages; their targets are in `lib/redirects.ts`.
- `lib/p5api.ts`, `lib/types_w12.ts` -- API client + response shapes.

Tests: `cd webapp && npx vitest run <file>` (per-file only, same rule as pytest).
