// Counts of ideas tested, rejected and shipped, read from the public ledger files at build time.
// Three counts with three different units; a missing file or field gives null, never a zero.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ClaimHistoryLedger } from "./claimHistory";

export type Part = { key: "shipped" | "held" | "failed" | "untestable" | "withdrawn" | "undecided"; label: string; count: number };
export type CountRow = { id: string; label: string; unit: string; source: string; total: number; parts: Part[] };
export type Labelled = { label: string; count: number };
export type LoopCounts = {
  catalog: { tested: number; shipped: number } | null;
  rows: CountRow[];
  bySport: CountRow[];
  stages: Labelled[];
  cumulative: { date: string; count: number }[];
  gateRows: number | null;
  rejectRows: number | null;
};
export const CATALOG_FILE = "scripts/platformkit/eval_gate/spa_catalog_report.txt";
export const FAMILY_FILE = "webapp/public/data/showcase/fwd_claim_scoreboard.json";
export const KIND_FILE = "webapp/public/data/showcase/mechanism_survival.json";
export const RUN_FILE = "webapp/public/data/showcase/mechanism_ledger_export.json";
export const ALL_LEDGERS_FILE = "webapp/public/data/showcase/honesty_exhibit.json";
export const GATE_FILE = "webapp/public/data/showcase/reject_graveyard.json";
const SPORT: Record<string, string> = { basketball_nba: "NBA", mlb: "MLB", soccer: "Soccer", tennis: "Tennis" };
// Plain names for the test-stage keys of reject_graveyard.py; an unlisted key prints as is.
const STAGE: Record<string, string> = {
  asof_reclaim_sweep: "Repeated re-tests on data available at the time",
  prescreen_delta: "Held-out pre-screen",
  wf_ablation: "Walk-forward folds or ablation",
  seed_stability: "Seed-stability test",
  calibration_only_unproven: "Marked as an unproven calibration change",
  discovered_transform: "Discovered transform",
  sealed_holdout: "Sealed holdout test",
  conformal_width: "Interval-width test",
  cross_corpus_adjudication: "Comparison across data sets",
  planted_null: "Planted null (a check of the test itself)",
  other: "Other",
};

const read = (path: string): string | null => { try { return readFileSync(join(process.cwd(), "..", path), "utf8"); } catch { return null; } };
const field = (text: string, key: string) => { const match = new RegExp(`^${key}=(\\d+)\\s*$`, "m").exec(text); return match ? Number(match[1]) : null; };

export function parseCatalog(text: string | null): LoopCounts["catalog"] {
  const tested = text && field(text, "catalog_signals_on_disk"), shipped = text && field(text, "documented_retro_survivors");
  return typeof tested === "number" && typeof shipped === "number" ? { tested, shipped } : null;
}

/** Recorded, testable and held runs of one kind of idea (or of all of them). */
export type KindTally = { id: string; recorded: number; tested: number; held: number };
type Survival = Record<"n" | "n_testable" | "n_confirmed", number>;
// Some ledgers carry a bare NaN, which JSON.parse rejects.
const json = <T,>(path: string): T | null => { try { return JSON.parse((read(path) || "").replace(/\bNaN\b/g, "null")) as T; } catch { return null; } };

export function loadKinds(): { kinds: KindTally[]; overall: KindTally | null } {
  const file = json<{ overall?: Survival; by_category?: Record<string, Survival> }>(KIND_FILE);
  const tally = (id: string, row: Survival): KindTally => ({ id, recorded: row.n, tested: row.n_testable, held: row.n_confirmed });
  return { kinds: Object.entries(file?.by_category || {}).map(([id, row]) => tally(id, row)), overall: file?.overall ? tally("all", file.overall) : null };
}

