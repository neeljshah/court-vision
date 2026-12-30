// /desk -- the Record hub (template T6): the three dates, a status card, the sealed
// scoreboard folded to one row per (sport, arm), coverage, refusals, the
// qualification census summary, the night receipts on GitHub, and what this is not.
// Build-time read of webapp/public/data/desk/latest.json via desk.server plus the
// committed uptime receipt. PAPER ONLY: counts and losses, never a money figure.

import Link from "next/link";
import { loadDesk, refusalsFor } from "@/lib/desk.server";
import { DeskShell, NotAvailable, Section, T } from "@/components/desk/DeskShell";
import { ScoreboardCompact } from "@/components/desk/ScoreboardCompact";
import { StatusCard, CensusSummary, DeskNotClaimed } from "@/components/desk/DeskStatus";
import { CENSUS, CENSUS_SRC, loadUptime, receiptHref } from "@/components/desk/deskExtras.server";
import { inWords } from "@/components/desk/deskWords";
import { PaperSummary } from "@/components/desk/PaperSummary";
import { LedgerNightsChart } from "@/components/desk/NightCharts";
import { OnThisPage } from "@/components/depth/OnThisPage";
import { LEDGER_REL, loadPaperLedger } from "@/components/desk/paperLedger.server";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta("/desk/", {
  title: "Paper desk: simulated quotes only",
  description: "Simulated quotes on recorded Kalshi prices, night by night: what was captured, scored and refused. Paper only, no verdict on the model yet.",
});

const SRC = "docs/evidence/forward";

