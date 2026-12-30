// HoldoutChart -- one forecast checked end to end: ten equal groups of matches, forecast against
// what happened, for my model and for the closing price. Data: holdoutBins.server.ts.
import { SoccerFault } from "@/components/home/SoccerFault";
import { githubDoc } from "@/components/shell/nav";
import { HOLDOUT_CARD, loadHoldout, reach, worstMiss, type Bin } from "./holdoutBins.server";

const pc = (v: number) => `${(100 * v).toFixed(0)}%`;
const SERIES = [
  { key: "close", name: "Closing price", ink: "hsl(var(--s-market))" },
  { key: "model", name: "My model", ink: "hsl(var(--s-model))" },
] as const;

/** The figure alone; /verify/ shows it too. Its axes span the data, not 0 to 1. */
export function HoldoutFigure() {
  const d = loadHoldout();
  const all = [...d.reliability.model, ...d.reliability.close].flatMap((b) => [b.mean_p, b.observed_rate]);
  const lo = Math.floor(Math.min(...all) * 10) / 10, hi = Math.ceil(Math.max(...all) * 10) / 10;
  const X = (v: number) => 46 + (330 * (v - lo)) / (hi - lo);
  const Y = (v: number) => 292 - (270 * (v - lo)) / (hi - lo);
  const ticks = Array.from({ length: Math.round((hi - lo) * 10) + 1 }, (_, i) => lo + i / 10);
  const [m, c] = [reach(d.reliability.model), reach(d.reliability.close)];
  const wider = c[1] - c[0] > m[1] - m[0];
  const mark = (s: (typeof SERIES)[number], b: Bin) => s.key === "model"
    ? <circle key={b.mean_p} cx={X(b.mean_p)} cy={Y(b.observed_rate)} r={5} fill={s.ink} />
    : <rect key={b.mean_p} x={X(b.mean_p) - 4.5} y={Y(b.observed_rate) - 4.5} width={9} height={9} fill={s.ink} />;
  return (
      <figure className="m-0 mt-3 grid gap-4 border border-border bg-card p-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" data-testid="holdout-chart">
        <div>
          <h3 className="m-0 text-base font-semibold text-foreground">
            {wider ? "The closing price tells matches apart better than my model" : "My model spreads its forecasts at least as widely as the closing price"}
          </h3>
          <svg viewBox="0 0 390 330" role="img" className="mt-2 h-auto w-full"
            aria-label={`Forecast against outcome in ten groups. My model's groups run from ${pc(m[0])} to ${pc(m[1])}, the closing price's from ${pc(c[0])} to ${pc(c[1])}. Both lie near the diagonal.`}>
            {ticks.map((t, i) => (
              <g key={t} stroke="hsl(var(--border))" strokeWidth={1} fontSize={12}>
                <line x1={X(t)} x2={X(t)} y1={Y(hi)} y2={Y(lo)} /><line x1={X(lo)} x2={X(hi)} y1={Y(t)} y2={Y(t)} />
                <text x={X(t)} y={310} textAnchor={i ? "middle" : "start"} stroke="none" fill="hsl(var(--muted-foreground))">{pc(t)}</text>
                <text x={40} y={Y(t) + 4} textAnchor="end" stroke="none" fill="hsl(var(--muted-foreground))">{pc(t)}</text>
              </g>
            ))}
            <line x1={X(lo)} y1={Y(lo)} x2={X(hi)} y2={Y(hi)} stroke="hsl(var(--muted-foreground))" strokeDasharray="5 4" />
            {SERIES.map((s) => <g key={s.key}>{d.reliability[s.key].map((b) => mark(s, b))}</g>)}
            <text x={211} y={326} fontSize={12} textAnchor="middle" fill="hsl(var(--foreground))">Forecast chance</text>
            <text x={52} y={16} fontSize={12} fill="hsl(var(--foreground))">How often it happened</text>
          </svg>
        </div>
        <div className="grid content-start gap-3 text-sm leading-relaxed text-muted-foreground">
          {SERIES.map((s) => {
            const [a, b] = reach(d.reliability[s.key]);
            return (
              <div key={s.key} className="border-l-4 pl-3" style={{ borderColor: s.ink }}>
                <b className="text-foreground">{s.name}</b> ({s.key === "model" ? "circles" : "squares"})
                <span className="block">Brier score {(s.key === "model" ? d.model_brier : d.close_brier).toFixed(4)}, lower is better</span>
                <span className="block">Groups run from {pc(a)} to {pc(b)}</span>
                <span className="block">Largest miss in a group: {(100 * worstMiss(d.reliability[s.key])).toFixed(1)} points</span>
              </div>
            );
          })}
          {wider ? <p className="m-0">Both sit near the dashed line, where a forecast means what it says. The price moves further from the average and stays near the line. That is what my model lacks here.</p> : null}
        </div>
        <figcaption className="text-xs leading-relaxed md:col-span-2 text-muted-foreground">
          {d.reliability.model.length} groups of about {Math.round(d.n / d.reliability.model.length)} matches each, all held out from the fit. One sport and one market only, and the groups carry no
          interval here. Source: the scorer output in the{" "}
          <a href={githubDoc(HOLDOUT_CARD)} className="text-foreground underline underline-offset-2">public data card</a>. <SoccerFault />
        </figcaption>
      </figure>
  );
}

export function HoldoutChart() {
  return (
    <section aria-labelledby="holdout-h">
      <h2 id="holdout-h" className="scroll-mt-20 text-lg font-semibold text-foreground">One forecast, checked end to end</h2>
      <p className="m-0 mt-2 text-sm leading-relaxed text-muted-foreground">
        The question was whether a soccer match would have three goals or more. I sorted {loadHoldout().n.toLocaleString("en-US")} matches into
        ten equal groups, from the lowest forecast to the highest, and counted how often it happened in each.
      </p>
      <HoldoutFigure />
    </section>
  );
}
