// CardLegend.tsx -- "How to read a game card" on /games/: one line per label a snapshot
// card prints. __tests__/card-legend.test.tsx renders the published cards and fails when a
// label here is no longer on any of them. Server-safe; words only, no figure.

export const CARD_TERMS: ReadonlyArray<{ label: string; words: string }> = [
  { label: "snapshot", words: "The card was saved on the capture day. It is not live and has no final score." },
  { label: "leak-free", words: "The game was not in the data the model was fitted on." },
  { label: "prediction", words: "The side the model gave the highest probability before the game." },
  { label: "model / mkt", words: "Two probabilities for the same side: the model's, then the market's with the bookmaker's margin taken out. After them come the best price found, in American odds, and the book that offered it." },
  { label: "as of", words: "When that price was recorded." },
  { label: "proxy", words: "The price was recorded early and is not the closing price, so the card cannot be scored against the close. These rows give decimal odds, then the market's probability." },
  { label: "no team pick", words: "The model tied two outcomes, or gave another game the same numbers. Read it as no information." },
  { label: "draw price not captured", words: "The source had no price for a draw, so the market's percentages are left out." },
  { label: "open game", words: "This game has its own page. Most do not." },
];

export function CardLegend() {
  return (
    <details className="border border-border bg-card px-3 py-2 text-xs" data-testid="card-legend">
      <summary className="min-h-6 cursor-pointer py-1 font-semibold text-foreground">How to read a game card</summary>
      <dl className="grid gap-x-6 gap-y-2 py-2 sm:grid-cols-2">
        {CARD_TERMS.map((t) => (
          <div key={t.label}>
            <dt className="inline font-data text-foreground">{t.label}: </dt>
            <dd className="inline leading-relaxed text-muted-foreground">{t.words}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-border py-2 leading-relaxed text-muted-foreground">
        When the model and the market disagree, that is not a reason to pick a side: no model here
        scored better than the closing price.
      </p>
    </details>
  );
}