export default function DeskRecordPage() {
  const desk = loadDesk();
  const uptime = loadUptime();
  const rec = desk?.record ?? null;
  const sb = desk?.scoreboard ?? null;
  const cov = desk?.coverage ?? null;
  const ledger = [...(rec?.ledger ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  const ledgerEnd = ledger[ledger.length - 1]?.date;
  const published = loadPaperLedger();
  const later = (published ?? []).filter((n) => ledgerEnd && n.date > ledgerEnd);
  const nights = [...(desk?.health?.nights ?? [])].reverse();
  const refusalRows: [string, string, number][] = [
    ...Object.entries(sb?.refusal_counts ?? {}).map(([k, v]) => ["scoreboard", k, v] as [string, string, number]),
    ...Object.entries(cov?.refusals ?? {}).map(([k, v]) => ["coverage", k, v] as [string, string, number]),
  ];

  return (
    <DeskShell desk={desk} title="Paper desk record" active="/desk">
      <OnThisPage links={[["short", "In short"], ["nights", "Night by night"], ["scoreboard", "Scoreboard"], ["coverage", "Coverage"],
        ["census", "Why no game qualifies"], ["ledger", "Ledger"], ["refusals", "Refusals"], ["night-receipts", "Night receipts"]]} />

      <Section id="short" title="The paper record in short" asOf={published?.[published.length - 1]?.date} source={LEDGER_REL}
        verdict="INSUFFICIENT">
        <PaperSummary ledger={published} sb={sb} />
      </Section>

      <Section id="nights" title="Simulated fills, night by night" asOf={published?.[published.length - 1]?.date} source={LEDGER_REL}
        verdict="INSUFFICIENT">
        {published?.length ? <LedgerNightsChart ledger={published} />
          : <p className="px-3 py-2 text-xs text-stale">The published paper ledger could not be read when this page was built, so there is no chart.</p>}
      </Section>

      <Section title="Status" asOf={desk?.date} source="webapp/public/data/desk/latest.json">
        <StatusCard desk={desk} uptime={uptime} />
      </Section>

      <Section id="scoreboard" title="In-game scoreboard, one row per sport and arm" asOf={sb?.date} verdict="INSUFFICIENT"
        source={sb ? `${SRC}/scoreboard/${sb.date}.json` : null}>
        {sb ? <ScoreboardCompact sb={sb} arms={desk?.models?.scoreboard_arms ?? null} />
          : <NotAvailable refusals={refusalsFor(desk, "scoreboard")} />}
      </Section>

      <Section id="coverage" title="Coverage per sport" asOf={cov?.date} source={cov ? `${SRC}/coverage/${cov.date}.json` : null}>
        {cov ? (
          <>
            <T head={["sport", "listed", "selected", "served", "qualified PASS / FAIL", "scored ticks (arm A)"]}
              rows={cov.sports.map((s) => [s.sport, s.listed ?? "-", s.selected ?? "-", s.served ?? "-",
                s.qualified ? `${s.qualified.PASS ?? "-"} / ${s.qualified.FAIL ?? "-"}` : "-",
                s.scored_ticks?.A ?? "-"])} />
            <p className="px-3 py-2 text-xs text-faint">{cov.listed_definition}</p>
          </>
        ) : <NotAvailable refusals={refusalsFor(desk, "coverage")} />}
      </Section>

      <Section id="census" title="Qualification census: why no game qualifies" asOf={CENSUS.asOf} source={CENSUS_SRC}
        verdict="INSUFFICIENT">
        <CensusSummary />
      </Section>

      <Section id="ledger" title="Ledger per night (counts only)" asOf={ledgerEnd} source={`${SRC}/paper_result/LEDGER.jsonl`}>
        {rec ? (
          <T head={["night", "quote life s", "fills", "settled", "unsettled", "contracts", "note"]}
            rows={ledger.map((r) => [r.date, r.quote_life_s ?? "-", r.fills ?? "-",
              r.settled_fills ?? "-", r.unsettled_fills ?? "-", r.contracts ?? "-", r.note ?? ""])} />
        ) : <NotAvailable refusals={refusalsFor(desk, "record")} />}
        <p className="px-3 py-2 text-xs text-muted-foreground">
          {ledgerEnd ? `The newest ledger night in this export is ${ledgerEnd}; later nights have no ledger row here. ` : ""}
          {later.length ? `The ledger file has since gained ${later.map((n) => `${n.date} (${n.fills} fills)`).join(", ")}; the summary at the top counts them. ` : ""}
          The fills themselves are on the <Link href="/paper-trading/" className="underline">paper record</Link>.
        </p>
      </Section>

      <Section id="refusals" title="Refusals in this export" asOf={desk?.date} source="webapp/public/data/desk/latest.json">
        <p className="px-3 pt-2 text-xs text-muted-foreground">
          A refusal is a tick, game or section the scorer declined to use, with the receipt&apos;s reason code.
          Refused rows are counted, never dropped silently.
        </p>
        {refusalRows.length ? <T head={["reason", "code", "stage", "count"]} rows={refusalRows.map(([stage, code, n]) => [inWords(code), inWords(code) === code ? "" : code, stage, n])} />
          : <p className="px-3 py-2 text-xs">No scoreboard or coverage refusals in this export.</p>}
        {desk && desk.refusals.length > 0 && <NotAvailable refusals={desk.refusals} />}
      </Section>

      <Section id="night-receipts" title="Night receipts on GitHub" asOf={desk?.date} source={`${SRC}/nights/`}>
        <p className="px-3 pt-2 text-xs text-muted-foreground">
          A night is linked when its receipt is in the public repository; the others are named only.
        </p>
        {nights.length ? (
          <ul className="grid gap-1 px-3 py-2 text-xs sm:grid-cols-2" data-testid="night-receipt-links">
            {nights.map((n) => {
              const href = receiptHref(`${SRC}/nights/${n.date}.json`);
              return (
                <li key={n.date}>
                  {href ? <a className="font-data underline" href={href}>nights/{n.date}.json</a>
                    : <span className="font-data">nights/{n.date}.json</span>}{" "}
                  <span className="text-muted-foreground">
                    {n.status ?? "status not stated"}{href ? "" : "; receipt not published"}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : <NotAvailable refusals={refusalsFor(desk, "health")} />}
      </Section>

      <DeskNotClaimed desk={desk} />
    </DeskShell>
  );
}
