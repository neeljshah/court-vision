// DeskShell.tsx -- shared frame for the /desk pages: the paper-only header,
// sub-navigation, and the explicit "not available" chip. Server component.

import Link from "next/link";
import type { ReactNode } from "react";
import type { Desk, Refusal } from "@/lib/desk.server";
import { Panel } from "@/components/ui/terminal";
import { receiptHref } from "./deskExtras.server";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import "@/components/depth/rows.css";

export const PAPER_HEADER =
  "PAPER DESK -- PAPER ONLY, simulated maker quotes on the recorded Kalshi tape; not a verdict";

const TABS = [
  { href: "/desk/", label: "Record" },
  { href: "/desk/ingame/", label: "How in-game works" },
  { href: "/desk/execution/", label: "Execution" },
  { href: "/desk/model-cards/", label: "Models" },
  { href: "/desk/health/", label: "Health" },
];

/** What each desk page is, in one plain paragraph under its heading. */
const PLAIN: Record<string, string> = {
  "/desk/": "This is a rehearsal and nothing is traded: the system writes simulated quotes against recorded Kalshi prices. This page counts what was recorded, scored and refused. There is no verdict on the model yet.",
  "/desk/ingame/": "How one simulated in-game quote is made, step by step, from the recorded price to the later check. This describes the method; it is not a live view, and no order is sent.",
  "/desk/execution/": "Which simulated quotes the recorded trades would have filled: a count for each night, then one night in detail, with how the price moved afterwards. These are counts: no order was placed, and there are too few to judge anything.",
  "/desk/model-cards/": "How each sport's forecast is built, and how it scored against the market. No model here scored better than the closing price.",
  "/desk/health/": "Did the recording and scoring programs run? Night by night, with every failure listed. This says nothing about how good the forecasts are.",
};

/** Explicit refusal chip: a missing section is shown with its reason, never blank. */
export function NotAvailable({ refusals }: { refusals: Refusal[] }) {
  const list = refusals.length ? refusals : [{ section: "?", reason: "no data in the export" }];
  return (
    <div className="flex flex-col gap-1 px-3 py-2">
      {list.map((r, i) => (
        <span key={i} className="inline-block w-fit border border-warning/60 px-2 py-0.5 font-data text-xs text-stale">
          not available: {r.section}: {r.reason}
        </span>
      ))}
    </div>
  );
}

const DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/;
/** On a phone a long text or a drawing takes a full line; numbers and short words sit two to a line. */
const isWide = (c: ReactNode) => typeof c === "string" ? c.length > 20 : typeof c !== "number";

/** Small table helper used by every desk page. Three columns or more stack on a phone (rows.css). */
export function T({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    // relative: it holds the sr-only header inside the scroll box, which otherwise widened the whole page.
    // Focusable, so a keyboard can scroll a table wider than the screen; a group, not one landmark per table.
    <div role="group" aria-label={`Table: ${head.filter(Boolean).join(", ")}`} tabIndex={0} className="relative overflow-x-auto">
      <table className={`w-full font-data text-xs${head.length > 2 ? " rows-stack" : ""}`}>
        <thead>
          <tr className="whitespace-nowrap border-b border-border text-left text-faint">
            {head.map((h, i) => (
              <th key={`${h}-${i}`} scope="col" className="px-3 py-1 font-normal">
                {/* A blank column header still needs a screen-reader name (axe empty-table-header). */}
                {h || <span className="sr-only">note</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border/50">
              {r.map((c, j) => (
                <td key={j} data-label={(j > 0 && head[j]) || undefined} data-wide={isWide(c) || undefined}
                  className={`px-3 py-1 align-top${typeof c === "string" && DATE.test(c) ? " whitespace-nowrap" : ""}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Desk panel: 12 px heading, as-of from the receipt, receipt chip and a GitHub link to the source. */
export function Section({ title, asOf, source, verdict, children, id }: {
  title: string; asOf?: string | null; source?: string | null; verdict?: string | null;
  children: ReactNode; id?: string;
}) {
  const href = source?.includes("/") ? receiptHref(source) : null;
  return (
    <Panel>
      <div id={id} className="flex scroll-mt-28 flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border px-3 py-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>
        <div className="ml-auto flex flex-wrap items-baseline gap-3 font-data text-xs text-faint">
          {source ? <ReceiptChip sourceArtifact={source} asOf={asOf ?? null} verified="descriptive_only"
            verdict={verdict ?? null} href={href} /> : null}
          {source?.includes("/") && !href ? <span>{source.split("/").pop()}: receipt not published</span> : null}
          {asOf || source ? <span data-testid="section-asof">{asOf ? `as of ${asOf.slice(0, 10)}` : "as of: not stated in the receipt"}</span> : null}
        </div>
      </div>
      {children}
    </Panel>
  );
}

export function DeskShell({ desk, title, active, children }: {
  desk: Desk | null; title: string; active: string; children: ReactNode;
}) {
  const activeHref = active.replace(/\/*$/, "/");
  return (
    // A <div>, not a second <main>: AppShell already renders the page's main landmark
    // (axe landmark-no-duplicate-main / landmark-main-is-top-level).
    <div className="mx-auto flex max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{(desk?.header ?? PAPER_HEADER).replace(/paper only/i, "PAPER ONLY")}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        {PLAIN[activeHref] ? (
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-foreground" data-testid="desk-plain">{PLAIN[activeHref]}</p>
        ) : null}
        <p className="mt-2 font-data text-xs text-faint">
          {desk ? `Record through ${desk.date}; file generated ${desk.generated_at_utc}; ${desk.refusals.length} section(s) not available` :
            "desk export not staged"}
        </p>
        {desk ? (
          <p className="mt-1 text-xs text-muted-foreground" data-testid="desk-refreshed">
            This public copy was last refreshed on {desk.generated_at_utc.slice(0, 10)}; nights after {desk.date} are not in it.
          </p>
        ) : null}
        <details open={activeHref === "/desk/"} className="mt-1 max-w-3xl text-xs text-muted-foreground">
        <summary className="min-h-6 cursor-pointer py-1 underline">The dates of this record</summary>
        <p data-testid="desk-dates">
          Three dates frame this record. Capture history starts 2026-09-24, the first night in the fill-realism
          table. The first ledger night with paper fills is 2026-10-03. The prospective forward paper series, with
          schedules written before the games, runs from 2026-10-06 (evidence packet section 5). The series
          has no calibration verdict, for or against the model, in the evidence packet (through 2026-10-22) or in
          this export&apos;s scoreboard.
        </p>
        </details>
        <nav aria-label="Desk pages" className="mt-3 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href}
              aria-current={t.href === activeHref ? "page" : undefined}
              className={"inline-flex min-h-[44px] items-center border px-3 py-0.5 text-xs sm:min-h-6 sm:px-2 " +
                (t.href === activeHref ? "border-foreground font-semibold underline text-foreground" : "border-border text-muted-foreground")}>
              {t.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
