"use client";

import { useEffect, useState } from "react";
import { api, isUnavailable, type PredictEnvelope, type PredictRecord, type GameEdge, type BestBetsEnvelope } from "@/lib/api";
import { Unavailable } from "@/components/p6/Primitives";
import { GameCard } from "./GameCard";
import { sharedProbIds } from "@/components/games_depth/noPick";
import { GAME_SPORTS, sportLabel, matchSlateGame } from "./card-utils";
import { SlateAgeBar } from "./SlateAgeBar";
import { Panel, PanelHead } from "@/components/ui/terminal";
import { cn } from "@/lib/utils";
import { clubNames, mlbRowReversed } from "@/lib/mlbTeams";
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

const gameCount = (s: SportState): number => (s.env?.status === "ok" ? s.env.predictions?.length ?? 0 : 0);
const isResolved = (s: SportState): boolean => Boolean(s.env || s.err);

/** The sport the page opens on: the first one, in tab order, that has games. Null until known, or when none has. */
function firstWithGames(states: SportState[]): string | null {
  const s = states.find((row) => !isResolved(row) || gameCount(row) > 0);
  return s && gameCount(s) > 0 ? s.sport : null;
}

type PublishedGame = { sport: string; game_id: string };

function isPredictEnvelope(value: unknown): value is PredictEnvelope {
  return !!value && typeof value === "object" && Array.isArray((value as PredictEnvelope).predictions);
}

