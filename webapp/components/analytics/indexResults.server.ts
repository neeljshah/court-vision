// indexResults.server.ts -- the figures in the results band of /analytics/, read from published files.
// Nothing is typed here: a missing file gives null and the card is left out.
import { headlineFigures } from "@/lib/canonicalFigures.server";
import { loadClaimHistory } from "@/lib/analytics/claimHistory.server";
import { loadArtifact } from "@/lib/showcase.server";

type Checkpoint = { n: number; model_brier: number; market_brier: number; naive_brier: number };
type Tally = { n_testable: number; n_confirmed: number };

const SPORT: Record<string, string> = { mlb: "MLB", nba: "NBA", basketball_nba: "NBA", soccer: "Soccer", tennis: "Tennis" };
const STEP = 0.005;

/** The three pregame gaps to the closing price, on one axis that covers every interval and zero. */
export function gapResult() {
  const rows = headlineFigures().flatMap((f) => (f.gap != null && f.ci95
    ? [{ key: f.key, label: `${SPORT[f.sport] ?? f.sport} ${f.market.replace("O/U", "over/under")}`, n: f.n ?? 0, gap: f.gap, lo: f.ci95[0], hi: f.ci95[1], asOf: f.as_of }]
    : []));
  const min = Math.floor(Math.min(0, ...rows.map((r) => r.lo)) / STEP) * STEP;
  const max = Math.ceil(Math.max(0, ...rows.map((r) => r.hi)) / STEP) * STEP;
  return {
    rows,
    at: (v: number) => ((v - min) / (max - min)) * 100,
    ticks: Array.from({ length: Math.floor(max / 0.01 + 1e-9) + 1 }, (_, i) => i * 0.01),
    /** Rows whose whole interval is above zero: the closing price scored better. */
    behind: rows.filter((r) => r.lo > 0).length,
    /** Rows whose whole interval is below zero: the model scored better. */
    ahead: rows.filter((r) => r.hi < 0).length,
    /** True when even the point estimate favours the closing price in every row. */
    allWorse: rows.length > 0 && rows.every((r) => r.gap > 0),
    asOf: rows.map((r) => r.asOf).sort().pop() ?? null,
  };
}

/** MLB in-play scores by inning. Extra innings hold too few prices to draw. */
export function inplayResult() {
  const curve = loadArtifact("info_arrival_curve") as unknown as { checkpoints: Record<string, Record<string, Checkpoint>>; as_of: string } | null;
  const markets = loadArtifact("calibration_by_market_type") as unknown as { market_types: Record<string, { n_files?: number; n_rows?: number }> } | null;
  if (!curve?.checkpoints?.mlb || !curve.checkpoints.soccer_intl) return null;
  const innings = Object.entries(curve.checkpoints.mlb).map(([k, c]) => ({ inning: Number(k), n: c.n, model: c.model_brier, market: c.market_brier }))
    .filter((r) => r.inning <= 9).sort((a, b) => a.inning - b.inning);
  const soccerGames = markets?.market_types.soccer_match?.n_files ?? null;
  const soccer = Object.values(curve.checkpoints.soccer_intl);
  const minutes = Object.entries(curve.checkpoints.soccer_intl).map(([k, c]) => ({ label: k, n: c.n, market: c.market_brier, model: c.model_brier, naive: c.naive_brier }))
    .sort((a, b) => Number(a.label) - Number(b.label));
  return {
    innings,
    behind: innings.filter((r) => r.model > r.market).length,
    prices: innings.reduce((sum, r) => sum + r.n, 0),
    /** Prices in extra innings, and every price that the calibration page counts for the same games. */
    extra: Object.entries(curve.checkpoints.mlb).reduce((sum, [k, c]) => sum + (Number(k) > 9 ? c.n : 0), 0),
    allPrices: markets?.market_types.mlb_moneyline?.n_rows ?? null,
    games: markets?.market_types.mlb_moneyline?.n_files ?? null,
    soccerBehind: soccer.filter((c) => c.model_brier > c.market_brier).length,
    soccerAll: soccer.length,
    soccerGames,
    minutes,
    /** Checkpoints where the forecast that knows only the score did better than the model, and than the market. */
    scoreOnlyAheadOfModel: minutes.filter((r) => r.naive < r.model).length,
    scoreOnlyAheadOfMarket: minutes.filter((r) => r.naive < r.market).length,
    asOf: curve.as_of,
  };
}

/** The other counts of tested ideas on this site. Each has its own unit, so none of them should match. */
export function otherCounts() {
  const runs = loadArtifact("mechanism_ledger_export") as unknown as { overall_counts: { confirmed: number; total: number } } | null;
  const ledgers = loadArtifact("honesty_exhibit") as unknown as { sports: { confirmed: number; null: number }[] } | null;
  const families = loadClaimHistory();
  if (!runs || !ledgers || !families.families.length) return null;
  return {
    familiesHeld: families.byStatus.verified ?? 0,
    families: families.families.length,
    runsHeld: runs.overall_counts.confirmed,
    runs: runs.overall_counts.total,
    ledgerHeld: ledgers.sports.reduce((sum, s) => sum + s.confirmed, 0),
    ledgerNull: ledgers.sports.reduce((sum, s) => sum + s.null, 0),
  };
}

/** Recorded checks of known patterns, by sport. The ledger files NBA rows under two names; they are added up. */
export function patternResult() {
  const a = loadArtifact("mechanism_survival") as unknown as { overall: Tally; by_sport: Record<string, Tally>; as_of?: string | null } | null;
  if (!a) return null;
  const sports = new Map<string, { tested: number; confirmed: number }>();
  for (const [id, t] of Object.entries(a.by_sport)) {
    const name = SPORT[id] ?? id;
    const sum = sports.get(name) ?? { tested: 0, confirmed: 0 };
    sports.set(name, { tested: sum.tested + t.n_testable, confirmed: sum.confirmed + t.n_confirmed });
  }
  return {
    tested: a.overall.n_testable,
    confirmed: a.overall.n_confirmed,
    sports: [...sports].map(([sport, t]) => ({ sport, ...t })).sort((x, y) => y.tested - x.tested),
    asOf: a.as_of ?? null,
  };
}
