// FigureBand -- two to four large figures in a row near the top of a page of text. Values are passed
// in from a data file by the page; the note carries the sample and the date. Tokens only.
export type BandItem = { value: string; text: string };

export function FigureBand({ label, items, note }: { label: string; items: BandItem[]; note: string }) {
  return (
    <figure aria-label={label} className="m-0 border border-border bg-card p-4" data-testid="figure-band">
      <dl className="m-0 grid gap-4 sm:grid-cols-3">
        {items.map((it) => (
          <div key={it.text} className="flex flex-col-reverse justify-end border-l-2 border-border pl-3">
            <dt className="text-sm leading-snug text-muted-foreground">{it.text}</dt>
            <dd className="m-0 whitespace-nowrap font-data text-2xl font-semibold tabular text-foreground">{it.value}</dd>
          </div>
        ))}
      </dl>
      <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">{note}</figcaption>
    </figure>
  );
}