/** The four published counts of ideas that held, each with its own unit. */
export type HeldCounts = Record<"tested" | "families" | "runs" | "ledgers", { held: number; total: number }> & { artifacts: number };
export function loadHeldCounts(ledger: ClaimHistoryLedger): HeldCounts | null {
  const { overall } = loadKinds();
  const runs = json<{ overall_counts?: { confirmed: number; total: number } }>(RUN_FILE)?.overall_counts;
  const ledgers = json<{ sports?: { confirmed: number; total: number }[] }>(ALL_LEDGERS_FILE)?.sports;
  if (!overall || !runs || !ledgers?.length || !ledger.families.length) return null;
  const sum = (key: "confirmed" | "total") => ledgers.reduce((total, row) => total + row[key], 0);
  return {
    tested: { held: overall.held, total: overall.tested },
    families: { held: ledger.byStatus.verified ?? 0, total: ledger.families.length },
    runs: { held: runs.confirmed, total: runs.total },
    ledgers: { held: sum("confirmed"), total: sum("total") },
    artifacts: ledger.families.flatMap(family => family.history).filter(run => run.status === "verified" && run.verdict === "ARTIFACT_CONFIRMED").length,
  };
}

/** One sentence for every page that prints one of the four counts. */
export function heldCountsSentence({ tested, families, runs, ledgers, artifacts }: HeldCounts): string {
  const of = ({ held, total }: { held: number; total: number }) => `${held.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`;
  const extra = artifacts && runs.held - tested.held === artifacts ? `, with ${artifacts} counted as held although its verdict says that the pattern was an artifact` : "";
  return `This site prints four counts of ideas that held, because each counts something else: ${of(tested)} tests that could be carried out; ${of(families)} claim families, each by its latest result; ${of(runs)} recorded runs, the untestable ones included${extra}; and ${of(ledgers)} rows when a fifth ledger of paired signals is added.`;
}

function familyRow(id: string, label: string, families: ClaimHistoryLedger["families"]): CountRow {
  const count = (status: string) => families.filter(family => family.currentStatus === status).length;
  return { id, label, unit: "claim families", source: FAMILY_FILE, total: families.length, parts: [
    { key: "held", label: "held in our own latest test", count: count("verified") },
    { key: "failed", label: "no effect found", count: count("null") },
    { key: "untestable", label: "could not be tested", count: count("not_testable") },
    { key: "withdrawn", label: "withdrawn", count: count("retracted") },
    { key: "undecided", label: "undecided", count: count("provisional") },
  ] };
}

export function loadLoopCounts(ledger: ClaimHistoryLedger): LoopCounts {
  const catalog = parseCatalog(read(CATALOG_FILE));
  let gate: { full_history_row_count?: number; reject_row_count?: number; verdicts_by_type?: Record<string, number>; rejects_by_reason_category?: Record<string, number>; cumulative_rejects_over_time?: { date: string; cumulative_rejects: number }[] } = {};
  try { gate = JSON.parse(read(GATE_FILE) || "{}"); } catch { /* stays empty: the page says not available */ }
  const rows: CountRow[] = [];
  if (catalog) rows.push({ id: "classes", label: "Candidate signal classes", unit: "classes", source: CATALOG_FILE, total: catalog.tested, parts: [
    { key: "failed", label: "not shipped", count: catalog.tested - catalog.shipped }, { key: "shipped", label: "shipped", count: catalog.shipped },
  ] });
  if (ledger.families.length) rows.push(familyRow("families", "Claims about how a sport works", ledger.families));
  const total = gate.full_history_row_count, rejected = gate.reject_row_count, verdicts = gate.verdicts_by_type;
  if (total !== undefined && rejected !== undefined && verdicts) {
    const passed = (verdicts.SHIP || 0) + (verdicts.SHIP_REVIEW || 0);
    rows.push({ id: "gate", label: "Runs of the signal gate", unit: "recorded runs", source: GATE_FILE, total, parts: [
      { key: "failed", label: "rejected or deferred", count: rejected },
      { key: "held", label: "passed that one run", count: passed },
      { key: "undecided", label: "any other verdict", count: total - rejected - passed },
    ] });
  }
  return {
    catalog, rows,
    bySport: Object.entries(SPORT).map(([key, label]) => familyRow(key, label, ledger.families.filter(family => family.sport === key))).filter(row => row.total),
    stages: Object.entries(gate.rejects_by_reason_category || {}).map(([key, count]) => ({ label: STAGE[key] || key.replace(/_/g, " "), count })).sort((a, b) => b.count - a.count),
    cumulative: (gate.cumulative_rejects_over_time || []).map(point => ({ date: point.date, count: point.cumulative_rejects })),
    gateRows: total ?? null, rejectRows: rejected ?? null,
  };
}
