// CalibrationInPlay -- the two in-play sections of the calibration page: the scores on the repaired
// recordings (public/data/showcase/calibration_by_market_type.json), then the older rows of
// CANONICAL_FIGURES.json, kept as a dated record because their recordings later failed a data check.
import { Depth, Fold } from "@/components/charts/PageDepth";
import { count } from "@/components/charts/answerMath";
import { drawBaselines } from "@/app/(analytics)/analytics/calibration/drawShare.server";
import { snapshot } from "@/lib/analytics/labHelpers";
import type { CanonicalFigure } from "@/lib/canonicalFigures.server";
import { CalibrationVerdictTable } from "./CalibrationVerdictTable";

type MarketType = {
  description?: string; scored?: boolean; n_rows?: number; n_files?: number; brier_gap_model_minus_market?: number | null;
  model_brier?: number | null; market_brier?: number | null; model_ece?: number | null; market_ece?: number | null;
};

export const marketRows = () => Object.entries(snapshot<{ market_types?: Record<string, MarketType> }>("calibration_by_market_type").market_types ?? {});
export const sportFor = (id: string) => (id.startsWith("mlb_") ? "MLB" : id.startsWith("soccer_") ? "International soccer" : id);
export const score = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? v.toFixed(4) : "Not scored");
// Soccer draws are graded 0.5, which a constant 50% forecast matches exactly (drawShare.server.ts).
const baselineFor = (id: string) => (id.startsWith("soccer_") ? drawBaselines().after : 0.25);
/** Short market names; the published description stays in the title. */
const MARKET: Record<string, string> = { mlb_moneyline: "Winner", soccer_match: "Winner (a draw counts half)", mlb_total: "Total runs" };
const signed = (v: number | null | undefined) => (typeof v === "number" && v > 0 ? "+" : "") + score(v);

export function InPlayAfterRepair() {
  const markets = marketRows();
  const scored = markets.filter(([, row]) => row.scored);
  const unscored = markets.filter(([, row]) => !row.scored);
  const worseThanConstant = scored.filter(([id, row]) => (row.model_brier ?? 0) > baselineFor(id));
  return (
    <Depth id="market-h" title="In play, after the data repair">
      <p>The model against the market price at the same recorded moments, on the recordings kept by the data repair: {scored.map(([id, row]) => `${count(row.n_files)} ${id.startsWith("mlb_") ? "MLB" : "international soccer"} games`).join(" and ")}. Scores are averaged over forecasts, not games, and forecasts from one game share one result. No interval is published for these differences. ECE is the average distance between forecast and observed frequency across ten bins, weighted by the number of forecasts.</p>
      <div className="calibration-table-wrap" role="region" aria-label="In-play scores after the repair, scrollable table" data-scroll-region tabIndex={0}>
        <table className="calibration-table cal-num">
          <caption>Brier score and ECE: lower is better for both. A positive gap means the model is worse.</caption>
          <thead><tr>{["Sport", "Market", "Games", "Forecasts", "Model Brier", "Market Brier", "Gap", "Constant 50% Brier", "Model ECE", "Market ECE"].map((head) => <th key={head} scope="col">{head}</th>)}</tr></thead>
          <tbody>{markets.map(([id, row]) => <tr key={id} data-market={id}>
            <td>{sportFor(id)}</td><td title={row.description}>{MARKET[id] ?? (row.description || id)}</td><td>{count(row.n_files)}</td><td>{count(row.n_rows)}</td>
            <td>{score(row.model_brier)}</td><td>{score(row.market_brier)}</td><td>{signed(row.brier_gap_model_minus_market)}</td>
            <td>{row.scored ? baselineFor(id).toFixed(4) : "Not scored"}</td><td>{score(row.model_ece)}</td><td>{score(row.market_ece)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p>A drawn international soccer match is scored as 0.5, so a constant 50% forecast scores {baselineFor("soccer_match").toFixed(4)} on the repaired soccer forecasts, not 0.2500.{worseThanConstant.length ? ` The model scores worse than that constant forecast on ${worseThanConstant.map(([id]) => (id === "soccer_match" ? "international soccer" : sportFor(id))).join(" and ")}.` : ""}{unscored.length ? ` ${unscored.map(([id]) => (id === "mlb_total" ? "MLB run totals" : id)).join(", ")} are not scored because those recordings carry no final result.` : ""}</p>
    </Depth>
  );
}

export function InPlayRecord({ figures }: { figures: CanonicalFigure[] }) {
  if (!figures.length) return null;
  return (
    <Depth id="record-h" title="Older in-play results, kept as a record">
      <p>These rows were measured before the data repair, on recordings that later failed a check of how prices and games were joined. Their intervals describe those recordings, not the repaired ones above. I keep them because they were published. {figures.every((f) => f.ci95 && f.ci95[0] > 0) ? "In every one of them the model scores worse than the in-play price, and the interval excludes zero." : null}</p>
      <Fold summary={`The ${figures.length} older rows, with intervals and notes`}>
      <CalibrationVerdictTable figures={figures} label="Older in-play results, scrollable table" caption="In-play model against the Kalshi price, before the data repair. Brier: lower is better. The interval resamples whole games." />
      </Fold>
    </Depth>
  );
}
