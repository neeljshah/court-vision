// app/receipts/page.tsx -- public Receipts / Scoreboard page.
//
// Static export: the RunPod pod that produced live forward measurements was
// stopped 2026-07-20, so a "yesterday's predictions" live feed is honestly
// unavailable right now. This renders the same rows as RECEIPTS.md (repo
// root) from a build-time JSON snapshot -- read straight off disk here (no
// client fetch, no live claim). Regenerate the snapshot with:
//   python -m scripts.platformkit.receipts.build_receipts --json
//
// Honesty rails: calibration/sharpness only, never $/ROI/edge; verdicts
// include losses (MARKET_SHARPER_PROVISIONAL, UNDERPOWERED) unfiltered.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/api";
import { Panel, PanelHead, Num } from "@/components/ui/terminal";
import { OnThisPage } from "@/components/depth/OnThisPage";
import { IntervalChart } from "./IntervalChart";
import "@/components/depth/rows.css";
import { githubDoc } from "@/components/shell/nav";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { DELTA_HEADER, CELL_FLOOR, FAILED_CORPUS, checkpointWords, modelMinusMarketCell, underFloor, verdictCounts, verdictWords } from "./ledger";

export const metadata: Metadata = pageMeta("/receipts/", {
  title: "Receipts: every scored comparison",
  description:
    "The calibration receipts ledger: model vs. market sharpness per sport/market, " +
    "as measured, losses included. No dollar edge claimed.",
});

type ReceiptRow = {
  sport_market: string;
  checkpoint: string;
  model: string;
  market: string;
  delta_ci: string;
  n: number | string;
  verdict: string;
  src: string;
};

type ReceiptsJson = {
  generated_at: string;
  batch_date: string;
  batch_hash: string;
  rows: ReceiptRow[];
  skipped: string[];
  honest_rejects: { count: number; as_of: string; source: string };
};

// ponytail: read the checked-in snapshot straight off disk at build time --
// this page is part of a static export, so there is no server to hit later.
function loadReceipts(): ReceiptsJson | null {
  try {
    const raw = readFileSync(join(process.cwd(), "public/receipts.json"), "utf-8");
    return JSON.parse(raw) as ReceiptsJson;
  } catch {
    return null;
  }
}

// Verdict -> ink. Honesty is the feature: losses (MARKET_SHARPER*) render
// red, not hidden or softened; UNDERPOWERED (most rows) is neutral amber,
// not green -- an underpowered result is not a win.
// A MODEL_SHARPER read under the cell floor, or a provisional one, is neutral, not green.
function verdictClass(verdict: string, n: number | string): string {
  if (underFloor(verdict, n)) return "text-stale";
  if (verdict === "MODEL_SHARPER_PROVISIONAL") return "text-muted-foreground";
  if (verdict.startsWith("MODEL_SHARPER")) return "text-up";
  if (verdict.startsWith("MARKET_SHARPER")) return "text-down";
  if (verdict === "UNDERPOWERED") return "text-stale";
  return "text-muted-foreground";
}

