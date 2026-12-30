// The first rows of a source file that has no chart: up to three tables, columns as published.
import { Fragment } from "react";
import { Receipt } from "@/components/analytics/Receipt";
import type { ProvenanceDate } from "@/lib/analytics/artifactProvenance";

type Row = Record<string, unknown>;
export type SourceTable = { title: string; columns: string[]; rows: Row[]; total: number };

const MAX_TABLES = 3, MAX_ROWS = 8, MAX_COLUMNS = 10, MAX_TEXT = 90;
// "reading" says what a claim row does and does not show, so it is printed in full under its row.
const SKIP = /^(receipt|observation_window|confounds|dating_coverage)$/;
const isRow = (value: unknown): value is Row => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const words = (key: string) => key.replaceAll("_", " ");
// Short column names in these files, written out.
const NAMES: Record<string, string> = {
  n: "sample (n)", lo: "from", hi: "to", impl: "chance in the price", real: "how often it happened", gap: "happened minus price",
  wilson_lo: "95% interval, low", wilson_hi: "95% interval, high", brier: "Brier score (lower is better)", min: "minutes",
  rho_model: "row-to-row correlation, model", rho_market: "row-to-row correlation, market", ess_ar1: "independent rows, estimate",
  ess_anchor: "independent rows, at most", infl_ar1: "interval widening, estimate", infl_anchor: "interval widening, at least",
};
const heading = (key: string) => NAMES[key] || words(key).replace(/\booz\b/, "out-of-zone").replace(/\bpa\b/, "plate appearances").replace(/\bq13\b/, "Q1 to Q3").replace(/\bq4\b/, "Q4").replace(/\bn\b/, "number of");
// Verdict codes keep their code beside a plain label.
const VERDICTS: Record<string, string> = {
  CONFIRMED_LOCAL: "held in my own test", NULL_LOCAL: "no effect found", REPLICATED: "held again on other data",
  FAILED_REPLICATION: "did not hold on other data", PROVISIONAL: "not settled",
};
const isNames = (value: unknown): value is string[] => Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string");
const isCell = (value: unknown) => value === null || typeof value === "number" || typeof value === "boolean" || typeof value === "string" || isNames(value);
const cell = (value: unknown): string => value == null ? "-" : typeof value === "number" ? value.toLocaleString("en-US", { maximumFractionDigits: 6 }) : isNames(value) ? value.join(", ") : typeof value === "boolean" ? (value ? "yes" : "no") : VERDICTS[String(value)] ? `${VERDICTS[String(value)]} (${value})` : /^[a-z0-9]+(_[a-z0-9]+)+$/i.test(String(value)) ? words(String(value)) : String(value);

function columnsOf(rows: Row[]): string[] {
  return Object.keys(rows[0]).filter((key) => !/(_id|_key|^key|^rank|^corpus|^run_ts|^status|^reading)$/.test(key)
    && rows.every((row) => row[key] === undefined || isCell(row[key]) && (isNames(row[key]) || cell(row[key]).length <= MAX_TEXT))).slice(0, MAX_COLUMNS);
}
/** Worth a table: at least three columns, one of them a number. */
function asTable(title: string, rows: Row[]): SourceTable | null {
  const columns = columnsOf(rows);
  return columns.length >= 3 && columns.some((key) => typeof rows[0][key] === "number") ? { title, columns, rows: rows.slice(0, MAX_ROWS), total: rows.length } : null;
}

export function sourceTables(value: unknown, title = ""): SourceTable[] {
  const under = (part: string) => [title, words(part)].filter(Boolean).join(", ");
  if (Array.isArray(value)) {
    if (!value.length || !value.every(isRow)) return [];
    const table = asTable(title, value);
    const nested = value.flatMap((row) => sourceTables(row, under(String(row.label || row.title || row.season || row.name || row.hypothesis || ""))));
    return table ? [table, ...nested] : nested;
  }
  if (!isRow(value)) return [];
  const parts = Object.entries(value).filter(([key]) => !SKIP.test(key));
  // Two or more records side by side under names ("true home", "neutral") read as one table.
  if (parts.length > 1 && parts.every(([, part]) => isRow(part))) {
    const table = asTable(title, parts.map(([key, part]) => ({ group: words(key), ...(part as Row) })));
    if (table && !parts.some(([, part]) => Object.values(part as Row).some((item) => Array.isArray(item) && item.some(isRow)))) return [table];
  }
  return parts.flatMap(([key, part]) => sourceTables(part, under(key)));
}

