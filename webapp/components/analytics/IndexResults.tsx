// IndexResults.tsx -- the results band at the top of /analytics/: five cards, each with one finding,
// one small chart, its sample and its date. Every figure comes from indexResults.server.ts or, for the
// recorded tests, from StartHere.tsx. Server component; charts are HTML and plain SVG.
import type { ReactNode } from "react";
import Link from "next/link";
import { CheckpointCurves } from "./findings/CheckpointCurves";
import { RejectedStrip } from "./StartHere";
import { gapResult, inplayResult, otherCounts, patternResult } from "./indexResults.server";
import styles from "./IndexResults.module.css";

const n = (x: number) => x.toLocaleString("en-US");
const signed = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(4)}`;

function Card({ id, title, children, sample, href, link }: { id: string; title: string; children: ReactNode; sample: ReactNode; href: string; link: string }) {
  return (
    <article className="an-panel" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {children}
      <p className="an-meta">{sample}</p>
      <p className="an-more"><Link href={href} prefetch={false}>{link}</Link></p>
    </article>
  );
}

/** Known limits of two rows, by CANONICAL_FIGURES key. The sentences are those of CalibrationVerdictTable.tsx, copied
    so this page does not load that table's scripts; IndexResults.test.tsx fails if the two differ. */
const ROW_NOTES: Record<string, { mark: string; text: string }> = {
  soccer_ou25_pregame_vs_close: { mark: "(1)", text: "Provisional. The model's league goal average was updated match by match, so a forecast could use results of matches played earlier on the same day. No corrected run is published yet." },
  nba_ml_pregame_vs_close_shin: { mark: "(2)", text: "NBA reference price: its capture time is unverified, so it may not be the last price before the start." },
};

function GapCard() {
  const g = gapResult();
  if (!g.rows.length) return null;
  const provisional = g.rows.some((r) => r.key === "soccer_ou25_pregame_vs_close" && r.lo > 0);
  const title = g.allWorse
    ? "Before the game, no forecast scored better than the closing price"
    : "Forecasts before the game, against the closing price";
  return (
    <Card id="res-gap" title={title} href="/analytics/calibration/" link="Every comparison with the market"
      sample={`${g.rows.map((r) => `${r.label} ${n(r.n)} games`).join(", ")}. File dated ${g.asOf}.`}>
      <p className="an-text">
        The closing price was clearly better in {g.behind} of {g.rows.length} markets{provisional ? "; the soccer result is provisional" : ""}. Where the line crosses zero, the sample cannot tell the two apart.
      </p>
      <ul className={styles.forest} aria-label="Brier score of the model minus the closing price, with 95% intervals">
        {g.rows.map((r) => (
          <li key={r.key}>
            <span className={styles.name}>{r.label}{ROW_NOTES[r.key] ? ` ${ROW_NOTES[r.key].mark}` : ""}</span>
            <span className={styles.track} aria-hidden="true">
              <i className={styles.zero} style={{ left: `${g.at(0)}%` }} />
              <i className={styles.interval} style={{ left: `${g.at(r.lo)}%`, width: `${g.at(r.hi) - g.at(r.lo)}%` }} />
              <i className={styles.point} style={{ left: `${g.at(r.gap)}%` }} />
            </span>
            <span className={styles.value}>{signed(r.gap)} <small>[{signed(r.lo)}, {signed(r.hi)}]</small></span>
          </li>
        ))}
      </ul>
      <div className={styles.axis} aria-hidden="true">
        {g.ticks.map((t) => <span key={t} style={{ left: `${g.at(t)}%` }}>{t === 0 ? "0" : `+${t.toFixed(2)}`}</span>)}
      </div>
      <p className="an-note">Brier score, model minus closing price, with its 95% interval. Right of zero: the closing price scored better.</p>
      {g.rows.map((r) => ROW_NOTES[r.key] && <p key={r.key} className="an-note">{ROW_NOTES[r.key].mark} {ROW_NOTES[r.key].text}</p>)}
    </Card>
  );
}

const W = 360, H = 190, L = 40, R = 8, T = 26, B = 38;

function InplayCard() {
  const d = inplayResult();
  if (!d || d.innings.length < 2) return null;
  const top = Math.ceil(Math.max(...d.innings.flatMap((r) => [r.model, r.market])) * 10) / 10;
  const x = (i: number) => L + ((i - d.innings[0].inning) / (d.innings.at(-1)!.inning - d.innings[0].inning)) * (W - L - R);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const path = (k: "model" | "market") => d.innings.map((r) => `${x(r.inning).toFixed(1)},${y(r[k]).toFixed(1)}`).join(" ");
  const grid = Array.from({ length: Math.round(top * 10) + 1 }, (_, i) => i / 10);
  const text = `MLB Brier score by inning. ${d.innings.map((r) => `Inning ${r.inning}: model ${r.model.toFixed(3)}, market ${r.market.toFixed(3)}`).join(". ")}.`;
  return (
    <Card id="res-inplay" title={`During MLB games, the market was closer in ${d.behind} of ${d.innings.length} innings`} href="/analytics/m/info_arrival_curve/" link="Every checkpoint, both sports"
      sample={`${n(d.prices)} paired prices, innings ${d.innings[0].inning} to ${d.innings.at(-1)!.inning}${d.games ? `, from a set of ${n(d.games)} games` : ""}. File dated ${d.asOf}.`}>
      <p className="an-text">
        The gap is smallest in the last inning drawn. International soccer is my weakest result: the market was closer at {d.soccerBehind} of {d.soccerAll} checkpoints{d.soccerGames ? `, on only ${n(d.soccerGames)} games` : ""}.
      </p>
      <p className={styles.legend} aria-hidden="true"><span><i className={styles.keyMarket} />Market price</span><span><i className={styles.keyModel} />Model</span></p>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.lines} role="img" aria-label={text}>
        {grid.map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className={styles.grid} /><text x={L - 6} y={y(v) + 4} textAnchor="end">{v.toFixed(1)}</text></g>
        ))}
        <text x={0} y={12}>Brier score</text>
        {d.innings.map((r) => <text key={r.inning} x={x(r.inning)} y={H - B + 16} textAnchor="middle">{r.inning}</text>)}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle">Inning</text>
        <polyline points={path("market")} className={styles.market} />
        <polyline points={path("model")} className={styles.model} />
        {d.innings.map((r) => <circle key={r.inning} cx={x(r.inning)} cy={y(r.model)} r={3} className={styles.dot} />)}
      </svg>
      <p className="an-note">Brier score, lower is better. No interval is published for these points, and extra innings are left out because they hold few prices.
        {d.allPrices ? ` The calibration page counts ${n(d.allPrices)} prices for these games: ${n(d.extra)} of the difference are extra innings, and the file does not explain the other ${n(d.allPrices - d.prices - d.extra)}.` : ""}</p>
    </Card>
  );
}

function SoccerCard() {
  const d = inplayResult();
  if (!d || d.minutes.length < 2) return null;
  const last = d.minutes.at(-1)!;
  return (
    <Card id="res-soccer" title={`During soccer games, my model scored worse than the score alone at ${d.scoreOnlyAheadOfModel} of ${d.minutes.length} checkpoints`} href="/analytics/findings/forecast-life/" link="What each part of a forecast adds"
      sample={`${d.soccerGames ? `${n(d.soccerGames)} international games. ` : ""}File dated ${d.asOf}.`}>
      <p className="an-text">
        The dotted line is a fixed curve on the score difference: it knows neither the teams nor the clock. The market price also scores worse than that line, at {d.scoreOnlyAheadOfMarket} of the {d.minutes.length} checkpoints. With this few games, read all three lines with care.
      </p>
      <CheckpointCurves panels={[{ name: "International soccer", unit: "Match minute", rows: d.minutes }]} />
      <details className={styles.values}><summary>Show the {d.minutes.length} checkpoints as a table</summary>
        <table><caption className="sr-only">Brier score by match minute, international soccer</caption>
          <thead><tr>{["Minute", "Rows", "Market", "Model", "Score only"].map((head) => <th key={head} scope="col">{head}</th>)}</tr></thead>
          <tbody>{d.minutes.map((r) => <tr key={r.label}><th scope="row">{r.label}</th><td>{n(r.n)}</td>{[r.market, r.model, r.naive].map((v, i) => <td key={i}>{v.toFixed(3)}</td>)}</tr>)}</tbody>
        </table>
      </details>
      <p className="an-note">The number of rows falls to {n(last.n)} at minute {last.label}. A draw is scored as half a win.</p>
    </Card>
  );
}

function PatternCard() {
  const p = patternResult();
  if (!p) return null;
  const o = otherCounts();
  return (
    <Card id="res-patterns" title={`${n(p.confirmed)} of ${n(p.tested)} checks of known sports patterns held up`} href="/analytics/m/mechanism_survival/" link="The checks by sport and type"
      sample={`${n(p.tested)} checks that could be tested, repeat runs included. ${p.asOf ? `File dated ${p.asOf}.` : "The file carries no date."}`}>
      <p className="an-text">These are patterns such as rest, matchup and surface effects, looked for in recorded games. A pattern that holds is not a better forecast.</p>
      <ul className={styles.bars} aria-label="Share of checks that held up, by sport">
        {p.sports.map((s) => (
          <li key={s.sport}>
            <span className={styles.name}>{s.sport}</span>
            <span className={styles.bar} aria-hidden="true"><i style={{ width: `${(s.confirmed / s.tested) * 100}%` }} /></span>
            <span className={styles.value}>{Math.round((s.confirmed / s.tested) * 100)}% <small>{n(s.confirmed)} of {n(s.tested)}</small></span>
          </li>
        ))}
      </ul>
      <div className={styles.barAxis} aria-hidden="true"><span>0%</span><span>50%</span><span>100%</span></div>
      <p className="an-note">Share of checks recorded as confirmed or replicated. A full bar would be every check.</p>
      {o ? <p className="an-note">Other pages count other things. By idea, on its latest result: {n(o.familiesHeld)} of {n(o.families)} held. By recorded run, untestable ones included: {n(o.runsHeld)} of {n(o.runs)}. With a fifth ledger of paired signals added: {n(o.ledgerHeld)} confirmed and {n(o.ledgerNull)} with no effect.</p> : null}
    </Card>
  );
}

export function IndexResults() {
  return (
    <section id="results" aria-labelledby="results-h" className="an-section">
      <h2 id="results-h">The results in five pictures</h2>
      <div className={styles.band}>
        <GapCard />
        <InplayCard />
        <SoccerCard />
        <RejectedStrip />
        <PatternCard />
      </div>
    </section>
  );
}
