"use client";

// /paper/[betId] -- full execution detail for one PM paper trade.
// Loads the full trail via useLiveData and finds the matching row by bet_id.
// Shows: venue, price taken, model_prob, confidence, units, tier, result, CLV.
// Rendered by page.tsx (server), which in snapshot builds passes the page's own baked
// fill as `initial`: useLiveData starts seeded (the exported HTML carries the as-of,
// contracts, probability and status) and the first poll replaces the seed as before.
// PAPER ONLY banner on every fill page (components/paper/PaperOnlyBanner).
//
// LIVE POLLING:
//   - Open trades: poll every 30s -- status may change.
//   - Settled trades: status is final, only CLV can update; same cadence.
//   - Pause-on-hidden, last-good data retained on failed poll, honest stale state.
//   - Never green-on-stale. Never crashes on a failed poll.
//
// UNITS / probability only. NO $ P&L field. No edge claimed.
// CLV may be INSUFFICIENT_DATA when no closing line was captured.

import { useCallback, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, isUnavailable, type PaperTrailRow, type PaperTrail } from "@/lib/p5api";
import type { Unavailable } from "@/lib/types";
import { useLiveData } from "@/lib/useLiveData";
import { ExecutionDetail } from "@/components/paper_pm/ExecutionDetail";
import { findFill, canonicalId, fillSeedTrail, type FillSeed } from "@/components/paper_pm/paperIds";
import { PaperOnlyBanner } from "@/components/paper/PaperOnlyBanner";
import { isSnapshotMode } from "@/lib/fetchHonest";
import { ExecutionTrail } from "@/components/execution/ExecutionTrail";
import { paperRowToExecutionTrail } from "@/components/paper_pm/paperTrailAdapter";
import { fillTitle } from "./fillTitle";

// ---------------------------------------------------------------------------
// fmtAge -- compact human-readable last-updated age label.
// ---------------------------------------------------------------------------

function fmtAge(ageSec: number | null, isStaleOrErr: boolean): string {
  if (ageSec === null) return "checking";
  const label =
    ageSec < 5
      ? "just now"
      : ageSec < 60
      ? `${ageSec}s ago`
      : `${Math.round(ageSec / 60)}m ago`;
  return isStaleOrErr ? `stale: ${label}` : label;
}

// ---------------------------------------------------------------------------
// BetDetailPage
// ---------------------------------------------------------------------------

