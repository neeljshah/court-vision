// PaperBySport.tsx -- the listed paper fills added up per sport on /paper-trading/. Counts and
// contracts only, from the same trail rows the page lists (api_paper_trail_limit_400.json).

import type { PaperTrailRow } from "@/lib/p5api";
import "@/components/depth/rows.css";

export type SportCount = { sport: string; games: number; fills: number; right: number; wrong: number; none: number; contracts: number };

export function countBySport(rows: ReadonlyArray<PaperTrailRow>): SportCount[] {
  return [...new Set(rows.map((r) => r.sport))].map((sport) => {
    const own = rows.filter((r) => r.sport === sport);
    const right = own.filter((r) => r.graded && r.outcome === "win").length;
    const wrong = own.filter((r) => r.graded && r.outcome === "loss").length;
    return {
      sport, games: new Set(own.map((r) => r.game_id)).size, fills: own.length, right, wrong,
      none: own.length - right - wrong, contracts: own.reduce((a, r) => a + (r.stake_units ?? 0), 0),
    };
  }).sort((a, b) => b.fills - a.fills);
}

export function PaperBySport({ rows }: { rows: ReadonlyArray<PaperTrailRow> }) {
  const sports = countBySport(rows);
  if (!sports.length) return null;
  const head = ["sport", "games", "fills", "side came true", "side did not", "no outcome yet", "contracts"];
  return (
    <div data-testid="paper-by-sport">
      <div role="region" aria-label="Listed fills per sport" tabIndex={0} className="relative overflow-x-auto">
        <table className="rows-stack w-full font-data text-xs">
          <thead>
            <tr className="whitespace-nowrap border-b border-border text-muted-foreground">
              {head.map((h, i) => <th key={h} scope="col" className={`px-3 py-1.5 font-normal ${i ? "text-right" : "text-left"}`}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {sports.map((s) => (
              <tr key={s.sport} className="border-b border-border/50">
                <th scope="row" className="px-3 py-1.5 text-left font-normal text-foreground">{s.sport.toUpperCase()}</th>
                {[s.games, s.fills, s.right, s.wrong, s.none, s.contracts.toFixed(2)].map((v, i) => (
                  <td key={head[i + 1]} data-label={head[i + 1]} className="tabular px-3 py-1.5 text-right">{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="max-w-3xl px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The {rows.length} fills listed on this page, by sport. Many fills come from the same game, so they are not
        separate tests, and a cheap side is expected to lose more often than a dear one: how often a side came true
        says nothing about the model without the price beside it.
      </p>
    </div>
  );
}
