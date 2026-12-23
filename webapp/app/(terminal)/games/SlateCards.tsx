"use client";

import { useEffect, useState } from "react";
import {
  api,
  isUnavailable,
  type PredictEnvelope,
  type PredictRecord,
  type GameEdge,
  type BestBetsEnvelope,
} from "@/lib/api";
import { Unavailable } from "@/components/p6/Primitives";
import { GameCard } from "./GameCard";
import { sharedProbIds } from "@/components/games_depth/noPick";
import { GAME_SPORTS, sportLabel, matchSlateGame } from "./card-utils";
import { SlateAgeBar } from "./SlateAgeBar";
import { Panel, PanelHead } from "@/components/ui/terminal";
import { cn } from "@/lib/utils";
import { fetchSlate, type BoardSport, type Slate } from "@/lib/board";
import { isSnapshotMode } from "@/lib/fetchHonest";

type SportState = {
  sport: string;
  env: PredictEnvelope | null;
  edges: Record<string, GameEdge>;
  slate: Slate | null;
  /** Rows left off the board because their home and away teams are reversed. */
  withheld?: number;
  err?: string;
};

/** Archived MLB rows that list home and away in reverse: the ticker is away team then home team. */
const REVERSED_MLB_IDS = new Set([
  "KXMLBGAME-26JUL182008SFSEA", "KXMLBGAME-26JUL181610TEXATL", "KXMLBGAME-26JUL181610PITCLE",
  "KXMLBGAME-26JUL181610SDKC", "KXMLBGAME-26JUL181610STLAZ", "KXMLBGAME-26JUL181610TBBOS",
  "KXMLBGAME-26JUL181420MINCHC", "KXMLBGAME-26JUL172140WSHATH",
]);

type PublishedGame = { sport: string; game_id: string };

function isPredictEnvelope(value: unknown): value is PredictEnvelope {
  return !!value && typeof value === "object" && Array.isArray((value as PredictEnvelope).predictions);
}

// SlateCards -- the /games hub body. For every sport it pulls the latest
// predict envelope (/api/predict/{sport}) for the matchups + coherent
// prediction, and the best-bets envelope (/api/v1/bestbets/{sport}) for the
// per-game best-bet chip. Each sport degrades INDEPENDENTLY to an honest empty
// state: an offseason / unavailable sport shows a clear message, NEVER a fake
// slate. UNITS / probability only -- NO $.
export function SlateCards({ publishedGames, slateAsOf }: { publishedGames?: PublishedGame[]; slateAsOf?: string | null }) {
  const [states, setStates] = useState<SportState[]>(
    GAME_SPORTS.map((s) => ({ sport: s, env: null, edges: {}, slate: null })),
  );

  useEffect(() => {
    // Live polling: fan out the per-sport predict + best-bets fetches on an
    // interval. Each tick uses its own AbortController so an unmount / re-tick
    // cancels the prior in-flight requests. Failures degrade per-sport (honest
    // empty state); a failed poll never blanks a previously-good slate.
    const SLATE_POLL_MS = 120_000;
    let cancelled = false;
    let ac = new AbortController();

    const runOnce = () => {
      ac.abort();
      ac = new AbortController();
      const signal = ac.signal;
      GAME_SPORTS.forEach((sport) => {
        // Predict envelope (matchups + the coherent prediction).
        api.getPredict(sport, signal).then((d) => {
          if (cancelled) return;
          const kept = isPredictEnvelope(d)
            ? (d.predictions ?? []).filter((r) => !REVERSED_MLB_IDS.has(r.game_id)) : [];
          setStates((prev) =>
            prev.map((row) =>
              row.sport === sport
                ? isPredictEnvelope(d)
                  ? { ...row, env: { ...d, predictions: kept }, withheld: (d.predictions ?? []).length - kept.length, err: undefined }
                  : isUnavailable(d)
                  ? { ...row, err: d.reason }
                  : { ...row, env: d as PredictEnvelope, err: undefined }
                : row,
            ),
          );
        });
        // Best-bets envelope (per-game best-bet chip). Failures are non-fatal:
        // clear prior decisions so unavailable data cannot imply a fresh decision.
        api.bestbets(sport, signal).then((d) => {
          if (cancelled || signal.aborted) return;
          const env = d as BestBetsEnvelope;
          const games = env?.status === "ok" && Array.isArray(env.games)
            && env.games.every((g) => g && typeof g.game_id === "string" && g.game_id.trim())
            ? env.games : [];
          const byId: Record<string, GameEdge> = {};
          for (const g of games) if (g.game_id) byId[g.game_id] = g;
          setStates((prev) =>
            prev.map((row) =>
              row.sport === sport ? { ...row, edges: byId } : row,
            ),
          );
        });
        // Board slate (best price + book per side, from /api/board/slate).
        // Failure is non-fatal -- cards fall back to the predict envelope's
        // own market rows, never a fabricated price.
        fetchSlate(sport as BoardSport)
          .then((slate) => {
            if (cancelled) return;
            setStates((prev) =>
              prev.map((row) => (row.sport === sport ? { ...row, slate } : row)),
            );
          })
          .catch(() => {});
      });
    };

    runOnce();
    // The published snapshot never changes: read it once.
    const id = isSnapshotMode ? undefined : setInterval(runOnce, SLATE_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
      ac.abort();
    };
  }, []);

  const totalGames = states.reduce(
    (n, s) =>
      n + (s.env && s.env.status === "ok" ? s.env.predictions?.length ?? 0 : 0),
    0,
  );

  const boardEmpty = totalGames === 0 && states.every((s) => s.env && !s.err);
  const sections = states.map((s) => (
    <div id={`slate-${s.sport}`} key={s.sport} className="scroll-mt-28">
      <SportSlate state={s} publishedGames={publishedGames} />
    </div>
  ));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-data text-[11px] text-faint">
          One prediction per game, in probabilities and paper units. Before the game the model
          trails the closing price on MLB moneyline and soccer over/under 2.5; on NBA moneyline we
          cannot tell.
        </p>
        <span className="shrink-0 border border-border px-1.5 py-px font-data text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {states.every((s) => s.env || s.err) ? totalGames : "loading"} {isSnapshotMode ? "snapshot" : "live"} games
        </span>
      </div>

      {isSnapshotMode ? null : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Decision unavailable means no usable decision was received. No bet reported means
          no selection was reported; the reason is unknown.
        </p>
      )}

      {/* Sport quick-nav: scrolls to the section below -- every sport stays
          in the DOM at once (independent honest-empty states per sport), this
          is just a fast jump-to. */}
      {!boardEmpty && <nav aria-label="Games by sport" className="sticky top-14 z-10 flex gap-1 overflow-x-auto border-b border-border bg-background py-2">
        {GAME_SPORTS.map((s) => (
          <a
            key={s}
            href={`#slate-${s}`}
            className="min-h-[32px] shrink-0 border border-border px-3 py-1.5 font-data text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:border-primary hover:text-foreground"
          >
            {sportLabel(s)}
          </a>
        ))}
      </nav>}

      {boardEmpty ? (
        // Every sport answered, none failed, zero games: one honest line, per-sport notes folded.
        <>
          <p className="font-data text-sm text-muted-foreground" data-testid="slate-empty">
            No games on the published slate (snapshot as of {slateAsOf ? slateAsOf.slice(0, 10) : "not stated in the manifest"})
          </p>
          <details className="text-xs">
            <summary className="cursor-pointer py-1 underline">per-sport notes</summary>
            {sections}
          </details>
        </>
      ) : sections}
    </div>
  );
}

