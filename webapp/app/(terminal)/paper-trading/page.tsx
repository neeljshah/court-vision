// /paper-trading -- server entry. Reads the baked demo feeds at build time
// (paperTrading.server) and seeds the client page with them, so the exported HTML
// already carries the ledger as-of date and the counts; the client's first poll
// and polling are unchanged. Snapshot builds only: a live API build never shows the
// baked ledger as its record. Without baked files the client loads as before.
// The route title lives in layout.tsx. PAPER ONLY copy is in the client page.

import PaperTradingPageClient from "./PaperTradingPageClient";
import { isSnapshotMode } from "@/lib/fetchHonest";
import { loadBakedPaperPayload } from "./paperTrading.server";
import { loadPaperLedger } from "@/components/desk/paperLedger.server";
import { LedgerNightsChart } from "@/components/desk/NightCharts";
import { PaperBySport } from "@/components/paper/PaperBySport";
import { OnThisPage } from "@/components/depth/OnThisPage";
import { Panel, PanelHead } from "@/components/ui/terminal";

export default function PaperTradingPage() {
  const initial = isSnapshotMode ? loadBakedPaperPayload() : undefined;
  const ledger = isSnapshotMode ? loadPaperLedger() : null;
  const rows = initial?.trail?.trail ?? [];
  const lastListed = (initial?.trail as { last_night?: string } | null | undefined)?.last_night ?? null;
  const links: [string, string][] = [["settled-book", "Settled fills"], ["open-positions", "Open fills"]];
  if (rows.length) links.unshift(["by-sport", "Fills by sport"]);
  if (ledger?.length) links.unshift(["by-night", "Fills, night by night"]);
  return <PaperTradingPageClient initial={initial} ledger={ledger} record={<>
    <div className="mb-5 flex flex-col gap-5">
      <OnThisPage links={links} />
      {ledger?.length ? (
        <Panel>
          <span id="by-night" className="-mb-px block h-px scroll-mt-28" />
          <PanelHead title="Simulated fills, night by night" asOf={ledger[ledger.length - 1].date} />
          <LedgerNightsChart ledger={ledger} />
          {lastListed ? <p className="px-3 pb-3 text-xs text-muted-foreground">The lists below stop at the night of {lastListed}; the chart also counts the ledger nights after it.</p> : null}
        </Panel>
      ) : null}
      {rows.length ? (
        <Panel>
          <span id="by-sport" className="-mb-px block h-px scroll-mt-28" />
          <PanelHead title="Listed fills, by sport" asOf={lastListed} />
          <PaperBySport rows={rows} />
        </Panel>
      ) : null}
    </div>
    <span id="settled-book" className="block scroll-mt-28" />
  </>} />;
}
