// BoardTables.tsx -- "The whole board as tables" on /games/: every archived game, sport by
// sport, model beside market, readable without JavaScript. Server only: import by path.
// Every number comes from webapp/public/demo-data/api_predict_<sport>.json.

import { fmtPct } from "@/lib/utils";
import { loadBoard, type BoardRow, type SportBoard } from "./boardTables.server";
import { DRAW_GAP_NOTE } from "./drawGap";
import "@/components/depth/rows.css";

const pct = (v: number | null) => (v === null ? "--" : fmtPct(v, false));
const isSoccer = (b: SportBoard) => b.sport.startsWith("soccer");
/** Tennis has no home side: the file calls the second player "home". */
const sideWord = (sport: string) => (sport === "tennis" ? "second player" : "home");

/** One game on a 0 to 100 line: a round mark for the model, a square one for the market. */
function HomeLine({ row, side }: { row: BoardRow; side: string }) {
  if (row.shared) return <span className="whitespace-normal font-sans text-muted-foreground">same numbers as another game: no information</span>;
  if (row.model.home === null) return <>--</>;
  const words = `${side} win chance: model ${pct(row.model.home)}${row.market === null ? "" : `, market ${pct(row.market)}`}`;
  return (
    <span role="img" aria-label={words} className="relative block h-4 w-full max-w-xs border-x md:w-24 xl:w-40 border-border">
      <span className="absolute inset-x-0 top-1/2 border-t border-border" />
      <span className="absolute inset-y-0 left-1/2 border-l border-dashed border-border" />
      {row.market === null ? null : (
        <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 bg-s-market" style={{ left: `${row.market * 100}%` }} />
      )}
      <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-s-model" style={{ left: `${row.model.home * 100}%` }} />
    </span>
  );
}

function BoardTable({ board, label }: { board: SportBoard; label: string }) {
  const side = sideWord(board.sport);
  const soccer = isSoccer(board);
  const head = soccer
    ? ["game (away @ home)", "start", "model: home", "model: draw", "model: away", "market"]
    : [board.sport === "tennis" ? "match" : "game (away @ home)", "start", `model: ${side} wins`, `market: ${side} wins`, "price from", "0 to 100%"];
  return (
    <div role="region" aria-label={`${label} board table`} tabIndex={0} className="relative overflow-x-auto">
      <table className="rows-stack w-full font-data text-xs">
        <thead>
          <tr className="border-b border-border text-left align-bottom text-muted-foreground">
            {head.map((h) => <th key={h} scope="col" className="px-3 py-1.5 font-normal">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {board.rows.map((r) => (
            <tr key={r.id} className="border-b border-border/50">
              <th scope="row" className="min-w-48 px-3 py-1.5 text-left font-sans text-sm font-medium text-foreground">
                {r.away} {board.sport === "tennis" ? "v" : "@"} {r.home}
              </th>
              <td data-label={head[1]} data-wide className="whitespace-nowrap px-3 py-1.5 text-muted-foreground">{r.start}</td>
              <td data-label={head[2]} className="tabular px-3 py-1.5 text-right">{pct(r.model.home)}</td>
              {soccer ? (
                <>
                  <td data-label={head[3]} className="tabular px-3 py-1.5 text-right">{pct(r.model.draw)}</td>
                  <td data-label={head[4]} className="tabular px-3 py-1.5 text-right">{pct(r.model.away)}</td>
                  <td data-label={head[5]} data-wide className="px-3 py-1.5 font-sans text-muted-foreground">
                    {r.market === null ? DRAW_GAP_NOTE : pct(r.market)}{r.shared ? "; model numbers same as another game: no information" : ""}
                  </td>
                </>
              ) : (
                <>
                  <td data-label={head[3]} className="tabular px-3 py-1.5 text-right">{pct(r.market)}</td>
                  <td data-label={head[4]} className="px-3 py-1.5 text-muted-foreground">{r.book ?? "no price recorded"}</td>
                  <td data-label={head[5]} className="px-3 py-1.5"><HomeLine row={r} side={side} /></td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function summary(b: SportBoard): string {
  const parts = [`${b.rows.length} ${b.rows.length === 1 ? "game" : "games"}, captured ${b.captured ?? "on a date the file does not state"}.`];
  const same = b.rows.filter((r) => r.shared).length;
  if (same) parts.push(`${same} carry the same model numbers as another game, so they say nothing about the matchup.`);
  if (b.medianGapPoints !== null) {
    parts.push(`On the ${b.compared} games where the two can be set side by side, the middle distance between model and market is ${b.medianGapPoints.toFixed(1)} percentage points.`);
  } else if (isSoccer(b)) {
    parts.push("No game can be set against the market: the source had no price for a draw.");
  }
  if (b.withheld) parts.push(`${b.withheld} more games are left out because the snapshot lists their teams the wrong way round.`);
  return parts.join(" ");
}

export function BoardTables({ sports }: { sports: ReadonlyArray<{ sport: string; label: string }> }) {
  return (
    <section id="board-tables" aria-labelledby="board-tables-title" className="scroll-mt-28 border border-border bg-card">
      <div className="border-b border-border px-3 py-3">
        <h2 id="board-tables-title" className="text-sm font-semibold text-foreground">The whole board as tables, sport by sport</h2>
        <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground">
          Each row is one archived game: the model&apos;s chance before the start beside the market&apos;s, with the
          bookmaker&apos;s margin taken out. The market number is the first price listed for that game, recorded early;
          it is not the closing price. A wide distance is a disagreement, not a reason to pick a side, and final
          scores are not in the snapshot, so nothing here says who was right.
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span><span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-s-model" />round: model</span>
          <span><span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 bg-s-market" />square: market</span>
          <span>dashed line: 50%</span>
        </p>
      </div>
      {sports.map(({ sport, label }) => {
        const board = loadBoard(sport);
        return (
          <div key={sport} data-testid={`board-table-${sport}`} className="border-b border-border last:border-0">
            <h3 className="px-3 pt-3 text-xs font-semibold text-foreground">{label}</h3>
            <p className="px-3 py-1.5 text-xs leading-relaxed text-muted-foreground">
              {board.rows.length ? summary(board) : `No games. ${board.note}`}
            </p>
            {board.rows.length ? <BoardTable board={board} label={label} /> : null}
          </div>
        );
      })}
    </section>
  );
}
