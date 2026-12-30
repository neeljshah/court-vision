// How old the sources behind the answers are, and which sport they cover. Counts only, from askCoverage.
import { barScale, type AskCoverage, type AskCount } from "@/lib/analytics/askTopics";
import "./ask-workspace.css";

const n = (value: number) => value.toLocaleString("en-US");

function Bars({ title, note, rows }: { title: string; note: string; rows: AskCount[] }) {
  const bars = barScale(rows.map(row => row.count));
  return <div className="ask-split-panel">
    <h3>{title}</h3>
    <dl>{rows.map(row => <div key={row.label}><dt>{row.label}</dt>
      <dd><i aria-hidden="true"><b className={row.count === bars.cutAt ? "is-cut" : undefined} style={{ width: `${bars.width(row.count)}%` }} /></i><strong>{n(row.count)}</strong></dd></div>)}</dl>
    <p className="ask-note">Bar length: number of answers, starting at 0. {note}{bars.cutAt ? ` The bar with two gaps is cut short: on the scale of the others it would be about ${bars.times.toFixed(0)} times as long.` : ""}</p>
  </div>;
}

export function AskCoverageBars({ coverage }: { coverage: AskCoverage }) {
  const { months, sports, total, undated } = coverage;
  if (!months.length || !sports.length) return null;
  const dated = months.reduce((sum, month) => sum + month.count, 0);
  const top = months.reduce((best, month) => month.count > best.count ? month : best);
  return <section className="ask-topics" id="sources" aria-labelledby="ask-sources-title">
    <h2 id="ask-sources-title">{n(top.count)} of the {n(total)} answers use a source dated {top.label}</h2>
    <p className="ask-note">Nothing here is live. An answer is as old as the file it quotes, so check the date on its card before you use a figure.</p>
    <div className="ask-split">
      <Bars title="Answers by month of the source" rows={months}
        note={`${n(dated)} answers have an exact date, oldest month first. ${n(undated)} have none, and ${n(total - dated - undated)} name only a month, a season or a period. The date is the one the file records, which is not always the date of its last game.`} />
      <Bars title="Answers by sport" rows={sports}
        note="Counted from each answer's sport label. An answer about two sports counts in both. Most of the player and team counts come from profiles, which repeat one sentence form." />
    </div>
  </section>;
}