/** Drops the file's wrapper keys ("sports, tennis, books" reads "tennis, books"). */
function plainTitle(title: string): string {
  const parts = title.split(", ").filter((part) => !/^(sports|groups|stories|claims|steps|flips|corpora)$/.test(part));
  return parts.join(", ").replace(/\booz\b/, "out-of-zone") || title;
}

/** The limits the file states about itself (`confounds` or `confound`). */
export function sourceLimits(out: Row): string[] {
  return [out.confounds, out.confound].flat().filter((item): item is string => typeof item === "string" && !!item.trim())
    .map((item) => item.trim().replace(/;$/, "").replace(/ -- /g, ", ").replace(/ \(NOT_TESTABLE\)/g, ", so it cannot be tested here"));
}

export function SourceRows({ tables, limits, source, asOf }: { tables: SourceTable[]; limits: string[]; source: string; asOf: ProvenanceDate }) {
  const shown = tables.slice(0, MAX_TABLES);
  return <section className="mv-rows" aria-labelledby="source-rows-title">
    <h2 id="source-rows-title" className="serif">First rows of the source file</h2>
    <p>This source has no chart, so here are its own rows, in file order with short column names written out. Names and text too long for a column stay in the file.
      {tables.length > MAX_TABLES ? ` The first ${MAX_TABLES} of its ${tables.length} tables are shown.` : ""} <Receipt sourceArtifact={source} asOf={asOf} verdict="descriptive_only" label="descriptive_only" /></p>
    {shown.map((table, index) => <div key={index} className="mv-data-figure" role="region" tabIndex={0} aria-label={`${plainTitle(table.title)} (scrollable table)`} data-scroll-region>
      <table><caption>{plainTitle(table.title)}: {table.total > table.rows.length ? `first ${table.rows.length} of ${table.total} rows` : `all ${table.total} rows`}</caption>
        <thead><tr>{table.columns.map((key) => <th key={key} scope="col">{heading(key)}</th>)}</tr></thead>
        <tbody>{table.rows.map((row, r) => <Fragment key={r}><tr className={row.reading ? "mv-read" : undefined}>{table.columns.map((key) => <td key={key}>{cell(row[key])}</td>)}</tr>
          {row.reading ? <tr><td colSpan={table.columns.length}><p className="mv-reading-row">{String(row.reading)}</p></td></tr> : null}</Fragment>)}</tbody></table>
    </div>)}
    {limits.length > 0 && <><h3>Limits of these rows, as the source file states them</h3><ul>{limits.map((limit) => <li key={limit}>{limit}</li>)}</ul></>}
    <style>{`.mv-rows{margin:28px 0}.mv-rows h2{font-size:24px;font-weight:500;margin-bottom:6px}.mv-rows>p{font-size:14px;line-height:1.55;color:var(--ink-2);max-width:68ch}.mv-rows caption{text-align:left;font-size:14px;font-weight:600;padding-bottom:8px}.mv-rows caption::first-letter{text-transform:uppercase}.mv-rows .mv-data-figure th,.mv-rows .mv-data-figure td{padding-right:16px;vertical-align:top}.mv-rows .mv-read td{border-bottom:0;padding-bottom:2px}.mv-reading-row{position:sticky;left:0;max-width:min(62ch,calc(100vw - 100px));line-height:1.5;color:var(--ink-2)}.mv-rows h3{font-size:16px;font-weight:600}.mv-rows ul{margin:8px 0 0;padding-left:20px;font-size:14px;line-height:1.55;color:var(--ink-2);max-width:68ch}.mv-rows li::first-letter{text-transform:uppercase}`}</style>
  </section>;
}
