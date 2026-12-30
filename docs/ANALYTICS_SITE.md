# The Analytics Site -- a Reviewer's Map

**Live site:** https://neeljshah.github.io/court-vision/

> **Status:** current map, checked 2026-12-30 against the public source. The file counts were recounted that day; the URL check in section 1 is older and carries its own date.

**Contents:** [1. Pages](#1-site-map) - [2. Data folders](#2-what-showcase-vs-insights-vs-other-data-folders-mean) - [3. How a number gets there](#3-how-a-number-gets-onto-the-site) - [4. Checks](#4-what-stops-a-wrong-number-from-shipping) - [5. Withdrawals](#5-revisions-and-withdrawals) - [6. Verify it yourself](#6-how-to-verify-locally) - [7. Shared components](#7-evidence-kit-both-halves-render-a-number-the-same-way) - [8. Limits](#8-known-limits-honest)

The site has three parts, all static and dated:

| Part | What a visitor finds | How it is built |
|---|---|---|
| Home, evidence and desk pages | the forecast scorecard against the closing price, claims and withdrawals, the paper desk | Next.js, from committed JSON and Markdown |
| Analytics (`/analytics/`) | calibration, findings, papers, player and team cards, a search page | Next.js, from committed JSON |
| Tracking (`/tracking/`, `/soccer-tracking/`) | football and basketball positions drawn from TV footage | standalone HTML files under `webapp/public/`, built by private code |

[`.github/workflows/deploy-demo.yml`](../.github/workflows/deploy-demo.yml) exports the
Next.js app (`webapp/`) to static HTML and deploys everything to GitHub Pages.
The Next.js pages read their figures from committed files, and most link to the
file and the date it was measured. The tracking pages do not follow that path:
their inputs are private, and only a sample of the football output is published.
**This is a calibration reader. It makes no edge, ROI, or profit claim** --
see [`docs/JOB_EVIDENCE_PACKET.md`](../docs/JOB_EVIDENCE_PACKET.md), the
single truth source for what may and may not be claimed.

This document is the map: for every pillar page, what it shows, where the
number comes from, and what CI gate stops a wrong number from shipping.

---

## 1. Site map

The analytics addresses below answered `200` on 2026-09-17 with
`curl -s -o /dev/null -w "%{http_code}" -L <url>`. The first eight rows were added or rewritten
on 2026-12-30 from the page sources, without a new address check.

| Page | What it shows | Source artifact(s) | Generator module |
|---|---|---|---|
| [Home](https://neeljshah.github.io/court-vision/) | The forecast scorecard: each pregame market against the closing price, the state of the paper desk, the saved-result checks | [`CANONICAL_FIGURES.json`](evidence/CANONICAL_FIGURES.json), [`latest.json`](../webapp/public/data/desk/latest.json), [`cross_sport_scoreboard.json`](../webapp/public/data/showcase/cross_sport_scoreboard.json) | [`gen-figures.mjs`](../webapp/scripts/gen-figures.mjs) and the desk export (private) |
| [Football tracking](https://neeljshah.github.io/court-vision/soccer-tracking/) and [its details](https://neeljshah.github.io/court-vision/soccer-tracking/details/) | Player positions from TV broadcasts on a drawn pitch, with what was checked and what is not measured | [`sample_output.csv`](../webapp/public/soccer-tracking/sample_output.csv); the match results behind the drawings are private | standalone pages, built by private code; [write-up](FOOTBALL_TRACKING.md) |
| [Tracking by sport](https://neeljshah.github.io/court-vision/tracking/) and [basketball checks](https://neeljshah.github.io/court-vision/tracking/basketball/) | Which sports have a tracker, and every basketball check, failed ones included | private check records | standalone pages, built by private code; [write-up](BASKETBALL_TRACKING.md) |
| [Evidence](https://neeljshah.github.io/court-vision/evidence/) | Claims with their verdicts and source files | [`evidence_index.json`](../webapp/public/data/showcase/evidence_index.json), joined at build time with one text per claim in [`docs/evidence/`](evidence/) | the evidence index module; claim texts are authored |
| [Desk](https://neeljshah.github.io/court-vision/desk/) | The paper desk: status, refusals, model cards, health | [`latest.json`](../webapp/public/data/desk/latest.json) | desk export (private) |
| [Paper trading](https://neeljshah.github.io/court-vision/paper-trading/) | Simulated bets, night by night, with the date of the last night listed | [`webapp/public/demo-data/`](../webapp/public/demo-data) | snapshot export (private) |
| [Rejected ideas](https://neeljshah.github.io/court-vision/graveyard/) | What was tested and failed | [`reject_graveyard.json`](../webapp/public/data/showcase/reject_graveyard.json), [`honesty_exhibit.json`](../webapp/public/data/showcase/honesty_exhibit.json), [`mechanism_survival.json`](../webapp/public/data/showcase/mechanism_survival.json) | the modules of the same names |
| [Analytics index](https://neeljshah.github.io/court-vision/analytics/) | Every analytics page, grouped by the question it answers | published result files | n/a (page list in the source) |
| [Papers](https://neeljshah.github.io/court-vision/analytics/papers/) | Index of published research papers, one per calibration/measurement question | [`webapp/public/data/papers/`](../webapp/public/data/papers) (29 files) | authored papers, evidence-checked against `out/*.json` by `check-paper-evidence.mjs` |
| [Papers / one paper](https://neeljshah.github.io/court-vision/analytics/papers/how-to-read-a-courtvision-paper/) | A single paper's sections with inline evidence citations | [`how-to-read-a-courtvision-paper.json`](../webapp/public/data/papers/how-to-read-a-courtvision-paper.json) | n/a (authored; evidence resolved at build time) |
| [Calibration](https://neeljshah.github.io/court-vision/analytics/calibration/) | Reliability bins (mean predicted vs. observed) with bootstrap CIs, model vs. market | [`calibration_stability.json`](../webapp/public/data/showcase/calibration_stability.json) | `scripts/platformkit/analytics_showcase/calibration_stability.py` |
| [State reliability](https://neeljshah.github.io/court-vision/analytics/state-reliability/) | Calibration error by probability band x game-state time bucket, model vs. closing reference | [`state_conditioned_calibration.json`](../webapp/public/data/showcase/state_conditioned_calibration.json) | `scripts/platformkit/analytics_showcase/state_conditioned_calibration.py` |
| [Forecaster](https://neeljshah.github.io/court-vision/analytics/forecaster/) | In-game Brier comparison for NBA and MLB: pregame-only, score-only and combined forecasts (not a market comparison) | [`forecaster-arms.json`](../webapp/public/data/forecaster/forecaster-arms.json) | n/a (recorded from [`INGAME_PROOF.md`](INGAME_PROOF.md)) |
| [Experimental measurements](https://neeljshah.github.io/court-vision/analytics/novel/) | Candidate novel-stat cards (market foresight, schedule fatigue, load-bearing index, etc.), each with a SHIP/REJECT-style verdict | [`novel_stats_index.json`](../webapp/public/data/showcase/novel_stats_index.json) | `scripts/platformkit/analytics_showcase/novel_stats_index.py` |
| [Measurement lab](https://neeljshah.github.io/court-vision/analytics/lab/) | Interactive scatter/distribution explorer over established + candidate measurements | `webapp/public/data/showcase/*.json` (module-selectable) | varies by selected module |
| [Compare](https://neeljshah.github.io/court-vision/analytics/compare/) | Side-by-side comparison of two Atlas profiles within one published pack (client-side fetch of static JSON) | `webapp/public/data/showcase/atlas_*.json` | `scripts/platformkit/analytics_showcase/atlas_factory.py` family |
| [Library](https://neeljshah.github.io/court-vision/analytics/browse/) | Searchable index of every published measurement, finding, and explainer | [`explainers.json`](../webapp/public/data/explainers/explainers.json) + showcase/insights/papers/findings indexes | `libraryData.ts` composes from the same showcase/insights/papers artifacts |
| [Ask Scout](https://neeljshah.github.io/court-vision/analytics/ask/) | Q&A search over the published corpus; answers cite source artifacts | [`webapp/public/data/ask/corpus.json`](../webapp/public/data/ask) + every showcase/paper/explainer artifact | `scripts/platformkit/analytics_showcase/build_ask_corpus.py` |
| [Findings](https://neeljshah.github.io/court-vision/analytics/findings/) | Index of individually-titled research findings (momentum, parity, shrinkage, verdict flips, etc.) | [`findingsIndex.ts`](../webapp/lib/analytics/findingsIndex.ts) composed from each finding's own artifact | one generator per finding, e.g. `nba_momentum_tested.py`, `league_parity_index.py` |
| [Findings / Retraction](https://neeljshah.github.io/court-vision/evidence/retractions/) | Six withdrawn headline figures with defect, withdrawal date, editorial date, and replacement | [`packetTable.ts`](<../webapp/app/(terminal)/evidence/retractions/packetTable.ts>), which reads `docs/JOB_EVIDENCE_PACKET.md` at build time | authored; not a generated artifact |
| [Findings / Data integrity](https://neeljshah.github.io/court-vision/analytics/findings/ingame-join-integrity/) | The in-game join-integrity incident: fail-closed audit, revision-2 re-segmentation, before/after receipts | [`mlb-ingame-integrity.json`](../webapp/public/data/audits/mlb-ingame-integrity.json), [`mlb-ingame-regeneration.json`](../webapp/public/data/audits/mlb-ingame-regeneration.json), [`mlb-ingame-timing-regeneration.json`](../webapp/public/data/audits/mlb-ingame-timing-regeneration.json) | `scripts/platformkit/check_ingame_join_integrity.py`, `scripts/platformkit/segment_ingame_join.py` |
| [About](https://neeljshah.github.io/court-vision/analytics/about/) | Scope statement, what is/isn't claimed, and how to read the site | authored copy | n/a |
| [Evidence & Platform](https://neeljshah.github.io/court-vision/analytics/evidence/) | Chart gallery + pipeline ledger + links to `JOB_EVIDENCE_PACKET.md` / `PLATFORM.md` / `KNOWN_LIMITATIONS.md` | `webapp/public/img/showcase/*.png` + [`site_manifest.json`](../webapp/public/data/showcase/site_manifest.json) | `scripts/platformkit/analytics_showcase/build_site_manifest.py` |
| [Explainers](https://neeljshah.github.io/court-vision/analytics/explainers/) | Plain-language essays explaining methodology (Brier, ECE, walk-forward, etc.) | [`explainers.json`](../webapp/public/data/explainers/explainers.json) | authored |
| [Research loop / claim history](https://neeljshah.github.io/court-vision/analytics/the-loop/) | The full ledger of every forward claim made, with verdict and date | [`fwd_claim_scoreboard.json`](../webapp/public/data/showcase/fwd_claim_scoreboard.json) | `scripts/platformkit/analytics_showcase/fwd_claim_scoreboard.py` |
| Inspector: module detail (dynamic, e.g. [`/analytics/m/agent_fleet_history/`](https://neeljshah.github.io/court-vision/analytics/m/agent_fleet_history/)) | Raw output + written insight for one showcase module (one static page per module) | `webapp/public/data/showcase/<id>.json` + `webapp/public/data/insights/<id>.json` | the module's own generator; enumerated from `site_manifest.json` |

The source also holds shorter pages for visitors: `/start/`, `/how-it-works/`, `/faq/`,
`/verify/`, `/changelog/`, `/receipts/`, `/records/` and `/methodology/`. A page that is new in
the source appears on the live site only after the next deploy.

Additional footer-only inspectors not repeated above (same showcase/insights
pattern): `pitch-sequencing`, `count-context`, `score-decomposition`,
`residual-anatomy`, `observation-dependence`, `blowout-timing`,
`state-contrasts`, `cross-sport-comparability`, `players` (all-entities
browser). Each reads its own named artifact under `showcase/` or `insights/`
following the same loader pattern documented in Section 3.

---

## 2. What "showcase" vs. "insights" vs. other data folders mean

| Folder | File count | Contents |
|---|---|---|
| [`webapp/public/data/showcase/`](../webapp/public/data/showcase) | 102 | Raw module output JSON -- one file per analytics module, machine-generated |
| [`webapp/public/data/insights/`](../webapp/public/data/insights) | 241 | Headline, verdict and caveat text: 59 files for showcase modules and 182 for individual atlas entities (not every module has one) |
| [`webapp/public/data/papers/`](../webapp/public/data/papers) | 29 | Authored long-form papers with an `evidence[]` array citing showcase/insights artifacts |
| [`webapp/public/data/ask/`](../webapp/public/data/ask) | 10 | Ask Scout's search corpus and answer index |
| [`webapp/public/data/audits/`](../webapp/public/data/audits) | 4 | Incident receipts (the in-game join-integrity finding, plus the NBA schedule-fatigue units audit) |
| [`webapp/public/data/explainers/`](../webapp/public/data/explainers) | 1 | Methodology essays, one JSON file holding all essays |
| [`webapp/public/data/forecaster/`](../webapp/public/data/forecaster) | 1 | Three-arm in-game record (pregame-only, score-only, combined) for the Forecaster page |
| [`webapp/public/data/desk/`](../webapp/public/data/desk) | 1 | Latest status export of the paper desk |
| [`webapp/public/data/forward/`](../webapp/public/data/forward) | 1 | Weekly forward record; no completed week in the export of 2026-09-24 |
| [`webapp/public/demo-data/`](../webapp/public/demo-data) | 117 | Saved answers of the private API, so that the desk pages work without a server |
| [`webapp/public/soccer-tracking/`](../webapp/public/soccer-tracking) and [`tracking/`](../webapp/public/tracking) | pages, not a data folder | Tracking pages, with their pictures and one sample of football positions |

---

## 3. How a number gets onto the site

1. A generator module in [`scripts/platformkit/analytics_showcase/`](../scripts/platformkit/analytics_showcase) (e.g. `calibration_stability.py`) reads a real corpus (e.g. `data/cache/ingame_grade_joined/`) and writes one JSON file to `scripts/platformkit/analytics_showcase/out/<module>.json`, tagged with `as_of` / `generated_on` and an `edge_claimed=False` field.
2. [`check_all.py`](../scripts/platformkit/analytics_showcase/check_all.py) runs every module's own `--check` mode sequentially and writes `out/check_all_report.json` -- a pass/fail scoreboard, not a build step.
3. [`build_site_manifest.py`](../scripts/platformkit/analytics_showcase/build_site_manifest.py) scans `out/*.json` + `out/atlas_*_manifest.json` + `docs/img/*.png` and writes `out/site_manifest.json`: one honest row per module (title, one-liner, `as_of`, evidence-page link) plus top-level counts. Paths are always repo-relative, never a box-local absolute path.
4. [`validate_webapp_artifacts.py`](../scripts/platformkit/analytics_showcase/validate_webapp_artifacts.py) shape-validates every artifact the webapp will blindly `as T`-cast in TypeScript, so a shape drift fails loudly here instead of silently rendering wrong.
5. [`stage_webapp_assets.py`](../scripts/platformkit/analytics_showcase/stage_webapp_assets.py) copies `out/*.json` into `webapp/public/data/showcase/` (and chart PNGs into `webapp/public/img/showcase/`, and the five forecaster aggregates into `webapp/public/data/showcase/forecaster/`), repairing mojibake and rewriting any leaked absolute path to repo-relative. Authors do not run this by hand; the gate phase does, and it is committed to git.
6. A page's server loader (e.g. [`webapp/lib/analytics/stateReliability.server.ts`](../webapp/lib/analytics/stateReliability.server.ts)) reads the committed file straight off disk at Next.js build time with `readFileSync(join(process.cwd(), "public", "data", "showcase", "<file>.json"))` -- some pages (Compare, parts of the Lab) instead `fetch()` the same static JSON client-side from `/data/showcase/`, since the file is already public.
7. The page component renders the parsed JSON. Some pages also count, sort or subtract at build time; the inputs are the same committed files.
8. `next build` with `NEXT_PUBLIC_DATA_MODE=snapshot` statically exports every route (module pages included, via `generateStaticParams()` off `site_manifest.json`) to `webapp/out/`, which GitHub Pages serves as-is -- there is no live backend and no runtime fetch to anything outside the committed JSON.

---

## 4. What stops a wrong number from shipping

| Gate | File | What it blocks | Runs |
|---|---|---|---|
| Artifact shape validation | [`scripts/platformkit/analytics_showcase/validate_webapp_artifacts.py`](../scripts/platformkit/analytics_showcase/validate_webapp_artifacts.py) | A JSON shape drift that a blind TypeScript `as T` cast would silently mis-render | before staging, part of the showcase build |
| Module self-check | [`scripts/platformkit/analytics_showcase/check_all.py`](../scripts/platformkit/analytics_showcase/check_all.py) | A module whose `--check` mode fails (e.g. artifact was never rebuilt) | [`proof.yml`](../.github/workflows/proof.yml): on a push that changes the showcase code or `docs/evidence/`, every Monday, and by hand; the report is uploaded with the run |
| Analytics unit tests | [`.github/workflows/deploy-demo.yml`](../.github/workflows/deploy-demo.yml) (`Analytics unit tests` step, 214 named `vitest` runs, one process each) | Component/loader logic regressions across calibration, lab, compare, library, ask, findings | on every push to `webapp/**` on `master` |
| Verify published JSON | [`webapp/scripts/verify-public-json.mjs`](../webapp/scripts/verify-public-json.mjs) | Non-finite numbers (`NaN`/`Infinity`) or malformed JSON reaching the public data tree | `deploy-demo.yml`, pre- and post-export |
| Verify paper evidence | [`webapp/scripts/check-paper-evidence.mjs`](../webapp/scripts/check-paper-evidence.mjs) | A published paper citing an evidence artifact that doesn't exist, or using forbidden betting/wagering language | `deploy-demo.yml` |
| Client-import boundary | [`webapp/scripts/check-client-imports.mjs`](../webapp/scripts/check-client-imports.mjs) | A `"use client"` component reaching a module that imports `node:fs`/`node:path` (passes locally, fails only in static `next build`) | `deploy-demo.yml`, post-export |
| Analytics copy scan | [`webapp/scripts/check-analytics-copy.mjs`](../webapp/scripts/check-analytics-copy.mjs) | Prohibited betting-adjacent words (wager, bankroll, payout, and similar -- see the script's own token list) appearing anywhere in analytics source or published data | `deploy-demo.yml`, post-export (`--data` flag also scans `public/data/*`) |
| Export shape verification | [`webapp/scripts/verify-analytics-export.mjs`](../webapp/scripts/verify-analytics-export.mjs) | Required routes missing from the static export, or the export otherwise malformed | `deploy-demo.yml`, post-export |
| Typecheck (hard gate) | [`.github/workflows/webapp-qa.yml`](../.github/workflows/webapp-qa.yml) (`npm run typecheck`) | Type contract violations across the webapp | on every push/PR touching `webapp/**` |
| Honesty gate (hard gate) | [`webapp-qa.yml`](../.github/workflows/webapp-qa.yml) (`Honesty gate` step) | Five of the six retracted headline figures (the sixth collides with legitimate tennis rates; see Known limits and `docs/JOB_EVIDENCE_PACKET.md`'s do-not-claim list) appearing in shipped HTML outside pages that explicitly frame it as a retraction | `webapp-qa.yml`, post-export |
| Page-count tripwire (hard gate) | [`webapp-qa.yml`](../.github/workflows/webapp-qa.yml) (`Page-count tripwire` step) | A template refactor silently dropping thousands of exported routes (fails if fewer than 1700 HTML pages exist) | `webapp-qa.yml`, post-export |
| Lint / unit tests (report-only) | `webapp-qa.yml` | Reported as warnings, not blocking | `webapp-qa.yml` |
| Performance budget (hard gate) | [`webapp/scripts/perf-budget.mjs`](../webapp/scripts/perf-budget.mjs) | A listed page whose gzip JS, CSS or HTML exceeds [`budget.json`](../webapp/perf/budget.json), or an image over its size cap | `webapp-qa.yml`, post-export |
| Accessibility (hard gate) | [`webapp/scripts/a11y-gate.mjs`](../webapp/scripts/a11y-gate.mjs) | Any serious or critical axe-core violation on the listed pages, in either theme | `webapp-qa.yml`, post-export |
| Recompute one published row (hard gate) | [`verify.yml`](../.github/workflows/verify.yml) | The published soccer row and its per-match file disagreeing, or the file not matching its checksum | every push to `master` and every pull request |

Two site workflows run independently on the same push: `deploy-demo.yml` builds
and ships the site; `webapp-qa.yml` is the honesty/regression signal and does
not gate the deploy itself -- a human treats a red `webapp-qa` run as the
signal that a hard invariant broke.

---

## 5. Revisions and withdrawals

The site keeps two separate mechanisms for "this number changed" and "this
number was wrong":

**Regeneration receipts (in-game join-integrity incident).** In 2026-09,
[`mlb-ingame-integrity.json`](../webapp/public/data/audits/mlb-ingame-integrity.json)
recorded a fail-closed audit finding that some stored MLB/soccer in-game tick
files mixed more than one real game. The corpus was re-segmented
(`scripts/platformkit/segment_ingame_join.py`) and re-checked
(`scripts/platformkit/check_ingame_join_integrity.py`), and 13 exposed
artifacts were rebuilt from the segmented corpus. The resulting
[`mlb-ingame-regeneration.json`](../webapp/public/data/audits/mlb-ingame-regeneration.json)
and
[`mlb-ingame-timing-regeneration.json`](../webapp/public/data/audits/mlb-ingame-timing-regeneration.json)
are **revision 2** receipts: each carries `revision_published: 2`, a
`supersedes` block naming the withdrawn revision 1 and why, a
`segmentation.per_sport` before/after file and tick count, and a per-artifact
`n_before` / `n_after` / `headline_before` / `headline_after` table. This is
rendered live on
[Findings / Data integrity](https://neeljshah.github.io/court-vision/analytics/findings/ingame-join-integrity/).
The loader for all three receipts is
[`ingameJoinIntegrity.server.ts`](<../webapp/app/(analytics)/analytics/findings/ingame-join-integrity/ingameJoinIntegrity.server.ts>).

**Retractions (measurement failures, not corpus fixes).** Six headline
figures published earlier in the project's history were withdrawn because
their measurement method itself was wrong (leakage, wrong-scale grid, a
market-follow artifact mistaken for a model result). These stay visible,
struck through, on
[Findings / Retraction](https://neeljshah.github.io/court-vision/evidence/retractions/) --
each entry names the withdrawn figure, the measurement failure, the
withdrawal date (or says "date not recorded" if the source doesn't state
one), the editorial date of the record, and a replacement only when one with
a dated calibration measure exists. The withdrawal source is
[`docs/JOB_EVIDENCE_PACKET.md`](../docs/JOB_EVIDENCE_PACKET.md).

**Claim history (the full ledger).** Every forward claim the project has
made -- verified, null, or retracted -- is scored in
[`fwd_claim_scoreboard.json`](../webapp/public/data/showcase/fwd_claim_scoreboard.json)
and rendered on
[Research loop](https://neeljshah.github.io/court-vision/analytics/the-loop/)
via [`claimHistory.server.ts`](../webapp/lib/analytics/claimHistory.server.ts).
An honest null result is recorded as a success, not omitted.

---

## 6. How to verify locally

Everything below runs from a bare clone; nothing reads `data/` or `vault/`
(both are local-only and gitignored, absent from a fresh clone).

| Command | What it checks | Needs `node_modules`? |
|---|---|---|
| `cd scripts/platformkit/analytics_showcase && python check_all.py` | Every showcase module's own `--check` self-test | No (Python only) |
| `python -m scripts.platformkit.analytics_showcase.build_site_manifest --check` | The committed manifest has the expected fields, and its check totals match the check report | No |
| `python -m scripts.platformkit.analytics_showcase.validate_webapp_artifacts` | Shape-validates every committed showcase artifact | No |
| `cd webapp && npm ci` | Installs deps -- required before any command below | -- |
| `npm run typecheck` | TypeScript contract (hard gate in CI) | Yes |
| `npm run build` (with `NEXT_PUBLIC_DATA_MODE=snapshot NEXT_PUBLIC_BASE_PATH=/court-vision`) | Full static export to `webapp/out/` | Yes |
| `node scripts/verify-public-json.mjs` | Malformed/non-finite JSON in `public/data` | Yes (Node built-ins only, but run from `webapp/`) |
| `node scripts/check-paper-evidence.mjs` | Every paper's evidence citations resolve | Yes |
| `node scripts/check-client-imports.mjs` | No client component reaches `node:fs`/`node:path` | Yes |
| `node scripts/check-analytics-copy.mjs --data` | No prohibited betting language in source or data | Yes |
| `node scripts/verify-analytics-export.mjs` | Required routes exist in `webapp/out/` after build | Yes |
| `npm run test` | Vitest unit suite (report-only in `webapp-qa.yml`; a named subset is a hard step in `deploy-demo.yml`) | Yes |

The honesty-gate grep and page-count tripwire in
[`webapp-qa.yml`](../.github/workflows/webapp-qa.yml) are shell one-liners,
reproducible directly against `webapp/out/**/*.html` after `npm run build`
without any additional tooling.

---

## 7. Evidence kit (both halves render a number the same way)

Every page of the site -- the terminal half (home scoreboard, paper desk, paper
trading, games, records, labs) and the analytics half (calibration, findings,
papers, inspectors) -- renders a number, its as-of date, its source path and its
verdict label through one set of components in
[`webapp/components/evidence/`](../webapp/components/evidence). They own their
colours (every ink/surface pair is at least 6:1 in both themes), read the font
tokens of whichever half mounts them, and switch to dark on the terminal's
`html.dark` or the analytics site's `html[data-theme="dark"]`.

**The rule: a canonical figure comes only from `webapp/lib/figures.ts`.** That
module is GENERATED from [`docs/evidence/CANONICAL_FIGURES.json`](evidence/CANONICAL_FIGURES.json)
(the set `scripts/platformkit/eval_gate/claim_consistency.py` checks the public
pages against) by [`webapp/scripts/gen-figures.mjs`](../webapp/scripts/gen-figures.mjs).
`npm run build` regenerates it (`prebuild`), `npm run check:figures` reports a
stale copy, and the build fails loudly when the JSON is missing or malformed. A
page never retypes a commit count, module count, findings count, forward-window
date, G6 status or pregame-vs-close number: it renders `<FigureValue k="..."/>`
by key, and TypeScript refuses an unknown key. Change the number in the JSON,
regenerate, and every page follows.

| Component | Renders | Notes |
|---|---|---|
| `ReceiptChip` | `R` glyph + source basename + `as of YYYY-MM-DD` + verification status | A link to the artifact's GitHub blob under `master` (keyboard focusable; the full path, date and status are its title and accessible name). A bare published artifact name links to the exported JSON; a non-path source (a command) is shown in full as not published, with no dead link. No date renders `validation_pending`, never a default green. `compact` = glyph only. |
| `AsOfBadge` | `as of YYYY-MM-DD` as a `<time>`; `generated` for an artifact stamp; `window A to B`; `date not published` (caution) for a placeholder; visible `STALE` suffix | The one way an as-of is written. |
| `VerdictLabel` | One of the packet's 17 labels in `webapp/lib/packetVerdicts.ts` (TRAILS_CLOSE, MATCHES_CLOSE, UNDERPOWERED, INSUFFICIENT, PROVISIONAL, MODEL_SHARPER_PROVISIONAL, MARKET_SHARPER_PROVISIONAL, BEHIND, CONFIRMED_LOCAL, NULL, NOT_TESTABLE, REJECT, FAILED_REPLICATION, REPLICATED, RETRACTED, SUPERSEDED, CORRECTED), each with a meaning (title) and, where the packet attaches one, a qualifier (`MATCHES_CLOSE` is always `underpowered`, with the MDE when known). Neutral styling: no win/loss colour; the provisional family has a dashed border. | Any other string is refused at the type level and throws at render; `toPacketVerdict()` narrows a runtime string or returns null. TRAILS_CLOSE is pregame (vs the devigged close); BEHIND is in-game (vs the Kalshi in-play mid). |
| `FigureValue` | A canonical figure by key: a count's value, or one field of a comparison row (`model`, `close`, `gap`, `ci95`, `n`, `dm_p`, `mde`), with its `AsOfBadge` and a compact `ReceiptChip` to the source memo (or to the JSON with the derivation in the title); `verdict` adds the `VerdictLabel` | One format per field: gaps signed to 4 places, scores to 4 places, counts with separators, intervals `[-0.0038, +0.0175]`. `FigureVerdict` renders a row's label alone. |
| `NotClaimed` | The standard "what this is not" block: paper only / no real-money order / no edge, profit or return-on-investment claim / retractions never quoted as current, plus the receipt to `docs/JOB_EVIDENCE_PACKET.md` | Terminal pages only; the analytics half's copy rule bans those words even negated. One page-specific sentence may follow the standard lines. |
| `Term` | A glossary tooltip (hover or focus) for Brier, devigged close, CRPS, Diebold-Mariano, MDE, calibration vs resolution | Text copied verbatim from [`GLOSSARY.md`](GLOSSARY.md); `glossary.test.ts` reads that file and fails when an entry drifts. |

Wired so far: the home scoreboard tiles and their as-of lines
(`app/(terminal)/page.tsx`), every desk `Section` head
(`components/desk/DeskShell.tsx`) and the desk model cards' canonical figure
rows (`app/(terminal)/desk/model-cards/page.tsx`, which now render from
`figures.ts` rather than the desk export's copy), the paper-trading note (the G6
status is `<FigureValue k="g6_status"/>`) and its closing block (`NotClaimed`),
the calibration page's receipt and definitions (`Term`), the findings index
as-of lines and thirteen findings pages' receipt stamps. The home scoreboard
TABLE rows and two findings pages (favorite-longshot, effective-sample-size)
still mount the older half-specific receipt components because existing tests
pin their popovers; they are the next substitution.

Verify locally (from `webapp/`): `npm run check:figures`, then
`npx vitest run components/evidence lib/figures.test.ts lib/figures.gen.test.ts`.
The deploy workflow runs the same files one per process.

---

## 8. Known limits (honest)

- **Static snapshot, not live.** The site has no backend and no runtime
  fetch outside its own committed JSON. Pages with measurements carry a date;
  nothing updates until the next deploy.
- **The tracking pages cannot be rebuilt from this repository.** They are
  finished HTML files. Their inputs, readings and build code are private, and
  the checks in section 4 were written for the Next.js pages.
- **Private corpora are not in the clone.** Generator modules read from
  `data/cache/ingame_grade_joined/` and similar paths under `data/`, which
  is local-only and gitignored -- a fresh clone has the committed JSON
  outputs but not the raw corpora that produced them.
- **One retracted figure is not grepped by the honesty gate.** One of the six
  do-not-claim values (see `docs/JOB_EVIDENCE_PACKET.md`) collides with
  legitimate descriptive tennis rate statistics, so the CI honesty check
  deliberately excludes it from its numeric grep; a human reviewer, not a
  regex, is the control for that one retracted value.
- **Lint and unit-test steps in `webapp-qa.yml` are report-only,** not hard
  gates -- a lint warning or a failing unit test there is reported but does
  not fail that run.
- **The in-game timing artifacts** listed under `timing_artifacts_regenerated`
  in the audit receipts were rebuilt in revision 2; any artifact still
  flagged `derived_artifacts_under_review` in
  [`mlb-ingame-integrity.json`](../webapp/public/data/audits/mlb-ingame-integrity.json)
  has stale inputs and is marked as such on the Data integrity finding page,
  not silently trusted.

---

**Navigate:** [README](../README.md) - [Evidence index](../EVIDENCE.md) - [Doc map](INDEX.md)