export default function ReceiptsPage() {
  const data = loadReceipts();

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header>
        <p className="microlabel">receipts / scoreboard</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
          {PRODUCT_NAME} receipts
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-foreground">
          An archive from July 2026, not updated since: how my forecasts scored against the market price on past
          games, losses included. These are scores, not picks, and nothing was traded.
        </p>
        {data ? (
          <p className="mt-2 text-sm leading-relaxed text-foreground" data-testid="receipt-counts">
            {data.rows.length} rows in all. {verdictCounts(data.rows).map(([w, n]) => `${n} ${n === 1 ? "row" : "rows"}: ${w}`).join("; ")}.
          </p>
        ) : null}
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Brier and CRPS are error scores: lower is better, and 0 would mean no error. Each row is one
          scored comparison between a forecast and the market price, with the file it was read from. All rows look back at past games.
          MODEL_SHARPER_PROVISIONAL marks a small-sample diagnostic, not a result against the
          market; in the MLB in-game rows the market price can be up to 10 minutes old.
          The MLB and soccer in-game rows use {FAILED_CORPUS}. No return
          or profit is claimed. The difference column is model minus market;
          RECEIPTS.md stores it as market minus model, so its signs are reversed. Full history:{" "}
          <a className="font-data text-foreground underline" href={githubDoc("RECEIPTS.md")}>RECEIPTS.md</a> in the repo
          root.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          The forward paper series that started 2026-10-06 is a separate record, on{" "}
          <Link className="underline" href="/desk/">the desk page</Link>.
        </p>
      </header>

      {!data ? (
        <Panel className="p-6 text-center text-sm text-muted-foreground">
          receipts.json unavailable -- run{" "}
          <code className="font-data">
            python -m scripts.platformkit.receipts.build_receipts --json
          </code>{" "}
          to regenerate.
        </Panel>
      ) : (
        <>
          <OnThisPage links={[["receipts-chart", "Every comparison as a chart"], ["receipts-batch", "Batch and rejected ideas"], ["receipts-ledger", "The ledger table"]]} />
          <div id="receipts-chart" className="scroll-mt-28">
            <Panel>
              <PanelHead title="every comparison as a chart" asOf={data.generated_at} />
              <IntervalChart rows={data.rows} />
            </Panel>
          </div>
          <div id="receipts-batch" className="grid scroll-mt-28 grid-cols-1 gap-4 sm:grid-cols-2">
            <Panel>
              <PanelHead title="batch" asOf={data.generated_at} />
              <div className="p-3">
                <div className="text-lg font-semibold text-foreground">
                  {data.batch_date}
                </div>
                <div className="mt-1 font-data text-[11px] text-faint">
                  batch {data.batch_hash}
                </div>
              </div>
            </Panel>
            <Panel>
              <PanelHead title="honest rejects" asOf={data.honest_rejects.as_of} />
              <div className="p-3">
                <div className="text-lg font-semibold text-foreground">
                  <Num>{data.honest_rejects.count}</Num> recorded REJECT/DEFER verdicts
                </div>
                <div className="mt-1 font-data text-[11px] text-faint">
                  source: {data.honest_rejects.source}
                </div>
              </div>
            </Panel>
          </div>

          <Panel>
            <span id="receipts-ledger" className="block scroll-mt-28" />
            <PanelHead title="calibration ledger" asOf={data.generated_at} />
            <div role="region" aria-label="Calibration ledger" tabIndex={0} className="relative overflow-x-auto">
              <table className="rows-stack w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="microlabel px-2 py-1.5">sport and moment</th>
                    <th scope="col" className="microlabel px-2 py-1.5">model</th>
                    <th scope="col" className="microlabel px-2 py-1.5">market</th>
                    <th scope="col" className="microlabel min-w-[12rem] px-2 py-1.5">{DELTA_HEADER}</th>
                    <th scope="col" className="microlabel px-2 py-1.5 text-right">n</th>
                    <th scope="col" className="microlabel px-2 py-1.5">verdict</th>
                    <th scope="col" className="microlabel px-2 py-1.5">source</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r, i) => (
                    <tr key={i} className="border-b border-border align-top hover:bg-surface-2">
                      <td className="px-2 py-1.5">
                        <Link
                          href={`/receipts/${i}`}
                          className="text-primary underline decoration-dotted underline-offset-2 hover:no-underline"
                        >
                          {r.sport_market}<span className="sr-only">{" at " + checkpointWords(r.checkpoint)}</span>
                        </Link>
                        <span className="block text-xs text-muted-foreground" title={r.checkpoint}>{checkpointWords(r.checkpoint)}</span>
                      </td>
                      <td data-label="model" className="px-2 py-1.5 font-data text-xs">{r.model}</td>
                      <td data-label="market" className="px-2 py-1.5 font-data text-xs">{r.market}</td>
                      <td data-label={DELTA_HEADER} data-wide className="whitespace-nowrap px-2 py-1.5 font-data text-xs" data-role="delta">{modelMinusMarketCell(r.delta_ci)}</td>
                      <td data-label="n (games)" className="px-2 py-1.5 text-right text-xs">
                        <Num>{r.n}</Num>
                      </td>
                      <td data-label="verdict" data-wide className={`px-2 py-1.5 font-mono text-[11px] font-bold [overflow-wrap:anywhere] ${verdictClass(r.verdict, r.n)}`}>
                        {underFloor(r.verdict, r.n) ? (
                          <span data-role="qualifier" title={r.verdict}>cannot tell (n below the {CELL_FLOOR}-game floor)</span>
                        ) : <>{r.verdict}<span className="block font-sans text-xs font-normal text-muted-foreground">{verdictWords(r.verdict, r.n)}</span></>}
                      </td>
                      <td data-label="source file" data-wide className="px-2 py-1.5 font-data text-[11px] text-faint [overflow-wrap:anywhere]"><a className="underline" title={r.src} href={githubDoc(r.src)}>{r.src.split("/").pop()}</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.skipped.length > 0 && (
              <div className="border-t border-border px-3 py-2 text-[11px] text-faint">
                Skipped inputs (not found or unreadable, no row emitted): {data.skipped.join("; ")}
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
