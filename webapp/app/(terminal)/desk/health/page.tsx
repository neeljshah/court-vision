// /desk/health -- desk operations in one place (the retired /system, /progress and
// /models pages fold here): capture heartbeats from the export, the host uptime
// table, the check_all count, open issues from the newest issue ledger, nightly
// steps, and the sources read. Build-time reads only; every age is measured
// against the export's own stamp, never the viewer clock. PAPER ONLY.

import { loadDesk, refusalsFor, fmt, counts } from "@/lib/desk.server";
import { DeskShell, NotAvailable, Section, T } from "@/components/desk/DeskShell";
import { NightCalendar } from "@/components/desk/NightCharts";
import { OnThisPage } from "@/components/depth/OnThisPage";
import { heartbeats } from "@/components/desk/DeskStatus";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo/meta";
import {
  CHECK_ALL_SRC, UPTIME_SRC, ghBlob, loadChecks, loadIssues, loadUptime, receiptHref,
} from "@/components/desk/deskExtras.server";

export const metadata: Metadata = pageMeta("/desk/health/", {
  title: "Desk health",
  description: "Paper only: capture heartbeats, host uptime, nightly steps, open issues and self-checks.",
});

const EXPORT = "webapp/public/data/desk/latest.json";

/** The codes the nightly receipts print (scripts/platformkit/execution/paper_night*.py), in plain words. */
const CODES: [string, string][] = [
  ["COMPLETE", "every step ran to its end"],
  ["PARTIAL", "at least one step failed, was stopped or was not started"],
  ["child_nonzero_exit", "a step ended with an error"],
  ["step_deadline_exceeded", "a step was stopped at its time limit"],
  ["ceiling_exceeded", "a step was stopped for using more memory than its limit"],
  ["free_ram_below_floor", "a step was not started because the computer had too little free memory"],
];

function Reason({ children }: { children: string }) {
  return <p className="px-3 py-2 text-xs text-stale">{children}</p>;
}

