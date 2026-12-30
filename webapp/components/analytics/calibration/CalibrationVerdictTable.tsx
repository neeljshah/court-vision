// CalibrationVerdictTable -- T2 verdict table (DESIGN_PRINCIPLES section 3): sport x market x
// checkpoint with n games, n rows, Brier model / market / 0.25 baseline, gap with interval and
// the packet verdict. Rows come from docs/evidence/CANONICAL_FIGURES.json, largest n first.
import Link from "next/link";
import { ReceiptChip } from "@/components/showcase/ReceiptChip";
import { VerdictLabel, VERDICT_MEANING, type PacketVerdict } from "@/components/evidence";
import type { CanonicalFigure } from "@/lib/canonicalFigures.server";
import { drawBaselines } from "@/app/(analytics)/analytics/calibration/drawShare.server";
import integrity from "@/public/data/audits/mlb-ingame-integrity.json";
import byMarket from "@/public/data/showcase/calibration_by_market_type.json";

const f4 = (v: number | undefined) => (v == null ? "not published" : v.toFixed(4));
const s4 = (v: number) => (v >= 0 ? "+" : "") + v.toFixed(4);
/** Display names for the canonical sport ids (shared with CalibrationIntro). */
export const SPORT: Record<string, string> = { mlb: "MLB", nba: "NBA", soccer: "Soccer", soccer_intl: "International soccer" };

/** The packet's verdict codes in plain words; the code and its full meaning stay in the title. */
const PLAIN: Partial<Record<PacketVerdict, string>> = {
  TRAILS_CLOSE: "worse than the closing price", MATCHES_CLOSE: "cannot tell", UNDERPOWERED: "sample too small", BEHIND: "worse than the in-play price", NOT_TESTABLE: "not testable",
};
export const plainVerdict = (verdict: PacketVerdict) => PLAIN[verdict] ?? verdict.toLowerCase().replace(/_/g, " ");
export function PlainVerdict({ verdict }: { verdict: PacketVerdict }) {
  return <span className="cal-verdict" data-verdict={verdict} title={`${verdict}: ${VERDICT_MEANING[verdict]}`}>{plainVerdict(verdict)}</span>;
}

/** The packet's licensed in-game sentence for the 227-game Brier pair (docs/JOB_EVIDENCE_PACKET.md). */
export const INGAME_JOIN_CAVEAT = "Measured 2026-09-14 on the 227-game corpus that later failed the join-integrity check; the 178-game segmented revision keeps the verdict BEHIND.";
export const LATENCY_PAPER_HREF = "https://github.com/neeljshah/court-vision/blob/master/docs/papers/INPLAY_LATENCY_2026.md";
// The repaired corpora: webapp/public/data/showcase/calibration_by_market_type.json.
const { mlb_moneyline: MLB_AFTER, soccer_match: SOCCER_AFTER } = byMarket.market_types;
/** Soccer in-play row: same corpus as the failed join-integrity check, never re-established. */
export const SOCCER_JOIN_NOTE = `Measured before the join-integrity repair; not re-established after it. On the ${SOCCER_AFTER.n_files} games kept by the repair, the Brier scores are ${f4(SOCCER_AFTER.model_brier)} for the model and ${f4(SOCCER_AFTER.market_brier)} for the market, with no interval published.`;
/** Tick counts of the two in-play rows, before the repair (webapp/public/data/audits/mlb-ingame-integrity.json). */
const INGAME_TICKS: Record<string, number> = { mlb_ingame_vs_kalshi_mid: integrity.per_sport.mlb.ticks, soccer_ingame_vs_kalshi_mid: integrity.per_sport.soccer_intl.ticks };
/** A constant 50% forecast scores 0 on a draw graded 0.5; drawShare.server.ts reads the draw share before the repair. */
const DRAW_BASELINE: Record<string, string> = { soccer_ingame_vs_kalshi_mid: f4(drawBaselines().before) };
// Notes keyed by row identity (CANONICAL_FIGURES key), not by n.
const NOTES: Record<string, { id: string; mark: string }> = {
  mlb_ingame_vs_kalshi_mid: { id: "ingame-join-caveat", mark: "*" },
  soccer_ingame_vs_kalshi_mid: { id: "soccer-join-note", mark: "**" },
  soccer_ou25_pregame_vs_close: { id: "soccer-provisional-note", mark: "(1)" },
  nba_ml_pregame_vs_close_shin: { id: "nba-price-note", mark: "(2)" },
  nba_ml_pregame_vs_close_proportional: { id: "nba-price-note", mark: "(2)" },
};
/** The known fault in the soccer total-goals row, as README.md ("Results") states it. */
export const SOCCER_PROVISIONAL = "Provisional. The model's league goal average was updated match by match, so a forecast could use results of matches played earlier on the same day. No corrected run is published yet.";
/** As the published NBA answer in public/data/ask/corpus.json states it. */
export const NBA_PRICE_NOTE = "NBA reference price: its capture time is unverified, so it may not be the last price before the start.";

export const isVerdictRow = (f: CanonicalFigure) => f.metric === "Brier" && f.model != null && f.close != null;

export function verdictRows(figs: CanonicalFigure[]): CanonicalFigure[] {
  return figs.filter(isVerdictRow).sort((a, b) => (b.n ?? 0) - (a.n ?? 0));
}

function underpowered(f: CanonicalFigure): boolean {
  return f.verdict === "MATCHES_CLOSE" && f.mde != null && f.gap != null && Math.abs(f.gap) < f.mde;
}

