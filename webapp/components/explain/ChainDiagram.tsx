// ChainDiagram -- the forecasting chain as a drawing: five steps in a row on a wide screen, in a
// column on a phone, with the branch for rejected ideas and the way back. Figures come in as props
// from the canonical set. The full text of each stage is FunnelDetail, further down the page.
export type ChainFigures = { purgeHours: number; embargoDays: number; games: number; noneBetter: boolean };

const n = (v: number) => v.toLocaleString("en-US");

export function ChainDiagram({ purgeHours, embargoDays, games, noneBetter }: ChainFigures) {
  const steps: { name: string; does: string; check: string }[] = [
    { name: "Collect", does: "Box scores, play-by-play and market prices, game by game.", check: "The closing price is kept apart: it is the yardstick, never an input." },
    { name: "Test ideas", does: "Each candidate signal goes through one gate.", check: `Only earlier games may train it. Games of the same team within ${purgeHours} hours and the same matchup within ${embargoDays} days are dropped.` },
    { name: "Fit", does: "Team ratings and tree models, then a recalibration step.", check: "Scored on games the fit has not seen." },
    { name: "Forecast", does: "One spread of final scores per game gives win, margin and total.", check: "The three cannot disagree, because they share one source." },
    { name: "Score", does: "The forecast is compared with the closing price.", check: `${n(games)} games in the three headline comparisons.${noneBetter ? " None scored better than the close." : ""}` },
  ];
  return (
    <section aria-labelledby="chain-h">
      <h2 id="chain-h" className="scroll-mt-20 text-lg font-semibold text-foreground">The chain in one picture</h2>
      <ol className="m-0 mt-3 grid list-none gap-6 p-0 lg:grid-cols-5" data-testid="chain">
        {steps.map((s, i) => (
          <li key={s.name} className="relative border border-border bg-card p-3 text-sm leading-relaxed text-muted-foreground">
            <h3 className="m-0 text-base font-semibold text-foreground"><span className="font-data text-xs text-muted-foreground">{i + 1}</span> {s.name}</h3>
            <p className="m-0 mt-1 text-foreground">{s.does}</p>
            <p className="m-0 mt-2 border-t border-border pt-2 text-xs leading-relaxed">{s.check}</p>
            {i < steps.length - 1 ? (
              // The arrow sits in the gap: it points down between stacked boxes and right between columns.
              <svg aria-hidden viewBox="0 0 24 24" width={24} height={24} className="absolute -bottom-6 left-1/2 -translate-x-1/2 rotate-90 lg:bottom-auto lg:left-auto lg:-right-6 lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0 lg:rotate-0">
                <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="hsl(var(--primary))" strokeWidth={2} />
              </svg>
            ) : null}
          </li>
        ))}
      </ol>
      <div className="mt-3 grid gap-3 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
        <p className="m-0 border border-dashed border-border p-3"><b className="text-foreground">Out at step 2.</b> An idea that fails is written down with its verdict and stays out of the forecast.</p>
        <p className="m-0 border border-dashed border-border p-3"><b className="text-foreground">Back to step 2.</b> A score never changes the model by itself. A change goes through the same gate, and a person has to switch it on.</p>
      </div>
      <p className="m-0 mt-2 text-xs leading-relaxed text-muted-foreground">
        What it shows: the order of the work for NBA, MLB, soccer and tennis. Its limit: the engine that runs steps 1 to 4 is private, so you can check step 5 yourself but not the others.
      </p>
    </section>
  );
}
