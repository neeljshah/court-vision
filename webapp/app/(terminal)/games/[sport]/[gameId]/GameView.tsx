"use client";

// GameView -- the full per-game view for /games/[sport]/[gameId]. Reuses the
// existing p6 building blocks (GameReport = pregame prediction + provenance +
// FULL market surface; BestBets = units/tier/decision + paper-bet action;
// ClvScoreboard = beat-the-close yardstick) and adds the per-game in-game
// calibration number. The report STREAMS over SSE (poll fallback).
//
// HONESTY RAILS: UNITS / probability only -- NO $ anywhere. no_bet below floor
// is shown honestly; vs_close is UNPROVEN; paper mode only; local only.

import { useCallback, useMemo } from "react";
import Link from "next/link";
import {
  api,
  isUnavailable,
  streamUrl,
  type Report,
  type GameEdge,
  type ClvScoreboard as Clv,
} from "@/lib/api";
import { useLiveData } from "@/lib/useLiveData";
import { useStream } from "@/lib/useStream";
import { GameReport } from "@/components/p6/GameReport";
import { BestBets } from "@/components/p6/BestBets";
import { BoxScorePanel } from "@/components/p6/BoxScorePanel";
import { ClvScoreboard } from "@/components/p6/ClvScoreboard";
import { ModeDot } from "@/components/p6/Primitives";
import { sportLabel } from "../../card-utils";
import { InGameNumber } from "./InGameNumber";
import {
  CoherentPrediction,
  GameMarketSurface,
  ValidatedSignalsStrip,
} from "@/components/games_depth";
import { Degraded, Unavailable } from "@/components/honest/HonestState";
import { Panel, PanelHead } from "@/components/ui/terminal";
import { PanelErrorBoundary } from "@/components/honest/PanelErrorBoundary";
import { LiveInGamePanel } from "@/components/live/LiveInGamePanel";
import { humanizeMatchup } from "@/lib/betdesc";
import { clubName, clubNames } from "@/lib/mlbTeams";
import { useSearchParams } from "next/navigation";
import type { Unavailable as UnavailableT } from "@/lib/types";
import { isSnapshotMode } from "@/lib/fetchHonest";

