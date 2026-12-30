// CalibrationDecomposition -- the Brier decomposition table after the reliability diagram (Murphy:
// reliability, resolution, uncertainty; P4.2). Computed at build time from the published
// calibration_stability.json bins; the published Brier is printed beside the binned total.
import type { ReliabilityBin, ReliabilitySeries } from "@/lib/analytics/calibrationReliability";

export type Decomposition = { reliability: number; resolution: number; uncertainty: number; total: number; n: number };

/** Binned Murphy decomposition; within-bin variance is not in the bins, so total is approximate. */
export function decompose(bins: ReliabilityBin[]): Decomposition | null {
  const ok = bins.filter((b) => b.n != null && b.meanP != null && b.meanY != null) as
    (ReliabilityBin & { n: number; meanP: number; meanY: number })[];
  const n = ok.reduce((s, b) => s + b.n, 0);
  if (!n) return null;
  const ybar = ok.reduce((s, b) => s + b.n * b.meanY, 0) / n;
  const reliability = ok.reduce((s, b) => s + b.n * (b.meanP - b.meanY) ** 2, 0) / n;
  const resolution = ok.reduce((s, b) => s + b.n * (b.meanY - ybar) ** 2, 0) / n;
  const uncertainty = ybar * (1 - ybar);
  return { reliability, resolution, uncertainty, total: reliability - resolution + uncertainty, n };
}

const SPORT: Record<string, string> = { mlb: "MLB", soccer_intl: "International soccer" };
const f4 = (v: number | null | undefined) => (v == null ? "not published" : v.toFixed(4));

export function CalibrationDecomposition({ series }: { series: ReliabilitySeries[] }) {
  return (
    <div className="calibration-table-wrap" role="region" aria-label="Brier decomposition, scrollable" data-scroll-region tabIndex={0}>
      <table className="calibration-table cal-num">
        <caption>Brier decomposition by sport and series (Brier and reliability: lower is better; resolution: higher is better. A constant 50% forecast scores 0.2500 on MLB and about 0.2156 on international soccer, where a draw is graded 0.5)</caption>
        <thead>
          <tr><th scope="col">Sport</th><th scope="col">Series</th><th scope="col">Reliability</th><th scope="col">Resolution</th>
            <th scope="col">Uncertainty</th><th scope="col">Binned total</th><th scope="col">Published Brier</th><th scope="col">Forecasts</th></tr>
        </thead>
        <tbody>
          {series.map((s) => {
            const d = decompose(s.bins);
            return (
              <tr key={`${s.sport}-${s.side}`}>
                <td>{SPORT[s.sport] ?? s.sport}</td><td>{s.side === "model" ? "Model" : "Market"}</td>
                <td>{f4(d?.reliability)}</td><td>{f4(d?.resolution)}</td><td>{f4(d?.uncertainty)}</td>
                <td>{f4(d?.total)}</td><td>{f4(s.diagnostics.brier)}</td><td>{d ? d.n.toLocaleString("en-US") : "--"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