// SlateCards -- the /games hub body. Per sport: the predict envelope (matchups and
// prediction) and the best-bets envelope (chip). Each sport degrades on its own to an
// honest empty state, NEVER a fake slate. UNITS / probability only -- NO $.
export function SlateCards({ publishedGames, slateAsOf }: { publishedGames?: PublishedGame[]; slateAsOf?: string | null }) {
  const [states, setStates] = useState<SportState[]>(
    GAME_SPORTS.map((s) => ({ sport: s, env: null, edges: {}, slate: null })),
  );
  // The visitor's own choice lives in the URL hash (#slate-mlb), so a reload or Back keeps it.
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setPicked(GAME_SPORTS.find((s) => window.location.hash === `#slate-${s}`) ?? null);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  useEffect(() => {
    // Live polling: each tick has its own AbortController, so an unmount or re-tick cancels
    // the requests in flight. A failed poll never blanks a previously good slate.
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
            ? (d.predictions ?? []).filter((r) => !mlbRowReversed(r)).map((r) => clubNames(sport, r)) : [];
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
        // Best-bets chip. A failure clears prior decisions, so old data never looks fresh.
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
        // Board slate (best price per side). On failure cards show the predict envelope's own rows.
        fetchSlate(sport as BoardSport)
          .then((raw) => {
            if (cancelled) return;
            const slate = raw?.games ? { ...raw, games: raw.games.map((g) => clubNames(sport, g)) } : raw;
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

  const totalGames = states.reduce((n, s) => n + gameCount(s), 0);
  const withDetail = states.reduce((n, s) => n + (gameCount(s) ? s.env?.predictions ?? [] : [])
    .filter((r) => publishedGames?.some((g) => g.sport === s.sport && g.game_id === r.game_id)).length, 0);
  const active = picked ?? firstWithGames(states);

  // The archived cards need JavaScript: until a sport with games is read, one line stands for the empty boxes.
  const waiting = isSnapshotMode && active === null && !states.every(isResolved);
  const boardEmpty = totalGames === 0 && states.every((s) => s.env && !s.err);
  const sections = states.map((s) => (
    <div id={`slate-${s.sport}`} key={s.sport} className="scroll-mt-28" hidden={!boardEmpty && active !== null && s.sport !== active}>
      <SportSlate state={s} publishedGames={publishedGames} slateAsOf={slateAsOf} />
    </div>
  ));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-data text-[11px] text-faint">
          One prediction per game, in probabilities and paper units.
        </p>
        <span className="shrink-0 border border-border px-1.5 py-px font-data text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {states.every(isResolved) ? totalGames || "no" : "loading"} {isSnapshotMode ? "snapshot" : "live"} {totalGames === 1 ? "game" : "games"}
        </span>
      </div>

      {isSnapshotMode ? null : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Decision unavailable means no usable decision was received. No bet reported means
          no selection was reported; the reason is unknown.
        </p>
      )}

      {isSnapshotMode && states.every(isResolved) && withDetail < totalGames ? (
        <p role="note" className="text-xs leading-relaxed text-muted-foreground">
          {withDetail ? `${withDetail} of these ${totalGames} games ${withDetail === 1 ? "opens" : "open"} a full page (marked "open game")` : "None of these games opens a full page"}:
          the public export saves the full page for only a few games per sport.
        </p>
      ) : null}

      {/* Sport tabs: plain hash links. Every sport stays in the DOM (each has its own
          empty state); only the chosen one is shown. */}
      {!boardEmpty && <nav aria-label="Games by sport" className="sticky top-14 z-10 flex gap-1 overflow-x-auto border-b border-border bg-background py-2">
        {states.map((s) => (
          <a
            key={s.sport}
            href={`#slate-${s.sport}`}
            aria-current={active === s.sport ? "true" : undefined}
            className={cn(
              "min-h-[32px] shrink-0 border px-3 py-1.5 font-data text-[11px] font-bold uppercase tracking-wider hover:border-primary hover:text-foreground",
              active === s.sport ? "border-primary text-foreground" : "border-border text-muted-foreground",
            )}
          >
            {sportLabel(s.sport)}
            {isResolved(s) ? <span className="font-normal"> {s.err ? "unavailable" : gameCount(s) || "no games"}</span> : null}
          </a>
        ))}
      </nav>}

      {waiting ? (
        <p className="border border-border bg-card p-3 text-sm text-muted-foreground" data-testid="slate-waiting">
          The game cards load with JavaScript. Every game is already in the{" "}
          <a href="#board-tables" className="text-foreground underline">tables below</a>.
        </p>
      ) : boardEmpty ? (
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
  slateAsOf,
}: {
  state: SportState;
  publishedGames?: PublishedGame[];
  slateAsOf?: string | null;
}) {
  const { sport, env, edges, slate, withheld, err } = state;
  const label = sportLabel(sport);
  const captured = (env?.generated_at ?? slateAsOf)?.slice(0, 10);
  const emptyLine = `There are no ${label} games in the published data${captured ? ` captured ${captured}` : ""}.`;

  let body: React.ReactNode;
  if (err) {
    body = <div className="p-3"><Unavailable reason={err} /></div>;
  } else if (!env) {
    body = <p className="p-3 font-data text-xs text-faint">{isSnapshotMode ? "Loading this sport." : "loading..."}</p>;
  } else if (env.status !== "ok") {
    // Honest offseason / no-snapshot state -- never a fabricated slate.
    const why = env.reason || env.note || env.honest_note;
    body = (
      <div className="flex flex-col gap-1 p-3 text-xs text-muted-foreground">
        {isSnapshotMode ? <p>{emptyLine}</p> : null}
        {why ? <p>{why}</p> : isSnapshotMode ? null : (
          <p>{`no games available for ${label.toLowerCase()} right now (offseason / no live slate)`}</p>
        )}
      </div>
    );
  } else {
    const preds: PredictRecord[] = env.predictions || [];
    if (preds.length === 0) {
      body = (
        <p className="p-3 font-data text-xs text-muted-foreground">
          {isSnapshotMode
            ? emptyLine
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

  const count = gameCount(state);

  return (
    <Panel>
      <PanelHead
        title={label}
        right={
          <>
          {env || err ? <SlateAgeBar generatedAt={env?.generated_at ?? null} /> : null}
          <span
            className={cn(
              "border px-1.5 py-px font-data text-[10px] font-bold uppercase tracking-wider",
              count > 0 ? "border-success text-up" : "border-border text-muted-foreground",
            )}
          >
            {err ? "unavailable" : !env ? "loading" : count === 0 ? "no games" : `${count} ${count === 1 ? "game" : "games"}`}
          </span>
          </>
        }
      />
      {withheld ? (
        <p role="note" className="border-b border-border px-3 py-2 text-xs text-muted-foreground">
          {withheld} archived {label} {withheld === 1 ? "game is" : "games are"} not shown: the snapshot
          lists {withheld === 1 ? "its" : "their"} home and away teams in reverse, and the model&apos;s
          probabilities were computed on that reversed order.
        </p>
      ) : null}
      {body}
    </Panel>
  );
}
