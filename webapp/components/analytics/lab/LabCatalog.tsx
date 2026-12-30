// Every dataset of the measurement lab in one table, readable without opening the tool.
import { humanize, sourceUrl, SPORTS } from "@/lib/analytics/dashboardTypes";
import type { CatalogRow } from "@/lib/analytics/measurementRanges";
import { RangeCells } from "./RangeStrip";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const sportName = (sport: string) => sport === "all" ? "Several sports" : SPORTS.find(item => item.id === sport)?.label || humanize(sport);

export function LabCatalog({ rows }: { rows: CatalogRow[] }) {
  if (!rows.length) return null;
  const published = rows.filter(row => row.rows > 0), total = rows.reduce((sum, row) => sum + row.rows, 0);
  return <section id="catalogue" className="cv-panel ranges" aria-labelledby="lab-catalogue-title">
    <h2 id="lab-catalogue-title">{published.length} of {rows.length} datasets hold rows: {total.toLocaleString("en-US")} in all</h2>
    <p className="ranges-note">Each line shows the first measurement of one dataset. In the drawing, the line runs from the lowest to the highest row, the box holds the middle half, and the tick is the median. Every drawing has its own scale, so compare within a line only. The rows are the published subset, not a whole league. Some datasets publish only their top and bottom rows. Those lines show the two ends and no median.</p>
    <details className="ranges-fold"><summary>Show all {rows.length} datasets in one table</summary><div className="ranges-scroll" role="region" aria-label="Measurement datasets" tabIndex={0} data-scroll-region=""><table>
      <thead><tr><th scope="col">Dataset</th><th scope="col">Rows</th><th scope="col">Middle half</th><th scope="col">Median</th><th scope="col">Lowest</th><th scope="col">Highest</th><th scope="col">Source</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.id}>
        <th scope="row"><a href={`${BASE}/analytics/lab/?dataset=${encodeURIComponent(row.id)}`}>{row.title}</a><small>{sportName(row.sport)} / {row.field.label}{row.underReview ? " / under review" : ""}</small></th>
        <td data-label="Rows">{row.range && row.range.summary.measured !== row.rows ? `${row.range.summary.measured} of ${row.rows}` : row.rows}</td>
        {row.range ? <RangeCells range={row.range} extremesOf={row.extremesOf} /> : <td colSpan={4} data-label="Summary">{row.reason}</td>}
        <td data-label="Source"><a href={sourceUrl(row.source)}>{row.source}.json</a><small>{row.date ? `as of ${row.date}` : "date not published"}</small></td>
      </tr>)}</tbody>
    </table></div></details>
  </section>;
}