export function CalibrationVerdictTable({ figures, label = "Model against market, scrollable table", caption = "Model against the market reference, Brier (lower is better). Pregame rows are one per game." }: { figures: CanonicalFigure[]; label?: string; caption?: string }) {
  const rows = verdictRows(figures);
  if (!rows.length) return <p>docs/evidence/CANONICAL_FIGURES.json is not staged on this clone.</p>;
  return (
    <div className="calibration-table-wrap" role="region" aria-label={label} data-scroll-region tabIndex={0}>
      {/* Under 900px each row stacks into labelled cells (calibration.css); the explicit roles keep
          the table semantics that display: grid drops. */}
      <table className="calibration-table cal-verdicts" role="table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Forecast</th><th scope="col">Reference</th><th scope="col">n games</th>
            <th scope="col">Brier model (lower is better)</th><th scope="col">Brier market</th><th scope="col">Brier baseline</th><th scope="col">Gap (model minus market), 95% CI</th>
            <th scope="col">Verdict</th><th scope="col">As of</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((f) => {
            const ingame = f.n_unit === "games";
            // BEHIND (in-play, vs the Kalshi mid) and TRAILS_CLOSE (pregame, vs the devigged close) are
            // both packet words; the cell prints them in plain words with the code in the title.
            const verdict = f.verdict as PacketVerdict;
            return (
              <tr key={f.key} className="metric" data-key={f.key} role="row">
                <th scope="row" role="rowheader">{SPORT[f.sport] ?? f.sport} <span>{f.market}</span> <small>{ingame ? "in-play ticks" : "pregame"}</small></th>
                <td role="cell" data-label="Reference">{ingame ? "Kalshi in-play mid" : `${f.devig ?? ""} devigged close`.trim()}{NOTES[f.key] && <sup data-role="caveat-ref"><a href={`#${NOTES[f.key].id}`} aria-label={`Note ${NOTES[f.key].mark}`}>{NOTES[f.key].mark}</a></sup>}</td>
                <td role="cell" data-label="n games">
                  <span data-role="n">{f.n?.toLocaleString("en-US")}</span>
                  {ingame && <> <small>({INGAME_TICKS[f.key] ? `${INGAME_TICKS[f.key].toLocaleString("en-US")} ticks` : "ticks not published"})</small></>}
                </td>
                <td role="cell" data-label="Brier model">{f4(f.model)}</td>
                <td role="cell" data-label="Brier market">{f4(f.close)}</td>
                <td role="cell" data-label="Brier baseline">{DRAW_BASELINE[f.key] ? <>{DRAW_BASELINE[f.key]} <small>(constant 50%, before repair; a draw is graded 0.5, so it adds no error)</small></> : "0.2500"}</td>
                <td role="cell" data-label="Gap, 95% CI" data-role="interval">
                  {f.gap != null ? s4(f.gap) : "--"}{" "}
                  <span className="cal-nowrap">{f.ci95 ? `[${s4(f.ci95[0])}, ${s4(f.ci95[1])}]` : "no interval"}</span>
                </td>
                <td role="cell" data-label="Verdict">
                  <span data-role="verdict"><PlainVerdict verdict={verdict} /></span>
                  {underpowered(f) && <>; <span data-role="qualifier"><PlainVerdict verdict="UNDERPOWERED" /></span></>}
                </td>
                <td role="cell" data-label="As of">
                  <span data-role="asof" className="cal-nowrap">{f.as_of}</span>
                  <span data-role="receipt">
                    <ReceiptChip sourceArtifact={f.source} asOf={f.as_of} verified="edge_claimed:false"
                      verdict={verdict} n={f.n ?? null} ci={f.ci95 ?? null} />
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.some((f) => f.key === "mlb_ingame_vs_kalshi_mid") && (
        <p id="ingame-join-caveat" data-role="caveat"><small>
          {/* The 177-game figures are typed: they are published only in Markdown (docs/PUBLIC_EVIDENCE.md, S541). */}
          {/* the trailing packet word renders as a VerdictLabel; the text stays the licensed sentence */}
          * {INGAME_JOIN_CAVEAT.replace(/ BEHIND\.$/, " ")}<VerdictLabel verdict="BEHIND" qualifier={false} />. A separate clean-up of the same corpus, published 2026-09-29 (177 games), gives 0.1691 for the model and 0.1522 for the market, gap +0.0170 [+0.0083, +0.0254]. The other in-play sections use the {MLB_AFTER.n_files}-game revision ({f4(MLB_AFTER.model_brier)} and {f4(MLB_AFTER.market_brier)}), for which no interval is published. See <Link href="/analytics/findings/ingame-join-integrity/">the join-integrity finding</Link> and{" "}
          <a href={LATENCY_PAPER_HREF}>the in-play latency paper</a>.
        </small></p>
      )}
      {rows.some((f) => f.key === "soccer_ingame_vs_kalshi_mid") && (
        <p id="soccer-join-note" data-role="caveat"><small>** {SOCCER_JOIN_NOTE}</small></p>
      )}
      {rows.some((f) => f.key === "soccer_ou25_pregame_vs_close") && <p id="soccer-provisional-note" data-role="caveat"><small>(1) {SOCCER_PROVISIONAL}</small></p>}
      {rows.some((f) => NOTES[f.key]?.id === "nba-price-note") && <p id="nba-price-note" data-role="caveat"><small>(2) {NBA_PRICE_NOTE}</small></p>}
    </div>
  );
}