function SportSlate({
  state,
  publishedGames,
}: {
  state: SportState;
  publishedGames?: PublishedGame[];
}) {
  const { sport, env, edges, slate, withheld, err } = state;
  const label = sportLabel(sport);

  let body: React.ReactNode;
  if (err) {
    body = <div className="p-3"><Unavailable reason={err} /></div>;
  } else if (!env) {
    body = <p className="p-3 font-data text-xs text-faint">loading...</p>;
  } else if (env.status !== "ok") {
    // Honest offseason / no-snapshot state -- never a fabricated slate.
    body = (
      <p className="p-3 font-data text-xs text-muted-foreground">
        {env.reason ||
          env.note ||
          env.honest_note ||
          (isSnapshotMode
            ? `no games in published snapshot (${label.toLowerCase()})`
            : `no games available for ${label.toLowerCase()} right now (offseason / no live slate)`)}
      </p>
    );
  } else {
    const preds: PredictRecord[] = env.predictions || [];
    if (preds.length === 0) {
      body = (
        <p className="p-3 font-data text-xs text-muted-foreground">
          {isSnapshotMode
            ? `no games in published snapshot (${label.toLowerCase()})`
            : `no games live now (${label.toLowerCase()})`}
        </p>
      );
    } else {
      const shared = sharedProbIds(preds);
      body = (
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3">
          {preds.map((rec) => (
            <GameCard
              key={rec.game_id}
              sport={sport}
              rec={rec}
              edge={edges[rec.game_id] ?? null}
              sharedProbs={shared.has(rec.game_id)}
              slateGame={matchSlateGame(slate, rec)}
              detailPublished={
                !isSnapshotMode ||
                Boolean(publishedGames?.some(
                  (game) => game.sport === sport && game.game_id === rec.game_id,
                ))
              }
            />
          ))}
        </div>
      );
    }
  }

  const count =
    env && env.status === "ok" ? env.predictions?.length ?? 0 : 0;

  return (
    <Panel>
      <PanelHead
        title={label}
        right={
          <>
          <SlateAgeBar generatedAt={env?.generated_at ?? null} />
          <span
            className={cn(
              "border px-1.5 py-px font-data text-[10px] font-bold uppercase tracking-wider",
              count > 0 ? "border-success text-up" : "border-border text-muted-foreground",
            )}
          >
            {count} games
          </span>
          </>
        }
      />
      {withheld ? (
        <p role="note" className="border-b border-border px-3 py-2 text-xs text-muted-foreground">
          {withheld} archived {label} {withheld === 1 ? "game is" : "games are"} not shown: the snapshot
          lists {withheld === 1 ? "its" : "their"} home and away teams in reverse.
        </p>
      ) : null}
      {body}
    </Panel>
  );
}
