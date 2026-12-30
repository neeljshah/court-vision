"use client";

// PaperTrailSettled -- renders the REAL settled book from /api/paper/trail.
//
// PRIMARY paper record display: settled (win/loss/push) rows first,
// then open rows. Shows a counts-only tally strip at the top (no win/loss tiles).
//
// HONESTY RAILS:
//   - UNITS only, NO $ or dollar-amount field anywhere.
//   - CLV shown when settled with a real/proxy close; "no-close" when absent.
//   - executed is ALWAYS false (paper-only).
//   - outcome = "win" | "loss" | "push" | "void" | null (pending).
//
// LOC note: TallyTile + deriveSettledTally + SettledTally live in
// settledTallyHelpers.tsx (split to keep each file under the 300-LOC rail).
// Open positions in non-settledOnly mode delegate to <OpenPositions> from
// OpenPositions.tsx to avoid duplicating that render logic.

import { useMemo } from "react";
import "@/components/depth/rows.css";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EMPTY_CELL, tierBadgeClass } from "@/lib/tokens";
import { Badge, Unavailable } from "@/components/p6/Primitives";
import { ClvInline } from "./ClvInline";
import { describeBetShort } from "@/lib/betdesc"; import { FillLink } from "./FillLink"; import { paperWords } from "./paperWords";
import { TallyTile, deriveSettledTally } from "./settledTallyHelpers";
import { OpenPositions } from "./OpenPositions";
import type { PaperTrailRow } from "@/lib/p5api";

export { deriveSettledTally } from "./settledTallyHelpers";
export type { SettledTally } from "./settledTallyHelpers";

// ---------------------------------------------------------------------------
// Format helpers (no $ anywhere)
// ---------------------------------------------------------------------------

function fmtProb(p: number | null): string {
  return p != null ? `${(p * 100).toFixed(1)}%` : EMPTY_CELL;
}

function fmtDec(d: number | null): string {
  return d != null ? d.toFixed(2) : EMPTY_CELL;
}

function fmtUnits(u: number | null): string {
  return u != null ? `${u.toFixed(2)}u` : EMPTY_CELL;
}

type ResultLabel = "win" | "loss" | "push" | "void" | "pending";
type ResultTone = "green" | "red" | "slate" | "amber";

function deriveResultLabel(r: PaperTrailRow): ResultLabel {
  if (r.status === "open" || !r.graded) return "pending";
  const o = (r.outcome || "").toLowerCase();
  if (o === "win") return "win";
  if (o === "loss") return "loss";
  if (o === "push") return "push";
  return "void";
}

const RESULT_TONE: Record<ResultLabel, ResultTone> = {
  win: "green",
  loss: "red",
  push: "slate",
  void: "slate",
  pending: "amber",
};

// ---------------------------------------------------------------------------
// SettledTableRow
// ---------------------------------------------------------------------------

/** Columns the paper fills never publish are dropped, not printed as a column of dashes. */
export type SettledCols = { tier: boolean; prob: boolean; clv: boolean };
export function settledCols(rows: PaperTrailRow[]): SettledCols {
  return { tier: rows.some((r) => r.tier), prob: rows.some((r) => r.model_prob != null), clv: rows.some((r) => r.clv_pct != null) };
}

