// app/(terminal)/evidence/retractions/page.tsx -- THE retraction record (one page).
// Renders docs/JOB_EVIDENCE_PACKET.md section 4 (parsed and filtered at build time by
// packetTable.ts). The six retracted figures appear on this site only in retraction framing (here and the methodology do-not-claim list), inside
// table rows marked Retracted, each beside the packet's replacement wording ("Say
// instead") and a date. The old /evidence/retraction-story/ and
// /analytics/findings/retraction/ routes are redirect stubs to this page.
import type { ReactNode } from "react";
import "@/components/depth/rows.css";
import { githubDoc } from "@/components/shell/nav";
import { loadPacketTable, RETRACTED_FIGURE, type PacketRow } from "./packetTable";
import { countWord } from "@/lib/analytics/novelCards";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import { BarRows } from "@/components/evidence/BarRows";
import { Contents } from "@/components/evidence/Contents";
import { blobUrl, fmtSigned } from "@/components/evidence/kit";
import { COMPARISON_FIGURES, FIGURES_SOURCE } from "@/lib/figures";

export const metadata: Metadata = pageMeta("/evidence/retractions/", {
  title: "Retraction record",
  description:
    "Figures I withdrew because they were wrong, each with its cause and what replaces it, copied from section 4 of the evidence packet.",
});

// The packet's own withdrawal record for the four retracted rows was published 2026-07-23.
const RETRACTION_RECORD_DATE = "2026-07-23";
const PACKET_URL = githubDoc("docs/JOB_EVIDENCE_PACKET.md");

// One line per Retracted row: what the figure was, and what was wrong with it. Keyed by the figure
// the row carries, so a row without a cause here fails the page test. No figure is typed: the
// list prints the matched text out of the packet row, beside the word Withdrawn.
const CAUSES: Array<{ figure: RegExp; what: string; cause: string; found?: string }> = [
  { figure: /\+18\.38%/, what: "a return on pregame bets", cause: "The scoring code picked the market's own favourite and never read my forecast.", found: "Found by reading the scoring code line by line." },
  { figure: /0\.119\d*/, what: "a forecast error after three quarters of an NBA game", cause: "Two inputs came from the fourth quarter, the part still to be played.", found: "Found by checking the inputs of my own model." },
  { figure: /\+54\.57%[^"]*?78\.11%/, what: "a return and a hit rate on in-game bets", cause: "The bets were scored against a stand-in line, not real closing prices." },
  { figure: /\+8\.94pp/, what: "an average gain over the closing line", cause: "It was computed on the same bets, whose side came from the market, so it was circular." },
];

/** Minimal inline markdown: **bold**, `code`, [text](url) (relative links go to GitHub). */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      const href = /^https?:/.test(link[2]) ? link[2] : githubDoc(link[2].replace(/^(\.\.\/)+/, ""));
      return <a key={i} href={href} className="underline">{link[1]}</a>;
    }
    return part;
  });
}

// What stands now: the three pregame comparisons of the canonical figure file, read by key.
const STANDING = [
  ["MLB winners", COMPARISON_FIGURES.mlb_ml_pregame_vs_close],
  ["Soccer over/under 2.5 goals", COMPARISON_FIGURES.soccer_ou25_pregame_vs_close],
  ["NBA winners", COMPARISON_FIGURES.nba_ml_pregame_vs_close_shin],
] as const;

function WhatStands() {
  return (
    <section id="stands" aria-labelledby="stands-title" className="scroll-mt-20">
      <h2 id="stands-title" className="text-lg font-semibold text-foreground">What stands now</h2>
      <div className="mt-3 rounded-md border border-border bg-card p-4">
        <BarRows chart={{
          title: "The closing price scores better than my model in all three; on NBA winners the gap may be chance",
          unit: "Brier score before the game: the average squared miss of a probability; lower is better",
          rows: STANDING.map(([label, f]) => ({
            label,
            note: `${f.n.toLocaleString("en-US")} games; gap ${fmtSigned(f.gap)}, 95% interval ${fmtSigned(f.ci95[0])} to ${fmtSigned(f.ci95[1])}`,
            bars: [{ series: "model" as const, name: "model", value: f.model, text: f.model.toFixed(4) }, { series: "market" as const, name: "close", value: f.close, text: f.close.toFixed(4) }],
          })),
          caption: "A gap above zero means my model is worse. An interval that includes zero means the sample cannot settle it. The bookmaker's margin is removed from each closing price first.",
        }} />
        <p className="mb-0 mt-2 break-all text-xs text-muted-foreground">
          Drawn from <a href={blobUrl(FIGURES_SOURCE)} className="underline">{FIGURES_SOURCE}</a>
        </p>
      </div>
    </section>
  );
}

