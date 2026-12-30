// Charts of the research loop: how many ideas were tested, rejected and shipped, by unit, by sport,
// by test stage and over time. Server component; every figure comes in through LoopCounts.
import { claimFamilyLabel, type ClaimHistoryLedger } from "@/lib/analytics/claimHistory";
import type { CountRow, LoopCounts } from "@/lib/analytics/researchLoopCounts.server";

const n = (value: number) => value.toLocaleString("en-US");
const share = (part: number, total: number) => `${(part / total * 100).toFixed(0)}%`;

function StackedRow({ row }: { row: CountRow }) {
  return <li className="lc-row">
    <p><strong>{row.label}</strong> <span>{n(row.total)} {row.unit}</span></p>
    <div className="lc-bar" aria-hidden="true">{row.parts.filter(part => part.count > 0).map(part =>
      <i key={part.label} className={`lc-${part.key}`} style={{ flexGrow: part.count }} />)}</div>
    <ul className="lc-key">{row.parts.map(part => <li key={part.label}><i aria-hidden="true" className={`lc-${part.key}`} /><b>{n(part.count)}</b> {part.label}</li>)}</ul>
  </li>;
}

/** Claims filed under held although their verdict says the pattern was an artifact. */
export function LoopCountCharts({ counts, artifactOnly }: { counts: LoopCounts; artifactOnly: ClaimHistoryLedger["families"] }) {
  if (!counts.rows.length) return null;
  const { catalog, rows, bySport } = counts;
  const names = artifactOnly.map(claimFamilyLabel).join(", ");
  const artifactNote = artifactOnly.length ? ` The held count includes ${n(artifactOnly.length)} that is not a finding (${names}): its verdict, ARTIFACT CONFIRMED, says the pattern came from how the data were selected.` : "";
  const artifactSports = bySport.filter(row => artifactOnly.some(family => family.sport === row.id)).map(row => row.label).join(", ");
  return <section id="counts" aria-labelledby="lc-counts" className="lc">
    <h2 id="lc-counts">{catalog ? `${n(catalog.tested)} signal classes tested, ${n(catalog.shipped)} shipped` : "Ideas tested and rejected"}</h2>
    <p className="lc-lede">The project counts its ideas in three ways. The bars use different units, so do not add them up. Each bar is the full length of its own total.</p>
    <figure><ul className="lc-rows">{rows.map(row => <StackedRow key={row.id} row={row} />)}</ul>
      <p className="lc-axis">Bar length: share of the row&apos;s own total, from 0% to 100%</p>
      <figcaption>A claim that held describes past games in one local test.{artifactNote} A gate run that passed is one recorded run, not a shipped signal. Many runs repeat the same signal. For the signal classes only the verdicts were kept, not the test statistics. Files: {rows.map((row, i) => <span key={row.id}>{i ? ", " : ""}<code>{row.source}</code></span>)}.</figcaption>
    </figure>
    {bySport.length ? <figure id="by-sport"><h3>In {n(bySport.filter(row => row.parts[0].count * 2 < row.total).length)} of {n(bySport.length)} sports, fewer than half of the claims held</h3>
      <ul className="lc-rows">{bySport.map(row => <StackedRow key={row.id} row={row} />)}</ul>
      <p className="lc-axis">Bar length: share of the sport&apos;s own claim families, from 0% to 100%</p>
      <figcaption>Claim families by sport and latest result: {bySport.map(row => `${row.label} ${share(row.parts[0].count, row.total)}`).join(", ")} held. Halves and seasons of one idea count as separate families, so the shares do not rank the sports.{artifactNote && artifactSports ? ` The held count for ${artifactSports} includes the one that is not a finding (${names}, ARTIFACT CONFIRMED).` : ""}</figcaption>
    </figure> : null}
  </section>;
}

export function RejectionCharts({ counts }: { counts: LoopCounts }) {
  const { stages, cumulative, rejectRows } = counts;
  if (!stages.length || !rejectRows) return null;
  const top = stages[0], first = cumulative[0], last = cumulative[cumulative.length - 1];
  const W = 640, H = 220, L = 64, R = 12, T = 34, B = 36;
  const time = (date: string) => Date.parse(`${date}T00:00:00Z`);
  const x = (date: string) => L + (time(date) - time(first.date)) / Math.max(1, time(last.date) - time(first.date)) * (W - L - R);
  const y = (count: number) => H - B - count / last.count * (H - T - B);
  return <div className="lc">
    <figure><h3>{n(top.count)} of {n(rejectRows)} rejected or deferred runs come from one kind of test</h3>
      <ul className="lc-stages">{stages.map(stage => <li key={stage.label}><span>{stage.label}</span><i aria-hidden="true"><b style={{ width: `${Math.max(stage.count / top.count * 100, .6)}%` }} /></i><strong>{n(stage.count)}</strong></li>)}</ul>
      <p className="lc-axis">Bar length: number of recorded runs, from 0 to {n(top.count)}</p>
      <figcaption>Reject and defer rows by the kind of test named in the recorded reason (n = {n(rejectRows)}). The largest group runs the same signals again on data available at the time. It counts runs, not separate ideas. File: <code>reject_graveyard.json</code>.</figcaption>
    </figure>
    {cumulative.length > 1 ? <figure className="lc-side"><h3>Rejected or deferred runs on record grew to {n(last.count)} by {last.date}</h3>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Cumulative reject and defer rows: ${cumulative.map(point => `${point.date} ${point.count}`).join(", ")}`}>
        {[0, .5, 1].map(part => <g key={part}><line x1={L} x2={W - R} y1={y(last.count * part)} y2={y(last.count * part)} /><text x={L - 6} y={y(last.count * part) + 4} textAnchor="end">{n(Math.round(last.count * part))}</text></g>)}
        <path d={cumulative.map((point, i) => i ? `H${x(point.date).toFixed(1)}V${y(point.count).toFixed(1)}` : `M${x(point.date).toFixed(1)} ${y(point.count).toFixed(1)}`).join("")} />
        <text x={L} y={22}>Runs on record</text><text x={(L + W - R) / 2} y={H - 8} textAnchor="middle">Date recorded</text>
        <text x={L} y={H - 8}>{first.date}</text><text x={W - R} y={H - 8} textAnchor="end">{last.date}</text>
      </svg>
      <figcaption>Total reject and defer rows (vertical) by date recorded (horizontal), {n(cumulative.length)} dates with a new row. The published record ends on {last.date}.</figcaption>
    </figure> : null}
  </div>;
}
