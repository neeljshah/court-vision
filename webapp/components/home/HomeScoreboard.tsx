// HomeScoreboard -- below the fold: the cross-sport in-game scoreboard (paired model minus
// market, 95% CI, verdict), largest n first so small-sample rows (the n = 55 CRPS row)
// never sit above larger-n ones (P2.3). Verdict pills are neutral (P4.7). Read verbatim
// from webapp/public/data/showcase/cross_sport_scoreboard.json.
import Link from "next/link";
import { Panel, PanelHead } from "@/components/ui/terminal";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import { DeltaBars } from "@/components/charts/DeltaBars";
import { modelMinusMarket, DELTA_LEGEND } from "@/lib/scoreboardDelta";
import { blobUrl } from "@/components/evidence";
import { FIGURES } from "@/lib/figures";

export type ScoreRow = {
  sport: string; market: string; checkpoint: string; n: number;
  paired_delta_mean: number; paired_delta_95ci: [number, number]; verdict: string; source: string;
};
export type Scoreboard = { generated_at: string; n_rows: number; rows: ScoreRow[] };

const fmt = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(4);
export const SMALL_SAMPLE_NOTE =
  "small-sample retrospective diagnostic (n under 60 games); not a claim about the market";

/** Stable sort by n, largest first (evidence weight, not flattery). */
export const byEvidenceWeight = (rows: ScoreRow[]) => [...rows].sort((a, b) => b.n - a.n);

const SPORT: Record<string, string> = {
  nba: "NBA", mlb_ingame: "MLB", mlb_pregame: "MLB", soccer_intl: "International soccer",
};
const WHAT: Record<string, string> = { home_margin: "home margin", total_runs: "total runs", home_win_prob: "home win" };
const WHEN: Record<string, string> = { end_q1: "end of Q1", end_q3: "end of Q3", q4_under5: "Q4, under 5 minutes" };

/** Plain words shown before each verdict code; an unknown code is shown alone. */
export const PLAIN_VERDICT: Record<string, string> = {
  UNDERPOWERED: "Cannot tell: sample too small",
  MARKET_SHARPER_PROVISIONAL: "Market scored better, on one data set",
  MODEL_SHARPER_PROVISIONAL: "Model scored better, too few games to count",
};

export const sportName = (raw: string) => SPORT[raw] ?? raw;