export function GameView({
  sport,
  gameId,
  matchup = null,
  capturedAt = null,
  closeNote,
}: {
  sport: string;
  gameId: string;
  /** "Away @ Home" from the baked slate; used until the report arrives. */
  matchup?: string | null;
  /** Day the published snapshot was captured; null on a live build. */
  capturedAt?: string | null;
  /** How this sport's model compares with the close over many games (lib/canonicalFigures.server). */
  closeNote?: string;
}) {
  const searchParams = useSearchParams();
  // SSE is the primary channel; pollMs only governs the fallback cadence when
  // SSE is unavailable. 15s matches the "live" cadence target -- ponytail:
  // a single sensible constant rather than a pregame/live split that would
  // need the report itself (circular) to decide; SSE covers the live case anyway.
  const { data: rawReport, mode } = useStream<Report>({
    sseUrl: streamUrl(sport, gameId),
    pollFn: async (s) => (await api.report(sport, gameId, s)) as Report,
    pollMs: 15_000,
  });
  const report = useMemo(
    () => (rawReport?.pregame ? { ...rawReport, pregame: clubNames(sport, rawReport.pregame) } : rawReport),
    [rawReport, sport],
  );

  // Migrate bestbetsGame from bespoke setInterval to the canonical useLiveData hook.
  // On a failed poll the hook retains the last-good GameEdge and marks isStale --
  // the panel never goes blank/red, and fetching pauses when the tab is hidden.
  // cacheKey seeds from the last-known value on revisit so the panel paints
  // instantly instead of a blank "checking..." skeleton.
  const bestbetsFetcher = useCallback(
    (signal: AbortSignal) =>
      api.bestbetsGame(sport, gameId, signal) as Promise<
        (GameEdge & { clv?: Clv }) | UnavailableT
      >,
    [sport, gameId],
  );

  const {
    data: edgeData,
    ageSec: edgeAgeSec,
    isStale: edgeStale,
    error: edgeError,
  } = useLiveData<GameEdge & { clv?: Clv }>(bestbetsFetcher, {
    intervalMs: 15_000,
    staleAfterSec: 60,
    cacheKey: `game:${sport}:${gameId}:bestbets`,
  });
  const edgeAsOf = edgeAgeSec != null ? new Date(Date.now() - edgeAgeSec * 1000).toLocaleTimeString() : null;

  // Derive the edge/clv props from the live-data result, identical to before.
  let edge: GameEdge | null = null;
  let clv: Clv | null = null;
  if (edgeData !== null) {
    if (isUnavailable(edgeData)) {
      edge = { game_id: gameId, status: "unavailable", reason: (edgeData as unknown as UnavailableT).reason };
    } else {
      const g = edgeData as GameEdge & { clv?: Clv };
      edge = g;
      if (g.clv) clv = g.clv;
    }
  }

  // Derive live panel props from the streamed report (pregame model probability
  // and matchup label). Both are display-only; null is an honest "not yet known".
  const live = report?.live ?? null;
  const pregameProb: number | null =
    report?.pregame?.model_probs?.["home_ml"] ?? null;
  const home = report?.pregame?.home ?? (edge?.home ? clubName(sport, edge.home) : null);
  const away = report?.pregame?.away ?? (edge?.away ? clubName(sport, edge.away) : null);
  const matchupLabel: string | null = home && away ? `${away} @ ${home}` : null;
  // Fallback chain for the header: streamed report names -> the ?m= label the
  // linking page already knew -> humanized game id -> generic sport label.
  const linkedLabel = searchParams?.get("m") ?? null;
  const headerMatchup = matchupLabel
    ? humanizeMatchup(matchupLabel)
    : linkedLabel || matchup || humanizeMatchup(gameId) || `${sportLabel(sport)} game`;
  // A snapshot taken before the start holds no score, in-game forecast or box score: one line says
  // so, instead of three panels that each repeat the pregame number or "unavailable".
  const beforeStart = isSnapshotMode && !!report && (!live || live.state === "pre" || live.status === "unavailable");
  const isLiveNow = !!live && /live|progress|in_play/i.test(live.status ?? live.state ?? "");

  // Honest "not found": both feeds have been tried at least once (not the
  // first-load skeleton) and neither ever returned usable game data. A
  // permanently-unavailable endpoint never flips useLiveData's isLoading, so
  // "tried" is (edgeData resolved OR a poll error was recorded), not isLoading.
  const notFound =
    mode !== "idle" &&
    (edgeData !== null || edgeError !== null) &&
    (report === null || report.status === "unavailable") &&
    (edge === null || edge.status === "unavailable");

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/games"
              className="rounded-sm font-data text-xs text-faint transition-colors hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
            >
              &larr; games
            </Link>
            <span className="uppercase font-data text-xs text-muted-foreground">
              {sportLabel(sport)}
            </span>
          </div>
          {isSnapshotMode ? (
            <span className="font-data text-xs uppercase text-muted-foreground">
              published snapshot
            </span>
          ) : <ModeDot mode={mode} />}
        </div>
        <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-lg font-semibold tracking-tight">
          <span>{headerMatchup}</span>
          {live && live.state !== "pre" && live.home_score != null && live.away_score != null ? (
            <span className="font-data text-base tabular text-foreground">
              {isSnapshotMode ? <span className="text-xs text-muted-foreground">snapshot score </span> : null}
              {live.away_score} <span className="text-faint">-</span> {live.home_score}
            </span>
          ) : null}
          {!isSnapshotMode && isLiveNow ? (
            <span className="border border-warning px-1.5 py-px font-data text-[10px] font-bold uppercase tracking-wider text-warning">
              {live?.period ? `Q${live.period}` : "live"}
              {live?.clock ? ` ${live.clock}` : ""}
            </span>
          ) : !isSnapshotMode && live?.status && /final|post|complete/i.test(live.status) ? (
            <span className="border border-border px-1.5 py-px font-data text-[10px] font-bold uppercase tracking-wider text-faint">
              final
            </span>
          ) : null}
        </h1>
        {isSnapshotMode ? (
          <p className="text-xs text-muted-foreground">
            Scores reflect the published snapshot. Current game status is unavailable.
          </p>
        ) : null}
        {capturedAt ? (
          <p className="text-xs text-muted-foreground">
            Archived on {capturedAt} and not updated. It shows what the model gave then; it is not a current pick.
            Paper only: no order was placed.
          </p>
        ) : null}
      </header>

      {/* Honest connection state: the live feed is down AND we have no last-good
          frame to show. Render an explicit degraded/unavailable note rather than
          a frozen panel presented as live. */}
      {mode === "disconnected" ? (
        report ? (
          <Degraded reason="Live feed unavailable -- showing the last received snapshot, not a live number." />
        ) : (
          <Unavailable reason="Live feed unavailable and no snapshot has been received yet. No number is fabricated." />
        )
      ) : null}

      {notFound ? (
        <Unavailable reason={`No game found for ${headerMatchup} (${sportLabel(sport)}). Check the link -- nothing is fabricated.`} />
      ) : (
        <>
          {/* BEST BETS -- the star panel, front and center directly under the
              header (model-vs-market bars, tier pills, honest bet descriptions).
              The published snapshot has no decision feed and no server to place a
              paper bet with, so it gets one plain line instead. */}
          {isSnapshotMode ? (
            <p className="text-xs text-muted-foreground">
              Paper candidates and paper orders: not available in this read-only snapshot.
            </p>
          ) : (
            <BestBets game={edge} sport={sport} asOf={edgeAsOf} stale={edgeStale} />
          )}

          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 flex flex-col gap-4 lg:col-span-7">
              {/* The ONE coherent prediction: provenance + uncertainty (no $). */}
              <CoherentPrediction report={report} sport={sport} closeNote={closeNote} />
              <GameReport report={report} />
              {/* The FULL coherent market surface off one engine matrix (no $). */}
              <GameMarketSurface report={report} sport={sport} />
            </div>
            <div className="col-span-12 flex flex-col gap-4 lg:col-span-5">
              {beforeStart ? (
                <Panel>
                  <PanelHead title="Not in this snapshot" />
                  <p className="p-3 text-xs leading-relaxed text-muted-foreground" data-testid="before-start">
                    This page was saved before the game started{capturedAt ? ` (on ${capturedAt})` : ""}, so it has no score,
                    no in-game forecast and no box score. How in-game forecasts are made and checked is on{" "}
                    <Link href="/desk/ingame/" className="underline">the desk&apos;s in-game page</Link>.
                  </p>
                </Panel>
              ) : <>
              <InGameNumber sport={sport} gameId={gameId} notStarted={live?.state === "pre"} />
              {/* LiveInGamePanel: score/clock/win-prob bar depth block.
                  Wrapped in PanelErrorBoundary so a render crash here cannot
                  blank the rest of the route. Does NOT duplicate InGameNumber's
                  probability number -- adds score/clock/bar depth. */}
              <PanelErrorBoundary label="live in-game panel">
                <LiveInGamePanel
                  sport={sport}
                  gameId={gameId}
                  pregameProb={pregameProb}
                  matchupLabel={headerMatchup}
                />
              </PanelErrorBoundary>
              <BoxScorePanel sport={sport} gameId={gameId} />
              </>}
              <ClvScoreboard clv={clv} />
              {/* Which gate-tested signals feed this sport (verdict chips). */}
              <ValidatedSignalsStrip sport={sport} />
            </div>
          </div>
        </>
      )}

      <footer className="mt-2 text-center font-data text-[11px] text-faint">
        Market prices come from the named books and are separate from the model
        forecast. Stakes are units; there is no dollar column. Paper only; no $ edge
        is claimed. How each sport compares with the closing price is on{" "}
        <Link href="/games/" className="underline">the forecast board</Link>.
      </footer>
    </div>
  );
}
