// The published figures of one analysis at a glance: every field, or the first field per population.
import { analysisRanges, MIN_ROWS } from "@/lib/analytics/measurementRanges";
import type { ResearchAnalysis } from "@/lib/analytics/researchTypes";
import { noticesForModules } from "@/lib/analytics/dataIntegrity";
import { RangeCells } from "./RangeStrip";

export function AnalysisRanges({ analysis }: { analysis: ResearchAnalysis }) {
  const { byPopulation, rows } = analysisRanges(analysis);
  if (!rows.length) return null;
  const review = noticesForModules([analysis.source, ...(analysis.sources || []).map(source => source.id)]).some(notice => notice.status === "under-review");
  return <section id="ranges" className="cv-panel ranges" aria-labelledby="analysis-ranges-title">
    <h2 id="analysis-ranges-title">{byPopulation ? `${rows[0].field.label}, one group at a time` : "Every measurement at a glance"}</h2>
    <p className="ranges-note">{byPopulation ? "These rows come from groups that should not be ranked together, so each group has its own line." : `Each line covers one measurement over the ${analysis.rows.length.toLocaleString("en-US")} published rows.`} The line runs from the lowest to the highest row, the box holds the middle half, and the tick is the median. Every drawing has its own scale. These are the published rows only, each counted once. Lines with fewer than {MIN_ROWS} values, or with one value throughout, are left out.{review ? " A source of this analysis is under review; see the notice at the top." : ""}</p>
    <div className="ranges-scroll" role="region" aria-label="Measurement ranges" tabIndex={0} data-scroll-region=""><table>
      <thead><tr><th scope="col">{byPopulation ? "Group" : "Measurement"}</th><th scope="col">Rows</th><th scope="col">Middle half</th><th scope="col">Median</th><th scope="col">Lowest</th><th scope="col">Highest</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.id}><th scope="row">{row.label}</th>
        <td data-label="Rows">{row.summary.missing ? `${row.summary.measured} of ${row.summary.total}` : row.summary.measured}</td><RangeCells range={row} /></tr>)}</tbody>
    </table></div>
  </section>;
}