/** "total_runs|end_inning_7" -> "Total runs, end of inning 7"; an unknown key stays as it is. */
export function checkpointName(raw: string): string {
  const parts = raw.split("|");
  const when = parts.pop() ?? raw;
  const text = [
    ...parts.map((p) => WHAT[p] ?? p),
    WHEN[when] ?? when.replace(/^end_inning_(\d+)$/, "end of inning $1").replace(/^minute_(\d+)$/, "minute $1"),
  ].join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function HomeScoreboard({ board }: { board: Scoreboard | null }) {
  if (!board) return <p className="mt-6 text-sm text-stale">Scoreboard artifact not staged on this clone.</p>;
  const asOf = board.generated_at;
  const day = asOf.slice(0, 10);
  const rows = byEvidenceWeight(board.rows);
  const count = (prefix: string) => rows.filter((r) => r.verdict.startsWith(prefix)).length;
  return (
    <section aria-labelledby="scoreboard-h" className="mt-10">
      <h2 id="scoreboard-h" className="scroll-mt-20 microlabel">In-game scoreboard: model minus market</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground" data-testid="scoreboard-reading">
        How to read it: {count("UNDERPOWERED")} of {rows.length} rows have too few games for a verdict,{" "}
        {count("MARKET_SHARPER")} favours the market, and {count("MODEL_SHARPER")} favour the model on small
        samples that I do not treat as a result. The separate live-price test under the table found the model behind the market on MLB.
      </p>
      <Panel className="mt-2">
        <PanelHead title="paired Brier / CRPS difference, 95% CI, verdict (lower is better)" asOf={day} />
        <div role="region" aria-label="In-game scoreboard table" tabIndex={0} className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          {/* whitespace-nowrap and overflow-wrap normal once, on the table: a number never breaks inside.
              The word columns opt back out (whitespace-normal), so the interval drawing keeps its full
              width instead of being the one part that shrinks. Under 1200px stack-table
              (globals.css) stacks each row; the explicit roles keep the semantics display: grid drops. */}
          <table role="table" className="stack-table w-full border-collapse whitespace-nowrap text-[13.5px] [overflow-wrap:normal]">
            <thead>
              <tr className="text-left">
                <th scope="col" className="microlabel px-3 py-2">sport</th>
                <th scope="col" className="microlabel px-3 py-2">market</th>
                <th scope="col" className="microlabel px-3 py-2">checkpoint</th>
                <th scope="col" className="microlabel px-3 py-2 text-right">n</th>
                <th scope="col" className="microlabel px-3 py-2">model &minus; market</th>
                <th scope="col" className="microlabel px-3 py-2 text-right">95% CI</th>
                <th scope="col" className="microlabel px-3 py-2">verdict</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.map((r) => {
                const d = modelMinusMarket(r.paired_delta_mean, r.paired_delta_95ci);
                const small = r.verdict.startsWith("MODEL_SHARPER");
                return (
                  <tr key={`${r.sport}|${r.checkpoint}`} role="row" className="border-t border-border hover:bg-surface-2">
                    <td role="cell" className="whitespace-normal px-3 py-2" title={r.sport}>{sportName(r.sport)}</td>
                    <td role="cell" className="px-3 py-2">{r.market.replace("total_runs", "total runs")}</td>
                    <td role="cell" className="whitespace-normal px-3 py-2 text-xs" title={r.checkpoint}>{checkpointName(r.checkpoint)}</td>
                    <td role="cell" data-prefix="n =" className="px-3 py-2 text-right font-data tabular">{r.n}</td>
                    <td role="cell" data-wide data-label="model &minus; market" className="px-3 py-2">
                      {d ? (
                        <div className="flex items-center gap-2">
                          <span className="flex w-[132px] shrink-0"><DeltaBars delta={d.delta} ci={d.ci} verdict={r.verdict} /></span>
                          <span className="whitespace-nowrap font-data tabular text-foreground">{fmt(d.delta)}</span>
                          <ReceiptChip sourceArtifact={r.source} asOf={asOf} verified="edge_claimed:false"
                            verdict={r.verdict} n={r.n} ci={d.ci} />
                        </div>
                      ) : (
                        <span className="text-xs text-stale">delta not finite in the artifact; not shown</span>
                      )}
                    </td>
                    <td role="cell" data-label="95% CI" className="px-3 py-2 text-right font-data tabular text-muted-foreground">
                      {d ? <span className="whitespace-nowrap">{`[${fmt(d.ci[0])}, ${fmt(d.ci[1])}]`}</span> : "-"}
                    </td>
                    <td role="cell" data-wide className="whitespace-normal px-3 py-2">
                      {PLAIN_VERDICT[r.verdict] && <div className="text-foreground">{PLAIN_VERDICT[r.verdict]}</div>}
                      <span className="inline-block border border-border px-1.5 py-px font-data text-xs text-foreground">
                        {r.verdict}
                      </span>
                      {small && <div className="mt-0.5 whitespace-normal text-xs text-muted-foreground">{SMALL_SAMPLE_NOTE}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground" data-testid="delta-legend">
          {DELTA_LEGEND} (lower CRPS is better too). CRPS scores a full range of outcomes the way Brier scores a
          probability. UNDERPOWERED: too few games for a verdict. MARKET_SHARPER_PROVISIONAL: the market was more
          accurate, on one data set. TRAILS_CLOSE, above: the closing price was more accurate.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2">
          <span className="microlabel">
            {board.n_rows} rows, sorted by n. Losses and underpowered rows are shown, not filtered.
          </span>
          <Link href="/receipts/" className="microlabel text-primary hover:underline">full receipts ledger</Link>
        </div>
      </Panel>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground" data-testid="live-price-test">
        A separate test on paired live prices ({FIGURES.mlb_ingame_vs_kalshi_mid.as_of}) found the in-game model behind the market on win
        probability: MLB, {FIGURES.mlb_ingame_vs_kalshi_mid.n} games, and soccer, {FIGURES.soccer_ingame_vs_kalshi_mid.n} games.
        Those games later failed my own data-matching (join-integrity) check;
        the revised MLB run gives the same verdict. The soccer verdict has not been re-established.{" "}
        <a href={blobUrl("docs/evidence/ingame/GATE_A0_2026-09-14.md")} className="text-foreground underline underline-offset-2">Read the test record</a>.
      </p>
    </section>
  );
}
