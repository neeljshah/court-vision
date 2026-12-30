// Games (/games) -- per-sport SLATE of game CARDS.
//
// Each card = one matchup + the ONE coherent prediction (probability) + a few
// key markets + a best-bet chip (UNITS + tier, or an honest NO BET). Clicking a
// card opens the full per-game view at /games/[sport]/[gameId].
//
// HONESTY RAILS: UNITS / probability only -- NO $ anywhere. edge_claimed is
// false; vs_close is UNPROVEN. An offseason / unavailable sport shows an honest
// empty state, NEVER a fabricated slate. Paper mode only. Local only.

import Link from "next/link";
import { SlateCards } from "./SlateCards";
import { GAME_SPORTS, sportLabel } from "./card-utils";
import { OnThisPage } from "@/components/depth/OnThisPage";
import { BoardTables } from "@/components/games_depth/BoardTables";
import { CardLegend } from "@/components/games_depth/CardLegend";
import { SportVerdicts } from "@/components/games_depth/SportVerdicts";
import { HONEST_DISCLAIMER } from "@/lib/api";
import { isSnapshotMode } from "@/lib/fetchHonest";
import { readManifest } from "@/lib/manifest.server";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

const DESCRIPTION = "pregame probabilities and the market surface per game. Paper units only.";

/** The day the published board was captured (demo-data manifest); null on a live build. */
async function capturedDay(): Promise<string | null> {
  return isSnapshotMode ? (await readManifest())?.generated_at?.slice(0, 10) ?? "unknown date" : null;
}

export async function generateMetadata(): Promise<Metadata> {
  const captured = await capturedDay();
  return pageMeta("/games/", {
    title: "Games",
    description: `${captured ? `Archived board captured ${captured}` : "Games"}: ${DESCRIPTION}`,
  });
}

export default async function GamesPage() {
  const manifest = await readManifest();
  const captured = await capturedDay();
  const sports = GAME_SPORTS.map((s) => ({ sport: s, label: sportLabel(s) }));
  const publishedGames = isSnapshotMode ? manifest?.games ?? [] : undefined;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold tracking-tight">
          Games <span className="font-data text-xs text-warning">PAPER ONLY</span>{" "}
          <span className="font-data text-sm text-muted-foreground">
            {captured ? `snapshot of ${captured}, not live` : "today's slate"}
          </span>
        </h1>
        <Link
          href="/desk/"
          className="border border-border bg-surface-1 px-3 py-1.5 font-data text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          Desk &rarr;
        </Link>
      </header>

      {captured ? (
        <p role="note" className="border border-stale/50 bg-card px-3 py-2 text-sm leading-relaxed text-muted-foreground">
          Archived snapshot. This board was captured on {captured} and is not updated. The games are
          over. It shows how the forecast pages look; it is not a set of current picks. Paper only: no
          order was placed on any of them.
        </p>
      ) : null}

      {captured ? (
        <OnThisPage links={[["sport-verdicts", "How good are these forecasts"], ["board-cards", "Game cards"], ["board-tables", "Every game in tables"]]} />
      ) : null}
      <SportVerdicts sports={sports} />
      {captured ? <CardLegend /> : null}

      <div id="board-cards" className="scroll-mt-28">
        <SlateCards publishedGames={publishedGames} slateAsOf={manifest?.generated_at ?? null} />
      </div>
      {captured ? <BoardTables sports={sports} /> : null}

      <footer className="mt-4 text-center font-data text-[11px] text-faint">
        {HONEST_DISCLAIMER}
      </footer>
    </div>
  );
}
