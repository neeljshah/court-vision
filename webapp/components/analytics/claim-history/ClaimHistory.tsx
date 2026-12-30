"use client";

import { useEffect, useMemo, useState } from "react";
import { VerdictDot, type Verdict } from "@/components/analytics/VerdictDot";
import { claimFamilyId, claimFamilyLabel, type ClaimHistoryFamily, type ClaimHistoryLedger } from "@/lib/analytics/claimHistory";
import "./claim-history.css";

const PAGE_SIZE = 25;
const SPORT_LABELS: Record<string, string> = {
  basketball_nba: "NBA",
  mlb: "MLB",
  soccer: "Soccer",
  tennis: "Tennis",
};

function verdictOf(status: string): Verdict {
  if (status === "verified") return "confirmed";
  if (status === "not_testable") return "not_testable";
  if (status === "provisional") return "pending";
  return "null";
}

function statusLabel(status: string): string {
  return status.replaceAll("_", " ");
}

function formatEffect(effect: number | null): string {
  return effect === null ? "not recorded" : String(effect);
}

function FamilyHistory({ family }: { family: ClaimHistoryFamily }) {
  const label = claimFamilyLabel(family);
  return <div className="ch-history">
    <p className="ch-order-note">History remains in the published source order. Undated runs are not sorted as though they had a date.</p>
    <div className="ch-scroll" data-scroll-region tabIndex={0} role="region" aria-label={`Rerun history for ${label}, scrolls horizontally`}>
      <table aria-label={`Rerun history for ${label}`}>
        <thead><tr><th scope="col">Verdict</th><th scope="col">Status</th><th scope="col">Run date</th><th scope="col">Corpus</th><th scope="col">n</th><th scope="col">Published effect</th></tr></thead>
        <tbody>{family.history.map((run, index) => <tr key={`${run.verdict}-${run.status}-${index}`}>
          <td data-label="Verdict"><span className="ch-verdict"><VerdictDot verdict={verdictOf(run.status)} />{statusLabel(run.verdict)}</span></td>
          <td data-label="Status">{statusLabel(run.status)}</td>
          <td data-label="Run date">{run.runTs ? run.runTs : "run date not recorded"}</td>
          <td className="ch-corpus" data-label="Corpus">{run.corpus || "corpus not recorded"}</td>
          <td className="mono" data-label="n">{run.n === null ? "not recorded" : run.n.toLocaleString("en-US")}</td>
          <td className="mono" data-label="Published effect">{formatEffect(run.effect)} <span className="ch-unit">unit not recorded</span></td>
        </tr>)}</tbody>
      </table>
    </div>
  </div>;
}

