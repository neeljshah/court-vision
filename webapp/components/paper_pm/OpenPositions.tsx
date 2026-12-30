"use client";

// OpenPositions -- dedicated panel for open (ungraded) paper positions.
//
// Reads open rows from a PaperTrailRow[] slice (status="open" || !graded).
// HONESTY RAILS:
//   - UNITS only, NO $ anywhere.
//   - Large stake_units (>1.0) show a quarter-Kelly clarifier note.
//   - Paper mode -- executed is always false.
//   - Honest empty state when no open rows exist.
//   - Auto-refresh is handled at the page level via useLiveData; this component
//     is purely presentational (receives rows as a prop).

import { useMemo } from "react";
import "@/components/depth/rows.css";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EMPTY_CELL, tierBadgeClass } from "@/lib/tokens";
import { describeBetShort } from "@/lib/betdesc"; import { FillLink } from "./FillLink"; import { paperWords } from "./paperWords";
import type { PaperTrailRow } from "@/lib/p5api";

// ---------------------------------------------------------------------------
// Format helpers (no $ anywhere)
// ---------------------------------------------------------------------------

function fmtProb(p: number | null): string {
  return p != null ? `${(p * 100).toFixed(1)}%` : EMPTY_CELL;
}

function fmtDec(d: number | null): string {
  return d != null ? d.toFixed(2) : EMPTY_CELL;
}

/** Format stake_units as "X.XXu". Also flags if >1.0 (quarter-Kelly note). */
function fmtUnits(u: number | null): string {
  return u != null ? `${u.toFixed(2)}u` : EMPTY_CELL;
}

const LARGE_UNITS_THRESHOLD = 1.0;

// ---------------------------------------------------------------------------
// OpenPositionRow -- one row in the open positions table
// ---------------------------------------------------------------------------

function OpenPositionRow({ row }: { row: PaperTrailRow }) {
  const isLargeStake =
    row.stake_units != null && row.stake_units > LARGE_UNITS_THRESHOLD;

  return (
    <tr
      className="border-b border-border text-[12px] text-foreground transition-colors hover:bg-surface-2"
      data-testid="open-position-row"
    >
      <td className="px-2 py-1.5">
        <FillLink row={row} />
        <span className="ml-1.5 font-mono text-[12px] text-muted-foreground">
          {row.sport?.toUpperCase()}
        </span>
        {row.prop_player ? (
          <span className="block font-mono text-[12px] text-info" data-testid="open-prop-selection">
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
      <td data-label="Tier" className="px-2 py-1.5">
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
      </td>
      <td data-label="Model P" className="px-2 py-1.5 text-right font-mono tabular-nums text-foreground">
        {fmtProb(row.model_prob)}
      </td>
      <td data-label="Entry (decimal odds)" className="px-2 py-1.5 text-right font-mono tabular-nums text-foreground">
        {fmtDec(row.taken_decimal)}
      </td>
      <td data-label="Book" className="px-2 py-1.5 font-mono text-[12px] text-muted-foreground" data-testid="open-taken-book">
        {row.taken_book || EMPTY_CELL}
      </td>
      <td data-label="Status" className="px-2 py-1.5 font-mono text-[12px] text-warning">
        pending
      </td>
      <td data-label="Units" className="px-2 py-1.5 text-right font-mono tabular-nums">
        <span
          className={cn(
            "tabular-nums",
            isLargeStake ? "text-warning" : "text-foreground",
          )}
          data-testid="open-stake-units"
        >
          {fmtUnits(row.stake_units)}
        </span>
        {isLargeStake && (
          <span
            className="ml-1.5 font-mono text-[12px] text-warning"
            data-testid="quarter-kelly-clarifier"
            title="This stake is above 1.0 unit. One unit is one contract, not a dollar amount."
          >
            qK
          </span>
        )}
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------------------
// OpenPositions -- main export
// ---------------------------------------------------------------------------

export interface OpenPositionsProps {
  /** Full trail rows -- the component filters to open (status=open || !graded). */
  rows: PaperTrailRow[];
  loading?: boolean;
  error?: string | null;
}

export function OpenPositions({ rows, loading, error }: OpenPositionsProps) {
  const openRows = useMemo(
    () => rows.filter((r) => r.status === "open" || !r.graded),
    [rows],
  );

  const hasLargeStake = useMemo(
    () => openRows.some((r) => r.stake_units != null && r.stake_units > LARGE_UNITS_THRESHOLD),
    [openRows],
  );

  if (loading && rows.length === 0) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading open positions"
        className="space-y-2"
        data-testid="open-positions-loading"
      >
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    );
  }

  if (error && rows.length === 0) {
    return (
      <div
        data-testid="open-positions-error"
        className="rounded-lg border border-warning/50 bg-warning/10 px-4 py-3 text-sm text-warning"
      >
        {error}
      </div>
    );
  }

  if (openRows.length === 0 && !loading) {
    return (
      <div
        data-testid="open-positions-empty"
        className="rounded-lg border border-border bg-bg-subtle/40 px-4 py-6 text-center text-sm text-muted-foreground"
      >
        <p className="font-medium text-muted-foreground">No open positions right now.</p>
        <p className="mt-1 text-xs text-faint">
          Open bets appear here once the system places paper trades.
          Paper mode only -- no real money. No edge is claimed.
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-3"
      role="group"
      data-testid="open-positions-panel"
      aria-label="Open paper positions"
    >
      {/* Units convention clarifier */}
      <p className="text-[12px] text-muted-foreground">
        Stakes shown in <span className="font-semibold text-foreground">UNITS</span> (not dollars).
        One unit is one contract; partial fills show as fractions.
        {hasLargeStake && (
          <span
            className="ml-1 font-mono text-warning"
            data-testid="large-stake-unit-note"
          >
            {" "}qK = quarter-Kelly stake &gt;1.0u
          </span>
        )}
      </p>

      <div role="region" aria-label="Open paper positions, scrollable" tabIndex={0} className="relative w-full overflow-x-auto rounded-lg border border-border">
        <table
          className="rows-stack min-w-full text-left"
          aria-label="Open paper positions"
          data-testid="open-positions-table"
        >
          <caption className="sr-only">
            Open paper positions -- pending grading. Units (no dollars).
            Executed is always false (paper only).
          </caption>
          <thead className="bg-bg-panel text-[12px] uppercase tracking-wide text-muted-foreground">
            <tr className="border-b border-border">
              <th scope="col" className="px-2 py-2">Matchup</th>
              <th scope="col" className="px-2 py-2">Market</th>
              <th scope="col" className="px-2 py-2">Side</th>
              <th scope="col" className="px-2 py-2">Tier</th>
              <th scope="col" className="px-2 py-2 text-right">Model P</th>
              <th scope="col" className="px-2 py-2 text-right">Entry (decimal odds)</th>
              <th scope="col" className="px-2 py-2">Book</th>
              <th scope="col" className="px-2 py-2">Status</th>
              <th scope="col" className="px-2 py-2 text-right">Units</th>
            </tr>
          </thead>
          <tbody>
            {openRows.map((r, i) => (
              <OpenPositionRow key={`open-${r.game_id}-${r.market_type}-${i}`} row={r} />
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[12px] text-faint">
        Paper mode -- stakes are units (no $). Real-money: DENY. No edge is claimed.
      </p>
    </div>
  );
}
