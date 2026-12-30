// PaperSummary.tsx -- the paper record in four plain lines at the top of /desk/: nights,
// fills, settled fills and the verdict. Every count is read from the published ledger and
// the night's scoreboard. Server component. PAPER ONLY: counts, never a sum.

import type { Desk } from "@/lib/desk.server";
import { FIGURES } from "@/lib/figures";
import { groupScoreboard, sportSummary } from "./ScoreboardCompact";
import type { LedgerNight } from "./paperLedger.server";

const FLOOR = FIGURES.forward_cell_floor_games.value;

export function PaperSummary({ ledger, sb }: { ledger: LedgerNight[] | null; sb: Desk["scoreboard"] }) {
  if (!ledger?.length) {
    return <p className="px-3 py-2 text-xs text-stale">The published paper ledger could not be read when this page was built, so no totals are shown.</p>;
  }
  const sum = (k: "fills" | "settled" | "unsettled") => ledger.reduce((a, n) => a + n[k], 0);
  const cells = sb ? sportSummary(groupScoreboard(sb)) : [];
  const most = Math.max(0, ...cells.map((c) => c.games));
  const enough = cells.some((c) => c.verdict !== "INSUFFICIENT");
  const rows: [string, string][] = [
    ["Nights in the paper ledger", `${ledger.length}, from ${ledger[0].date} to ${ledger[ledger.length - 1].date}`],
    ["Simulated fills", `${sum("fills")} (quotes the recorded trades would have filled; nothing was bought)`],
    ["Fills with a known outcome", `${sum("settled")}; the other ${sum("unsettled")} had none when their night was written`],
  ];
  if (sb) {
    rows.push(["Verdict on the model", enough
      ? "see the scoreboard below"
      : `not enough to judge (INSUFFICIENT): a verdict needs ${FLOOR} games in a cell, and the newest scored night, ${sb.date}, has at most ${most} with a scored outcome`]);
  }
  return (
    <dl data-testid="paper-summary">
      {rows.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-0.5 border-b border-border/50 px-3 py-2 last:border-0 sm:flex-row sm:gap-3">
          <dt className="text-xs text-muted-foreground sm:w-56 sm:shrink-0">{k}</dt>
          <dd className="text-sm text-foreground">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