function SettledTableRow({ row, cols }: { row: PaperTrailRow; cols: SettledCols }) {
  const res = deriveResultLabel(row);
  const isSettled = row.graded && row.status !== "open";
  return (
    <tr
      className={cn(
        "border-b border-border text-[12px] text-foreground transition-colors hover:bg-surface-2",
        !isSettled && "opacity-60",
      )}
      data-result={res}
    >
      <td className="px-2 py-1.5">
        <FillLink row={row} />
        <span className="ml-1.5 font-mono text-[12px] text-muted-foreground">
          {row.sport?.toUpperCase()}
        </span>
        {row.prop_player ? (
          <span className="block font-mono text-[12px] text-info" data-testid="settled-prop-selection">
            {row.prop_player}
            {row.prop_stat ? ` · ${row.prop_stat}` : ""}
          </span>
        ) : null}
      </td>
      <td data-label="Market" className="px-2 py-1.5 font-mono text-[12px] text-muted-foreground">
        {row.market_type ? paperWords(row.market_type) : EMPTY_CELL}
      </td>
      <td data-label="Side" className="px-2 py-1.5 font-mono text-[12px] text-muted-foreground">
        {row.prop_side
          ? `${row.prop_side}${row.line != null ? ` ${row.line}` : ""}`
          : describeBetShort(row)}
      </td>
      {cols.tier && <td data-label="Tier" className="px-2 py-1.5">
        {row.tier ? (
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-[12px] font-mono uppercase",
              tierBadgeClass(row.tier),
            )}
          >
            {row.tier}
          </span>
        ) : (
          <span className="text-faint">{EMPTY_CELL}</span>
        )}
      </td>}
      {cols.prob && <td data-label="Model P" className="px-2 py-1.5 text-right font-mono tabular-nums text-foreground">
        {fmtProb(row.model_prob)}
      </td>}
      <td data-label="Entry (decimal odds)" className="px-2 py-1.5 text-right font-mono tabular-nums text-foreground">
        {fmtDec(row.taken_decimal)}
      </td>
      <td data-label="Book" className="px-2 py-1.5 font-mono text-[12px] text-muted-foreground" data-testid="taken-book-cell">
        {row.taken_book || EMPTY_CELL}
      </td>
      {cols.clv && <td data-label="CLV" className="px-2 py-1.5 text-right">
        <ClvInline row={row} />
      </td>}
      <td data-label="CLV status" className="px-2 py-1.5 font-mono text-[12px] text-muted-foreground"
        data-testid="clv-status-cell" title={row.clv_status ?? undefined}>
        {row.clv_status ? paperWords(row.clv_status) : EMPTY_CELL}
      </td>
      <td data-label="Result" className="px-2 py-1.5">
        <Badge tone={RESULT_TONE[res]}>
          <span data-testid="result-label">{res}</span>
        </Badge>
      </td>
      <td data-label="Units" className="px-2 py-1.5 text-right font-mono tabular-nums text-foreground">
        {fmtUnits(row.stake_units)}
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------------------
// PaperTrailSettled -- main export
// ---------------------------------------------------------------------------

type Props = {
  rows: PaperTrailRow[];
  loading?: boolean;
  error?: string | null;
  /** If true, only show settled (graded) rows; open rows go to a secondary section. */
  settledOnly?: boolean;
  /** Uncapped open rows (from /api/paper/open) -- overrides the open-position
   * source so open bets aren't silently dropped when `rows` is server-capped. */
  openRows?: PaperTrailRow[];
  /** True (uncapped) settled/open counts -- overrides the derived-from-`rows`
   * tally when `rows` is a capped/truncated page (e.g. /api/paper/trail limit). */
  tallyOverride?: Partial<import("./settledTallyHelpers").SettledTally>;
};