export default function BetDetailPageClient({ initial }: { initial?: FillSeed }) {
  const params = useParams<{ betId: string }>();
  const betId = params?.betId ?? "";

  // Server seed (snapshot builds): the baked fill as a one-row trail with the export's OWN
  // as_of, so the age stamp stays honest. Read once, at the hook's first render.
  const seed = initial ? fillSeedTrail(initial) : undefined;
  const seedMs = initial?.asOf ? Date.parse(initial.asOf) : NaN;

  // Fetcher: GET the full trail (returns trail or unavailable sentinel).
  const fetcher = useCallback(
    async (signal: AbortSignal): Promise<PaperTrail | Unavailable> => {
      const t = await api.getPaperTrail({ limit: 400 }, signal);
      if (isUnavailable(t)) {
        return {
          status: "unavailable",
          reason: (t as Unavailable).reason ?? "unavailable",
        } as Unavailable;
      }
      return t as PaperTrail;
    },
    [],
  );

  const { data, ageSec, isStale, error, isLoading } = useLiveData<PaperTrail>(
    fetcher,
    {
      // Open trades may change status; 30s is a good cadence for both.
      intervalMs: 30_000,
      staleAfterSec: 90,
      initialData: seed,
      initialUpdatedAt: Number.isFinite(seedMs) ? seedMs : undefined,
    },
  );

  // Resolve the row from last-good trail (retained across failed polls by useLiveData).
  const row = useMemo<PaperTrailRow | null>(() => {
    if (!betId || !data) return null;
    return findFill(data.trail, betId);
  }, [data, betId]);

  // Show loading placeholder only during the very first fetch (no last-good data yet).
  const showLoading = isLoading && data === null;

  // Derive error message for ExecutionDetail:
  //   - First poll failed (no last-good data) -> show reason.
  //   - Data loaded but bet not found -> show not-found message.
  //   - Stale / error WITH last-good row -> DON'T hide the row; badge shows stale.
  const rowError: string | null = (() => {
    if (showLoading) return null;
    if (data === null && error) return error;
    if (data !== null && !row) {
      return `trade not found: ${canonicalId(betId)}`;
    }
    return null;
  })();

  // A maker fill has one venue, no model probability and no decision, so the execution trail
  // below would only repeat blanks; a sentence at the top says so instead.
  const makerFill = row?.market_type === "kalshi_ingame_contract" && row.model_prob == null && !!row.ts;

  // Stale-or-error flag drives the freshness badge colour.
  const isStaleOrErr = isStale || (error !== null && data !== null);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <nav aria-label="Fill detail links" className="mb-5">
        <ol className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <li>
            <Link href="/paper-trading/" className="hover:text-foreground">
              Paper record
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-mono text-muted-foreground" data-testid="fill-title">
            {row ? fillTitle(row) : canonicalId(betId)}
          </li>
        </ol>
        {/* The raw fill key stays visible as the receipt chip; the title is derived from the row. */}
        <span data-testid="fill-raw-key" className="mt-1 inline-block border border-border px-2 py-0.5 font-mono text-[11px] text-faint">
          key {canonicalId(betId)}
        </span>
      </nav>

      <PaperOnlyBanner />
      {makerFill && row ? (
        <p data-testid="fill-plain" className="mb-4 text-sm leading-relaxed text-foreground">
          A simulated fill, not a trade. When I replayed this paper quote against the recorded Kalshi trades, the replay
          counted it as filled on {row.ts.slice(0, 10)} at {row.ts.slice(11, 19)} UTC. The fill receipt stores no model
          probability, no tier and no closing price, so those lines below are blank or read INSUFFICIENT_DATA.
        </p>
      ) : null}

      {/* Freshness badge (LiveBadge-equivalent inline indicator).
          Honesty rails:
            - Never green-on-stale: amber colour when isStale or error with last-good.
            - Green pulse ONLY when live (!isStale, no error, has data).
            - "checking" when no data yet (never "loading" / never red-failed).
            - An archived (snapshot) build names its export day only: a file read is not live data.
            - data-testid lets tests assert the element is present. */}
      <div className="mb-4 flex items-center justify-end">
        {isSnapshotMode ? <span data-testid="bet-detail-last-updated" role="status" className="text-[12px] font-mono text-muted-foreground">
          Archived fill. Data as of {(data as { as_of?: string } | null)?.as_of?.slice(0, 10) ?? "date unavailable"}.
          {error ? ` The fill record could not be read again: ${error}` : null}
        </span> : <span
          data-testid="bet-detail-last-updated"
          className={[
            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[12px] font-mono",
            isStaleOrErr
              ? "border-warning/50 bg-warning/10 text-warning"
              : ageSec !== null
              ? "border-border bg-surface-2 text-muted-foreground"
              : "border-border bg-surface-2 text-faint",
          ].join(" ")}
          role="status"
          aria-live="polite"
          aria-label={
            isStaleOrErr
              ? `Stale data${ageSec !== null ? `, ${ageSec}s old` : ""}`
              : ageSec !== null
              ? `Live data, updated ${ageSec}s ago`
              : "Checking for live data"
          }
        >
          {/* Green pulse dot -- only when live (not stale, no error, has age) */}
          {!isStaleOrErr && ageSec !== null && (
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
            </span>
          )}
          {/* Amber dot -- stale or error-with-last-good */}
          {isStaleOrErr && (
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-warning"
              aria-hidden="true"
            />
          )}
          {/* Neutral dot -- checking (no data yet, no error) */}
          {ageSec === null && !isStaleOrErr && (
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-surface-2"
              aria-hidden="true"
            />
          )}
          <span>{fmtAge(ageSec, isStaleOrErr)}</span>
        </span>}
      </div>

      <ExecutionDetail
        row={row}
        loading={showLoading}
        error={rowError}
      />

      {/* ExecutionTrail: mounted below ExecutionDetail once the row is loaded.
          Shows line-shopping table (single taken-book row), Shin devig,
          and decision trail (tier / units / CLV) -- all via the pure adapter.
          UNITS only. No $ field. CLV may be INSUFFICIENT_DATA.
          On failed poll with last-good row, the trail is still visible. */}
      {!showLoading && row && !makerFill && (
        <ExecutionTrail
          className="mt-4"
          {...paperRowToExecutionTrail(row)}
        />
      )}
      {!showLoading && !row && (
        <ExecutionTrail
          className="mt-4"
          bookLines={[]}
          bestBook={null}
          devig={null}
          decision={null}
          stakeUnits={null}
          tier={null}
          clvStatus={null}
          modelProb={null}
          error={rowError ?? "trade not found"}
        />
      )}

      <div className="mt-6">
        <Link
          href="/paper-trading/"
          className="inline-flex min-h-6 items-center font-mono text-[12px] text-muted-foreground hover:text-foreground"
        >
          &larr; back to the paper record
        </Link>
      </div>
    </div>
  );
}
