// SportVerdicts.tsx -- one line per sport on /games/: how that sport's pregame model
// compared with the closing price over many games. Every number comes from
// docs/evidence/CANONICAL_FIGURES.json through lib/canonicalFigures.server. Server only:
// import it by path, never through ./index (client components import that).

import { headlineFigures, verdictPhrase, CANONICAL_PATH } from "@/lib/canonicalFigures.server";
import { receiptHref } from "@/components/desk/deskExtras.server";

const signed = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(4)}`;

export function SportVerdicts({ sports }: { sports: ReadonlyArray<{ sport: string; label: string }> }) {
  const figures = headlineFigures();
  const href = receiptHref(CANONICAL_PATH);
  return (
    <section aria-labelledby="sport-verdicts" className="border border-border bg-card px-3 py-3 text-sm">
      <h2 id="sport-verdicts" className="font-semibold text-foreground">How good are these forecasts?</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        One board cannot say. This is each sport over many past games, against the closing price (the last market
        price before the start). The gap is model minus close in Brier score, an error score: above zero means the
        model was worse.
      </p>
      <ul className="mt-2 flex flex-col gap-1.5 text-xs" data-testid="sport-verdicts">
        {sports.map(({ sport, label }) => {
          const f = figures.find((row) => row.sport === sport);
          return (
            <li key={sport}>
              {f ? (
                <>
                  <span className="text-foreground">{verdictPhrase(f)}</span>
                  <span className="text-muted-foreground">
                    : {f.n?.toLocaleString("en-US")} games{f.gap != null && f.ci95
                      ? `, gap ${signed(f.gap)} (95% interval ${signed(f.ci95[0])} to ${signed(f.ci95[1])})` : ""}, as of {f.as_of}
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground">
                  {label}: no many-game comparison with the closing price is published here.
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {href ? <p className="mt-2 text-xs"><a className="underline" href={href}>Source file for these figures</a></p> : null}
    </section>
  );
}