export function ClaimHistory({ ledger }: { ledger: ClaimHistoryLedger }) {
  const [query, setQuery] = useState("");
  const [sport, setSport] = useState("all");
  const [status, setStatus] = useState("all");
  const [multipleOnly, setMultipleOnly] = useState(false);
  const [changedOnly, setChangedOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [pendingHashFamily, setPendingHashFamily] = useState<string | null>(null);
  const sports = useMemo(() => Array.from(new Set(ledger.families.map(family => family.sport))), [ledger.families]);
  const statuses = useMemo(() => Array.from(new Set(ledger.families.map(family => family.currentStatus))), [ledger.families]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ledger.families.filter(family =>
      (sport === "all" || family.sport === sport) &&
      (status === "all" || family.currentStatus === status) &&
      (!multipleOnly || family.history.length > 1) &&
      (!changedOnly || family.flipped) &&
      (!needle || `${claimFamilyId(family)} ${family.hypothesis} ${claimFamilyLabel(family)} ${family.sport}`.toLowerCase().includes(needle)),
    );
  }, [changedOnly, ledger.families, multipleOnly, query, sport, status]);
  const multipleCount = filtered.filter(family => family.history.length > 1).length;
  const runs = filtered.flatMap(family => family.history);
  const undatedCount = runs.filter(run => run.runTs === null).length;
  const visibleFamilies = filtered.slice(0, visibleCount);

  function resetWindow() {
    setVisibleCount(PAGE_SIZE);
  }

  useEffect(() => {
    const openHashFamily = () => {
      const target = window.location.hash.slice(1);
      const index = ledger.families.findIndex(family => claimFamilyId(family) === target);
      if (index < 0) {
        setPendingHashFamily(null);
        return;
      }
      setQuery("");
      setSport("all");
      setStatus("all");
      setMultipleOnly(false);
      setChangedOnly(false);
      setVisibleCount(Math.max(PAGE_SIZE, index + 1));
      setExpanded(new Set([target]));
      setPendingHashFamily(target);
    };
    const reopenHashFamily = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const current = window.location;
      // Reusing the current fragment does not emit hashchange after filters hide it.
      if (link.origin === current.origin && link.pathname === current.pathname && link.search === current.search
        && link.hash === current.hash && ledger.families.some(family => `#${claimFamilyId(family)}` === link.hash)) {
        // Native fragment navigation would override the restored button focus.
        event.preventDefault();
        openHashFamily();
      }
    };
    openHashFamily();
    window.addEventListener("hashchange", openHashFamily);
    document.addEventListener("click", reopenHashFamily);
    return () => {
      window.removeEventListener("hashchange", openHashFamily);
      document.removeEventListener("click", reopenHashFamily);
    };
  }, [ledger.families]);

  useEffect(() => {
    if (!pendingHashFamily) return;
    const target = document.getElementById(pendingHashFamily);
    if (!target) return;
    target.scrollIntoView({ block: "start" });
    target.querySelector<HTMLButtonElement>(".ch-family-button")?.focus({ preventScroll: true });
    setPendingHashFamily(null);
  }, [pendingHashFamily]);

  return <section className="ch-ledger" aria-labelledby="claim-history-heading">
    <div className="ch-heading">
      <div className="overline">Published rerun history</div>
      <h2 id="claim-history-heading">Claim family ledger</h2>
      <p>
        Each run is one entry in the <a href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/showcase/fwd_claim_scoreboard.json`}>published scoreboard</a>
        {ledger.asOf ? ` (snapshot ${ledger.asOf.slice(0, 10)})` : ""}. Runs can share a timestamp.
        The scoreboard omits effect units, so effects may not be comparable across families.
      </p>
    </div>
    <div className="ch-controls">
      <label>Search families<input aria-label="Search families" value={query} onChange={event => { setQuery(event.target.value); resetWindow(); }} placeholder="Family id or title" /></label>
      <label>Sport<select aria-label="Sport filter" value={sport} onChange={event => { setSport(event.target.value); resetWindow(); }}><option value="all">All sports</option>{sports.map(item => <option key={item} value={item}>{SPORT_LABELS[item] || item}</option>)}</select></label>
      <label>Current status<select aria-label="Current status filter" value={status} onChange={event => { setStatus(event.target.value); resetWindow(); }}><option value="all">All statuses</option>{statuses.map(item => <option key={item} value={item}>{statusLabel(item)}</option>)}</select></label>
      <div className="ch-toggles">
        <label className="ch-toggle"><input type="checkbox" checked={multipleOnly} onChange={event => { setMultipleOnly(event.target.checked); resetWindow(); }} />Multiple runs only</label>
        <label className="ch-toggle"><input type="checkbox" checked={changedOnly} onChange={event => { setChangedOnly(event.target.checked); resetWindow(); }} />Changed verdict only</label>
      </div>
    </div>
    <div className="ch-count" role="status" aria-atomic="true">
      <span>{filtered.length} of {ledger.families.length} families</span>
      {runs.length > 0 && <>
        <span><strong>{multipleCount}</strong> with multiple runs</span>
        <span>Undated runs <strong>{undatedCount} of {runs.length}</strong></span>
      </>}
    </div>
    <div className="ch-list">
      {visibleFamilies.map(family => {
        const id = claimFamilyId(family);
        const isExpanded = expanded.has(id);
        return <article className="ch-family" id={id} key={id}>
          <button className="ch-family-button" type="button" aria-expanded={isExpanded} onClick={() => setExpanded(previous => {
            const next = new Set(previous);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
          })}>
            <span className="ch-sport">{SPORT_LABELS[family.sport] || family.sport}</span>
            <span className="ch-title" title={family.hypothesis}>{claimFamilyLabel(family)}</span>
            <span className="ch-status"><VerdictDot verdict={verdictOf(family.currentStatus)} />{statusLabel(family.currentStatus)}</span>
            <span className="ch-runs">{family.history.length} {family.history.length === 1 ? "run" : "runs"}</span>
          </button>
          {isExpanded ? <FamilyHistory family={family} /> : null}
        </article>;
      })}
    </div>
    {visibleCount < filtered.length ? <button className="ch-more" type="button" onClick={() => setVisibleCount(previous => previous + PAGE_SIZE)}>Show more families</button> : null}
  </section>;
}

export default ClaimHistory;
