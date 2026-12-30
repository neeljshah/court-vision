// PaperRecordNotes.tsx -- the fixed copy blocks of /paper-trading (Paper record):
// what the book is, the paper-only banner (re-exported), the units convention, and the boxed
// retired July 2026 model snapshot. Split from page.tsx for the 300-line rail.

import Link from "next/link";
import type { ReactNode } from "react";
import { ReceiptChip } from "@/components/evidence";
import type { LedgerNight } from "@/components/desk/paperLedger.server";

export const LEDGER_SRC = "docs/evidence/forward/paper_result/LEDGER.jsonl";

const names = (nights: LedgerNight[]) => nights.map((n) => n.date).join(", ");

/** What the book is, then its counts: dates come from the trail export and the published ledger, never the viewer clock. */
export function PaperRecordIntro({ asOf, lastNight, listed = 0, ledger = null }: {
  asOf: string | null; lastNight: string | null; listed?: number; ledger?: LedgerNight[] | null;
}) {
  const shown = lastNight ? (ledger ?? []).filter((n) => n.date <= lastNight) : [];
  const later = lastNight ? (ledger ?? []).filter((n) => n.date > lastNight) : [];
  return (
    <div data-testid="paper-record-intro" className="max-w-3xl">
    <p className="mt-2 text-sm leading-relaxed text-foreground">
      Simulated fills, not real trades: my paper quotes replayed against recorded Kalshi prices. No order was
      sent. This is an archive that ends with the night of {lastNight ?? "(not stated)"}, and it is too small to judge the model.
    </p>
    <p className="mt-2 text-[12px] text-muted-foreground">
      {listed ? `This page lists ${listed} fills${shown.length ? ` from ${shown.length} ledger nights (${names(shown)})` : ""}. ` : ""}
      {later.length ? `The ledger file has since gained ${names(later)} (${later.reduce((a, n) => a + n.fills, 0)} more fills, not listed here). ` : ""}
      Nights before 2026-10-06 come before the series whose schedules were written before the games. Counts,
      contracts and probabilities only; stake_units = contracts per fill. This is not an execution-quality
      result, not a money result, and not a verdict on the model.{" "}
      <span className="font-data text-foreground">
        Fills through night {lastNight ?? "not stated"}; ledger as of {asOf ? asOf.slice(0, 10) : "not stated"}.
      </span>{" "}
      <ReceiptChip source={LEDGER_SRC} asOf={asOf} status="descriptive_only" />{" "}
      Nights, coverage and the scoreboard are on the <Link href="/desk/" className="underline">desk record</Link>.
    </p>
    </div>
  );
}

// The banner itself lives in components/paper/PaperOnlyBanner so /paper/<fill>/ shows the same one.
export { PaperOnlyBanner } from "@/components/paper/PaperOnlyBanner";

export function UnitsClarifier() {
  return (
    <div
      data-testid="unit-convention-clarifier"
      className="mb-5 rounded-lg border border-border bg-bg-subtle/60 px-4 py-2.5 text-[12px] text-muted-foreground"
    >
      <span className="font-semibold text-foreground">Units convention:</span>{" "}
      Stakes are in <span className="font-mono font-semibold">UNITS</span>, not dollars. In the forward record a
      unit is one contract. Older rows used quarter-Kelly sizing, so a stake there can exceed 1.0u. No return
      figure is shown on this page. The raw receipts also hold simulated settlement sums in cents, labelled
      there &quot;paper result, not a verdict&quot;. No closing-line reading exists as of 2026-10-19 (evidence packet section 5).
    </div>
  );
}

/** The July 2026 panels: kept only inside this labelled box, below the real record. */
export function JulySnapshotBox({ children }: { children?: ReactNode }) {
  return (
    <section
      data-testid="july-snapshot-box"
      aria-label="July 2026 model snapshot, simulated units"
      className="mb-5 mt-6 rounded-lg border border-dashed border-border p-3"
    >
      <h2 className="mb-1 text-[12px] font-semibold uppercase tracking-widest text-muted-foreground">
        July 2026 model snapshot, simulated units (retired)
      </h2>
      <p className="mb-3 text-[12px] text-faint">
        The unit balance, closing-line and bankroll panels came from the July 2026 model snapshot (as of
        2026-07-16). This page no longer shows them: the forward record is a count ledger with no unit ledger
        and no closing price per fill{children ? ", so each panel below shows the exporter's reason instead" : ""}.
      </p>
      {children}
    </section>
  );
}
