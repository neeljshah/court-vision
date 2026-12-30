import { Figure } from "@/components/analytics/charts/Figure";
import { linear } from "@/components/analytics/charts/scale";
import type { DependenceSide, DependenceSport } from "@/lib/analytics/observationDependence";
import type { DateKind } from "@/lib/analytics/artifactProvenance";

const SOURCE = "public/data/showcase/residual_autocorrelation.json";

function sportLabel(sport: string): string {
  if (sport === "mlb") return "MLB";
  if (sport === "soccer_intl") return "International soccer";
  return sport.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function percent(value: number | null): string {
  return value === null ? "Not published" : `${(value * 100).toFixed(1)}%`;
}

function skipped(side: DependenceSide): string {
  return `low rows ${side.skipped.lowN}; flat residuals ${side.skipped.flat}`;
}

// Upper-inclusive ranges that narrow toward 1, where most values fall and the dots overlap.
const RANGES: Array<[string, number, number]> = [["0.5 or lower", -Infinity, 0.5], ["0.5 to 0.9", 0.5, 0.9], ["0.9 to 0.95", 0.9, 0.95], ["0.95 to 0.99", 0.95, 0.99], ["above 0.99", 0.99, Infinity]];

// Most games sit between 0.8 and 1, so that range gets the whole axis. Games below it are counted and
// drawn in a pile of their own, left of a gap: none is dropped.
const LOW = 0.8;
const COLUMNS = 36;
const DOT = 6.4;
const LEFT = 62;
const WIDTH = 246;
const column = (value: number) => (value < LOW ? -1 : Math.min(COLUMNS - 1, Math.floor(((value - LOW) / (1 - LOW)) * COLUMNS)));

/** Each game's column and its place in that column's stack. The low pile is two dots wide. */
export function stackDots(values: number[]): Array<{ column: number; level: number }> {
  const filled = new Map<number, number>();
  return values.map((value) => {
    const key = column(value);
    const level = filled.get(key) ?? 0;
    filled.set(key, level + 1);
    return { column: key, level };
  });
}

function DotStrip({ sport, side, height }: { sport: string; side: DependenceSide; height: number }) {
  const color = side.side === "model" ? "var(--series-1)" : "var(--series-2)";
  const x = linear(LOW, 1, LEFT, LEFT + WIDTH);
  const floor = height - 30;
  const low = side.values.filter((value) => value < LOW).length;
  return <div className="od-strip" data-side={side.side} data-series-count={side.values.length}>
    <p><span className={`od-key od-key-${side.side}`} />{side.side === "model" ? "Model" : "Market"}: {side.nGames.toLocaleString("en-US")} games</p>
    <svg viewBox={`0 0 320 ${height}`} role="img" aria-label={`${sportLabel(sport)} ${side.side} residual autocorrelation distribution, axis from ${LOW} to 1; ${low} games below ${LOW} are drawn apart on the left`}>
      <line x1={LEFT} x2={LEFT + WIDTH} y1={floor} y2={floor} className="od-axis" /><line x1="8" x2="44" y1={floor} y2={floor} className="od-axis" />
      <line x1={x(0.9)} x2={x(0.9)} y1="6" y2={floor + 5} className="od-threshold" />
      {stackDots(side.values).map((dot, index) => <circle key={`${side.side}-${index}`} r="2.9" fill={color}
        cx={dot.column < 0 ? 22.5 + (dot.level % 2) * 7 : LEFT + ((dot.column + 0.5) * WIDTH) / COLUMNS} cy={floor - 4 - (dot.column < 0 ? Math.floor(dot.level / 2) : dot.level) * DOT} />)}
      <text x="26" y={height - 13} textAnchor="middle">under</text><text x="26" y={height - 1} textAnchor="middle">{LOW}</text>
      {[0.8, 0.85, 0.9, 0.95, 1].map((tick) => <text key={tick} x={x(tick)} y={height - 13} textAnchor="middle">{tick}</text>)}
    </svg>
    <p className="od-strip-meta">Median <span>{side.median?.toFixed(4) ?? "Not published"}</span>; above 0.9 <span>{percent(side.shareAbovePointNine)}</span></p>
    <p className="od-strip-meta">Games by range: {RANGES.map(([label, low, high]) => `${label}: ${side.values.filter(value => value > low && value <= high).length}`).join("; ")}.</p>
  </div>;
}

/** One height for both sides of a sport, so equal stacks mean equal counts. */
function stripHeight(sport: DependenceSport): number {
  const levels = sport.sides.flatMap((side) => stackDots(side.values).map((dot) => (dot.column < 0 ? Math.floor(dot.level / 2) : dot.level) + 1));
  return Math.max(90, Math.ceil(Math.max(0, ...levels) * DOT) + 44);
}

export function ObservationDependence({ sports, asOf, dateKind = "source" }: { sports: DependenceSport[]; asOf?: string; dateKind?: DateKind }) {
  return <>
    {sports.map((sport) => <section className="od-sport" key={sport.sport} aria-labelledby={`od-${sport.sport}`}>
      <h2 id={`od-${sport.sport}`}>{sportLabel(sport.sport)}</h2>
      <p className="od-sport-meta">Published corpus: {sport.nRecords?.toLocaleString() ?? "Not published"} ticks across {sport.nSeries?.toLocaleString() ?? "Not published"} candidate series.</p>
      <Figure source={SOURCE} asOf={asOf || "published snapshot"} dateKind={dateKind} title={`${sportLabel(sport.sport)} within-game distributions`} subtitle="Each dot is one eligible game-side series. Model and market are separate populations; dots are not paired. The axis runs from 0.8 to 1, where most games are; games under 0.8 are piled on the left. Dots stack where games have nearly the same value, so a tall stack means many games." verdict="descriptive_only" denominator={sport.sides.map((side) => `${side.side === "model" ? "Model" : "Market"}: ${side.nGames.toLocaleString("en-US")} eligible series`).join("; ")}>
        <div className="od-strips">{sport.sides.map((side) => <DotStrip key={side.side} sport={sport.sport} side={side} height={stripHeight(sport)} />)}</div>
      </Figure>
    </section>)}
    <section className="od-summary" aria-labelledby="od-summary-title">
      <h2 id="od-summary-title">Published-series summary</h2>
      <p>Formula: median is the middle value after sorting each side&apos;s published array; share above 0.9 = count(rho &gt; 0.9) / eligible series. Each side remains a separate population.</p>
      <div role="region" aria-label="Observation dependence summary" data-scroll-region tabIndex={0} className="od-table-wrap">
        <table className="pa-stack" role="table"><thead><tr><th scope="col">Sport</th><th scope="col">Side</th><th scope="col">Eligible series</th><th scope="col">Median autocorr</th><th scope="col">Share above 0.9</th><th scope="col">Skipped</th></tr></thead><tbody role="rowgroup">
          {sports.flatMap((sport) => sport.sides.map((side) => <tr key={`${sport.sport}-${side.side}`} role="row"><th scope="row" role="rowheader">{sportLabel(sport.sport)}</th><td role="cell" data-label="Side">{side.side === "model" ? "Model" : "Market"}</td><td role="cell" data-label="Eligible series">{side.nGames.toLocaleString("en-US")}</td><td role="cell" data-label="Median">{side.median?.toFixed(4) ?? "Not published"}</td><td role="cell" data-label="Share above 0.9">{percent(side.shareAbovePointNine)}</td><td role="cell" data-label="Skipped">{skipped(side)}</td></tr>))}
        </tbody></table>
      </div>
    </section>
  </>;
}