export function PaperTrailSettled({
  rows,
  loading,
  error,
  settledOnly,
  openRows,
  tallyOverride,
}: Props) {
  const tally = useMemo(
    () => ({ ...deriveSettledTally(rows), ...tallyOverride }),
    [rows, tallyOverride],
  );

  const settledRows = useMemo(
    () => rows.filter((r) => r.graded && r.status !== "open"),
    [rows],
  );
  const displayRows = settledOnly ? settledRows : rows;
  const cols = settledCols(settledOnly ? displayRows : settledRows);
  // Honest cap note: the true settled total (tallyOverride) can exceed the
  // settled rows actually shipped in this capped page.
  const trueSettledTotal = tallyOverride?.nSettled;
  const isTruncated =
    trueSettledTotal != null && trueSettledTotal > settledRows.length;

  if (loading && rows.length === 0) {
    return (
      <div aria-busy="true" aria-label="Loading settled paper trades" className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }

  if (error && rows.length === 0) return <Unavailable reason={error} />;

  return (
    <div className="flex flex-col gap-4">
      {/* Tally strip */}
      <div
        role="group"
        aria-label="Settled book tally"
        data-testid="settled-book-tally"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        <TallyTile label="Settled" value={loading ? EMPTY_CELL : String(tally.nSettled)}
          testId="settled-tally-settled" loading={loading && rows.length === 0} />
        <TallyTile label="Push" value={loading ? EMPTY_CELL : String(tally.nPush)}
          testId="settled-tally-push" loading={loading && rows.length === 0} />
        <TallyTile label="Open" value={loading ? EMPTY_CELL : String(tally.nOpen)}
          testId="settled-tally-open" loading={loading && rows.length === 0} />
        <TallyTile label="Void" value={loading ? EMPTY_CELL : String(tally.nVoid)}
          testId="settled-tally-void" loading={loading && rows.length === 0} />
      </div>

      {/* Settled records table -- primary section */}
      {settledRows.length === 0 && !loading ? (
        <div
          data-testid="no-settled-records"
          className="rounded-lg border border-border bg-bg-subtle/40 px-4 py-8 text-center text-sm text-muted-foreground"
        >
          No settled records yet. CLV populates as paper bets grade against the
          close. No edge is claimed.
        </div>
      ) : (
        <>
        {isTruncated && (
          <p
            data-testid="settled-cap-note"
            className="text-[12px] text-warning"
          >
            Showing {settledRows.length} most recent of {trueSettledTotal} settled
            records (server page cap). Full record: {trueSettledTotal} settled,{" "}
            {tallyOverride?.nOpen ?? tally.nOpen} open.
          </p>
        )}
        <div role="region" aria-label="Settled paper book, scrollable" tabIndex={0} className="relative w-full overflow-x-auto rounded-lg border border-border">
          <table
            className="rows-stack min-w-full text-left"
            aria-label="Settled paper book"
            data-testid="settled-records-table"
          >
            <caption className="sr-only">
              Settled paper book -- units and probability only, no dollar amounts.
              All trades are paper-only (executed=false).
            </caption>
            <thead className="bg-bg-panel text-[12px] uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-2 py-2">Matchup</th>
                <th scope="col" className="px-2 py-2">Market</th>
                <th scope="col" className="px-2 py-2">Side</th>
                {cols.tier && <th scope="col" className="px-2 py-2">Tier</th>}
                {cols.prob && <th scope="col" className="px-2 py-2 text-right">Model P</th>}
                <th scope="col" className="px-2 py-2 text-right">Entry (decimal odds)</th>
                <th scope="col" className="px-2 py-2">Book</th>
                {cols.clv && <th scope="col" className="px-2 py-2 text-right">CLV</th>}
                <th scope="col" className="px-2 py-2">CLV status</th>
                <th scope="col" className="px-2 py-2">Result</th>
                <th scope="col" className="px-2 py-2 text-right">Units</th>
              </tr>
            </thead>
            <tbody>
              {(settledOnly ? displayRows : settledRows).map((r, i) => (
                <SettledTableRow key={`${r.game_id}-${r.market_type}-${r.side}-${i}`} row={r} cols={cols} />
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      {/* Open positions -- only shown when not settledOnly mode.
          Delegates to <OpenPositions> to avoid duplicating its render logic.
          openRows (uncapped, from /api/paper/open) takes priority over the
          possibly server-capped `rows` so placed-but-unsettled bets always show. */}
      {!settledOnly && <OpenPositions rows={openRows ?? rows} loading={loading} />}

      <p className="text-[12px] text-faint">
        Paper mode -- stakes are units (no $). Tier, model probability and CLV value are
        shown only when the fills publish them; no model EV is shown. No edge is claimed.
      </p>
    </div>
  );
}