function rowDate(r: PacketRow): string {
  if (r.date) return r.date;
  return r.status === "Retracted" ? RETRACTION_RECORD_DATE : "not dated in the packet row";
}

export default function RetractionsPage() {
  const rows = loadPacketTable();
  const retracted = (rows ?? []).filter((r) => r.status === "Retracted");
  // Each alternative of RETRACTED_FIGURE is one withdrawn figure; count those the Retracted rows carry.
  const claims = retracted.map((r) => r.claim).join(" ");
  const figureCount = countWord(
    RETRACTED_FIGURE.source.split("|").filter((f) => new RegExp(f).test(claims)).length,
  ).toLowerCase();
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Retraction record</h1>
        <p className="mt-2 text-base leading-relaxed text-foreground">
          I withdrew {figureCount} of my own headline figures because they were wrong. None of them is a current result.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          What stands instead: before a game, my model scores worse than the closing price on MLB winners and on
          soccer over/under 2.5 goals; on NBA winners the sample is too small to tell.
        </p>
      </header>

      <Contents items={[
        { id: "withdrawn", label: "The withdrawn figures" }, { id: "stands", label: "What stands now" },
        { id: "full-record", label: `The full record (${(rows ?? []).length} rows)` },
      ]} />

      {retracted.length > 0 && (
        <section aria-labelledby="withdrawn">
          <h2 id="withdrawn" className="scroll-mt-20 text-lg font-semibold text-foreground">The withdrawn figures and their causes</h2>
          <ul className="mt-3 grid list-none gap-3 p-0 sm:grid-cols-2" data-testid="withdrawn-list">
            {retracted.map((r) => {
              const c = CAUSES.find((x) => x.figure.test(r.claim));
              return (
                <li key={r.claim} data-status="Retracted" className="rounded-md border border-border bg-card p-3 text-sm leading-relaxed">
                  <p className="text-muted-foreground">
                    Withdrawn (retracted {rowDate(r)}): <del>{c ? c.figure.exec(r.claim)![0] : inline(r.claim)}</del>{c ? `, ${c.what}` : ""}
                  </p>
                  {c && <p className="mt-1 text-foreground"><strong>Cause:</strong> {c.cause}</p>}
                  {c?.found && <p className="mt-1 text-muted-foreground">{c.found}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <WhatStands />

      <section aria-labelledby="full-record">
        <h2 id="full-record" className="scroll-mt-20 text-lg font-semibold text-foreground">The full record</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          The {figureCount} withdrawn figures sit in {countWord(retracted.length).toLowerCase()} rows, each marked Retracted. The rows
          marked Retired are other claims I stopped making because nothing backed them or a later check went against them. A
          retracted number appears on this site only inside retraction framing: here and the methodology
          do-not-claim list. The rows are copied from{" "}
          <a href={PACKET_URL} className="underline">docs/JOB_EVIDENCE_PACKET.md</a>, section 4; return figures are left out of
          the last column, and the long tracking row is shortened to three sentences.
        </p>
      </section>

      {rows ? (
        <div role="region" aria-label="Retraction table, scrolls sideways" tabIndex={0} className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary relative overflow-x-auto rounded-md border border-border">
          <table className="rows-stack w-full border-collapse text-left text-sm">
            <caption className="sr-only">Retired and retracted figures with their replacements</caption>
            <thead className="bg-secondary text-foreground">
              <tr>
                <th scope="col" className="w-32 p-3">Status and date</th>
                <th scope="col" className="w-[27%] p-3">The claim I dropped</th>
                <th scope="col" className="w-[36%] p-3">Why it was wrong or unbacked</th>
                <th scope="col" className="p-3">Replacement wording</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} data-status={r.status} className="border-t border-border align-top">
                  <td className="whitespace-nowrap p-3 font-medium text-foreground">
                    {r.status}
                    <br />
                    <span className="font-normal text-muted-foreground">{rowDate(r)}</span>
                  </td>
                  <td data-label="The claim I dropped" data-wide className="p-3 text-foreground [overflow-wrap:anywhere]">{inline(r.claim)}</td>
                  <td data-label="Why it was wrong or unbacked" data-wide className="p-3 text-muted-foreground [overflow-wrap:anywhere]">{inline(r.why)}</td>
                  <td data-label="Replacement wording" data-wide className="p-3 text-foreground [overflow-wrap:anywhere]">{inline(r.sayInstead)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          The evidence packet is not in this build. Read the table in the{" "}
          <a href={PACKET_URL} className="underline">public repository copy</a>.
        </p>
      )}

      <p className="text-sm text-muted-foreground">
        Proof files named in the table are in the public repository when they sit under docs/,
        kernel/ or scripts/platformkit/eval_gate/; any other path named there is in the private
        repository.
      </p>
    </div>
  );
}
