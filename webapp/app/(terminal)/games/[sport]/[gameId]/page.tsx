import { loadBoard } from "@/components/games_depth/boardTables.server";
import { fmtPct } from "@/lib/utils";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Suspense } from "react";
import type { Metadata } from "next";
import { GameView } from "./GameView";
import { readManifest } from "@/lib/manifest.server";
import { gameMeta } from "@/lib/seo/families";
import { isSnapshotMode } from "@/lib/fetchHonest";
import { humanizeMatchup } from "@/lib/betdesc";
import { clubName } from "@/lib/mlbTeams";
import { closeNote } from "@/lib/canonicalFigures.server";

// The baked slate (public/demo-data/api_board_slate_sport_<sport>.json) names the teams; a game
// it does not list falls back to the id (KX tickers decode to "AWAY @ HOME" in lib/betdesc).
type SlateGame = { game_id: string; home?: string; away?: string; tipoff?: string };
function slateGame(sport: string, gameId: string): SlateGame | null {
  if (!/^[a-z_]+$/.test(sport)) return null;
  try {
    const raw = readFileSync(join(process.cwd(), "public", "demo-data", `api_board_slate_sport_${sport}.json`), "utf-8");
    const g = ((JSON.parse(raw).games ?? []) as SlateGame[]).find((row) => row.game_id === gameId);
    return g ? { ...g, home: g.home && clubName(sport, g.home), away: g.away && clubName(sport, g.away) } : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: { sport: string; gameId: string } }): Promise<Metadata> {
  const g = slateGame(params.sport, params.gameId);
  return gameMeta({ sport: params.sport, gameId: params.gameId, home: g?.home, away: g?.away, tipoff: g?.tipoff, asOf: (await readManifest())?.generated_at });
}

// Static-export param list (snapshot demo build). Live/dev builds ignore this
// list at request time -- dynamicParams=true still serves any sport/gameId.
// Static export (output:'export') requires every path to be pre-rendered --
// no server exists to handle an unlisted param. Live/dev builds keep true so
// any sport/gameId still renders on demand.
export const dynamicParams = process.env.NEXT_PUBLIC_DATA_MODE !== "snapshot";
export async function generateStaticParams() {
  const m = await readManifest();
  const games = m?.games ?? [];
  // output:'export' errors if a dynamic route resolves to 0 static paths.
  if (!games.length) return [{ sport: "nba", gameId: "none" }];
  return games.map((g) => ({ sport: g.sport, gameId: g.game_id }));
}

// Full per-game view route: /games/{sport}/{gameId}
// The one coherent prediction (provenance + uncertainty), the full market
// surface, best-bets (units/tier/decision), the in-game calibration number, the
// CLV scoreboard, and a paper-bet action -- all UNITS / probability only, no $.
// GameView reads the query string, so the static export emits the Suspense fallback:
// it names the game and the capture date for readers without JavaScript.
export default async function GamePage({
  params,
}: {
  params: { sport: string; gameId: string };
}) {
  const g = slateGame(params.sport, params.gameId);
  const matchup = g?.home && g?.away ? `${g.away} @ ${g.home}` : null;
  const capturedAt = isSnapshotMode ? (await readManifest())?.generated_at?.slice(0, 10) ?? null : null;
  const row = capturedAt ? loadBoard(params.sport).rows.find((r) => r.id === params.gameId && r.model.home !== null) : undefined;
  const chances = row ? ([[row.home, row.model.home], ["draw", row.model.draw], [row.away, row.model.away]] as const)
    .flatMap(([name, p]) => (p === null ? [] : [`${name} ${fmtPct(p, false)}`])).join(", ") : null;
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-6xl flex-col gap-1 p-6">
          <h1 className="text-lg font-semibold tracking-tight">{matchup ?? humanizeMatchup(params.gameId)}</h1>
          <p className="text-xs text-muted-foreground">
            {capturedAt ? `Archived on ${capturedAt} and not updated. ` : ""}Loading the forecast and market prices.
          </p>
          {chances ? (
            <p className="text-sm text-foreground">
              The model&apos;s chances before the start: {chances}. {row?.shared ? "Another game has the same numbers, so read them as no information. " : ""}Paper
              only: nothing was traded on this game.
            </p>
          ) : null}
        </div>
      }
    >
      <GameView sport={params.sport} gameId={params.gameId} matchup={matchup} capturedAt={capturedAt} closeNote={closeNote(params.sport)} />
    </Suspense>
  );
}
