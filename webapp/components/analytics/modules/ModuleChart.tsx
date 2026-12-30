// ModuleChart.tsx -- the picture for a source that has no chart file (moduleCharts.ts says what is drawn).
import { RowChart } from "@/components/charts/RowChart";
import { moduleChart } from "./moduleCharts";

/** `table` adds the drawn numbers as a folded table; its styles come from ModuleDetail. */
export function ModuleChart({ id, artifact, table = false }: { id: string; artifact: Record<string, unknown> | null | undefined; table?: boolean }) {
  const chart = moduleChart(id, artifact);
  if (!chart) return null;
  return <section className="module-chart" aria-labelledby={`chart-${id}`} style={{ margin: "28px 0", maxWidth: 860 }}>
    <h2 id={`chart-${id}`} className="overline" style={{ marginBottom: 8 }}>The main numbers as a chart</h2>
    <RowChart id={`module-${id}`} {...chart} />
    {table && <details style={{ marginTop: 8 }}><summary style={{ padding: "12px 0", color: "var(--accent)", fontSize: 14, cursor: "pointer" }}>The same numbers as a table</summary>
      <div className="mv-data-figure" role="region" tabIndex={0} aria-label="Charted numbers (scrollable table)" data-scroll-region><table>
        <caption style={{ textAlign: "left", fontSize: 13, paddingBottom: 6 }}>{chart.axisLabel}</caption>
        <thead><tr><th scope="col">Row</th>{chart.rows[0].points.map((point) => <th scope="col" key={point.name}>{point.name}</th>)}{chart.rows[0].sub && <th scope="col">Sample</th>}</tr></thead>
        <tbody>{chart.rows.map((row) => <tr key={row.key}><th scope="row">{row.label}</th>{row.points.map((point) => <td key={point.name}>{chart.signed && point.value > 0 ? "+" : ""}{(chart.format ?? String)(point.value)}</td>)}{row.sub && <td>{row.sub}</td>}</tr>)}</tbody>
      </table></div></details>}
  </section>;
}