export default function DeskHealthPage() {
  const desk = loadDesk();
  const h = desk?.health ?? null;
  const nights = h?.nights ?? [];
  const beats = heartbeats(desk);
  const uptime = loadUptime();
  const issues = loadIssues();
  const checks = loadChecks();
  const recorderRefusal = desk?.refusals.find((r) => r.section === "ingame");

  return (
    <DeskShell desk={desk} title="Desk health" active="/desk/health">
      <OnThisPage links={[["calendar", "The nights as a calendar"], ["heartbeats", "Recorders"], ["codes", "What the codes mean"], ["uptime", "Uptime per day"],
        ["checks", "Self-checks"], ["issues", "Open issues"], ["steps", "Steps of each night"], ["status", "Desk status"], ["sources", "Sources"]]} />

      <Section id="calendar" title="The nights as a calendar" asOf={desk?.date} source={EXPORT}>
        {nights.length ? <NightCalendar nights={nights} words={CODES} />
          : <NotAvailable refusals={refusalsFor(desk, "health")} />}
      </Section>

      <Section id="heartbeats" title="Capture supervisors: last heartbeat" asOf={desk?.generated_at_utc} source={EXPORT}>
        <p className="px-3 pt-2 text-xs text-muted-foreground" data-testid="health-paper-gloss">
          PAPER ONLY: these heartbeats are the paper desk&apos;s recorders and scorer; no live orders are placed.
        </p>
        {beats.length ? (
          <T head={["process", "decision", "reason", "at (UTC)", "minutes before the export"]}
            rows={beats.map((b) => [b.key, b.decision, b.reason, b.ts ?? "not stated", b.ageMin ?? "-"])} />
        ) : <Reason>The desk export carries no capture status, so no heartbeat can be shown.</Reason>}
        {beats.some((b) => b.decision === "degraded") && (
          <p className="px-3 pt-2 text-xs text-muted-foreground">
            Degraded means the watchdog reported a problem with the recorder at its last check.
          </p>
        )}
        <p className="px-3 py-2 text-xs text-muted-foreground">
          Live shadow recorder:{" "}
          {recorderRefusal
            ? `no heartbeat in this export, because ${recorderRefusal.reason}.`
            : "the export carries its in-game section; see the in-game page."}
        </p>
      </Section>

      <Section id="codes" title="What the codes mean">
        <dl className="grid gap-1 px-3 py-2 text-xs sm:grid-cols-2" data-testid="health-codes">
          {CODES.map(([code, words]) => (
            <div key={code}>
              <dt className="inline font-data text-foreground">{code}: </dt>
              <dd className="inline text-muted-foreground">{words}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="uptime" title="Host uptime per day" asOf={uptime?.asOf} source={UPTIME_SRC}>
        {uptime ? (
          <>
            <p className="px-3 py-2 text-xs text-muted-foreground">
              Window {uptime.window} ({uptime.days} days): {uptime.scored} scored nights ({uptime.complete} COMPLETE,{" "}
              {uptime.partial} PARTIAL), {(uptime.share * 100).toFixed(1)} pct of days; {uptime.noReceipt} days with
              no night receipt. A missed night is absent from the record, never filtered out after the fact.
              Not recomputed after {uptime.windowEnd}.
              {uptime.table.some((d) => d.laterGames != null)
                ? " Published later means the day's schedule file was published after this table was made: the receipt counts that day as not scheduled, with 0 games, and the number shown is read from the schedule file."
                : null}
            </p>
            <T head={["date", "scheduled", "games served", "night receipt", "partial reasons"]}
              rows={uptime.table.map((d) => [d.date,
                d.scheduled ? "yes" : d.laterGames != null ? "yes (published later)" : "no",
                d.laterGames != null ? `${d.laterGames} (published later)` : d.served, d.night ?? "none",
                d.reasons.join(", ") || "-"])} />
          </>
        ) : <Reason>{`The uptime receipt ${UPTIME_SRC} could not be read at build time, so the table is not shown.`}</Reason>}
      </Section>

      <Section id="checks" title="Module self-checks (check_all)" asOf={checks?.asOf} source={CHECK_ALL_SRC}>
        {checks ? (
          <p className="px-3 py-2 text-xs" data-testid="check-all-count">
            {checks.pass} of {checks.total} module self-checks PASS; {checks.noCheck} have no self-check;{" "}
            {checks.other} FAIL/other (check_all_report.json as of {checks.asOf}).
          </p>
        ) : <Reason>{`The check_all report ${CHECK_ALL_SRC} was not present at build time, so no count is shown.`}</Reason>}
      </Section>

      <Section id="issues" title="Open issues" asOf={issues?.date} source={issues?.file ?? null}>
        {issues ? (
          <p className="px-3 py-2 text-xs" data-testid="open-issues">
            {issues.open} open of {issues.total} issues in the newest daily ledger published here (read from the repository, so it can be newer than the desk export){" "}
            <a className="font-data underline" href={ghBlob(issues.file)}>{issues.file}</a>.
          </p>
        ) : <Reason>No dated issue ledger under docs/evidence/forward/issues/ was readable at build time.</Reason>}
        {h?.issues ? (
          <p className="px-3 pb-2 text-xs text-muted-foreground">
            In the desk export ({desk?.date}): {h.issues.open} open of {h.issues.total}; open by severity{" "}
            {counts(h.issues.open_by_severity)}; open by kind {counts(h.issues.open_by_kind)}.
          </p>
        ) : null}
      </Section>

      <Section id="steps" title="Nights and their steps" asOf={desk?.date} source="docs/evidence/forward/nights/">
        {nights.length ? (
          <T head={["night", "status", "reasons", "steps (status / exit / wall s / peak MB)"]}
            rows={[...nights].reverse().map((n) => [n.date, n.status ?? "-", (n.reasons ?? []).join(", ") || "-",
              <ul key="s" className="flex flex-col">
                {n.steps.map((s) => (
                  <li key={s.name}>{s.name}: {s.step_status ?? "-"} / {s.exit_code ?? "-"} / {fmt(s.wall_s, 0)} / {s.peak_mb ?? "-"}
                    {s.reason ? ` (${s.reason})` : ""}</li>
                ))}
              </ul>])} />
        ) : <NotAvailable refusals={refusalsFor(desk, "health")} />}
      </Section>

      <Section id="status" title="Desk status (captures, tick, schedule, night)" asOf={desk?.generated_at_utc} source={EXPORT}>
        {h?.desk_status ? (
          <T head={["key", "decision", "reason", "subject", "at (UTC)"]}
            rows={Object.entries(h.desk_status).map(([k, v]) => [k, v.decision ?? "-", v.reason ?? "-",
              v.subject ?? "-", v.ts ?? "-"])} />
        ) : <NotAvailable refusals={refusalsFor(desk, "health.desk_status")} />}
      </Section>

      <Section id="sources" title="Sources read by this export" asOf={desk?.generated_at_utc} source={EXPORT}>
        {desk ? (
          <details className="px-3 py-2 text-xs">
            <summary className="min-h-6 cursor-pointer py-1 underline">show {desk.sources.length} files with their checksums</summary>
            <T head={["path", "sha256", "mtime UTC"]}
              rows={desk.sources.map((s) => [receiptHref(s.path) ? s.path : `${s.path} (not published)`, (s.sha256 ?? "-").slice(0, 16), s.mtime_utc ?? "-"])} />
          </details>
        ) : <NotAvailable refusals={refusalsFor(desk, "sources")} />}
      </Section>
    </DeskShell>
  );
}
