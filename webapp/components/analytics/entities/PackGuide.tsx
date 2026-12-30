import type { Guide, Spread } from "./packGuides";

const BINS = 16;

/** Counts per equal-width bin; the maximum falls in the last bin. */
export function binCounts(values: number[], bins = BINS): number[] {
  const low = Math.min(...values), width = (Math.max(...values) - low) / bins || 1, counts = Array<number>(bins).fill(0);
  for (const value of values) counts[Math.min(bins - 1, Math.floor((value - low) / width))]++;
  return counts;
}

export function SpreadChart({ spread }: { spread: Spread }) {
  const { values, marked, digits } = spread, counts = binCounts(values), tallest = Math.max(...counts);
  const low = Math.min(...values), high = Math.max(...values), show = (v: number) => v.toFixed(digits);
  const at = Math.min(BINS - 1, Math.floor((marked.value - low) / ((high - low) / BINS || 1)));
  return <figure className="pl-spread">
    <figcaption>{spread.title}</figcaption>
    <svg viewBox="0 0 320 84" preserveAspectRatio="none" role="img" aria-label={`${spread.title}. ${values.length} values from ${show(low)} to ${show(high)}, ${spread.axis}. Counts from low to high in ${BINS} equal steps: ${counts.join(", ")}. ${marked.name} is at ${show(marked.value)}.`}>
      {counts.map((count, i) => count ? <rect key={i} x={i * 20 + 1} y={84 - count / tallest * 82} width="18" height={count / tallest * 82} className={i === at ? "on" : undefined} /> : null)}
    </svg>
    <div className="pl-axis"><span>{show(low)}</span><span>{show((low + high) / 2)}</span><span>{show(high)}</span></div>
    <p>{spread.axis}. n = {values.length}; the tallest bar holds {tallest}. Coloured bar: {marked.name}, {show(marked.value)}.</p>
  </figure>;
}

export function PackGuide({ guide }: { guide: Guide }) {
  return <div className="pl-guide">
    <dl>
      <div><dt>What it measures</dt><dd>{guide.measures}</dd></div>
      <div><dt>Smallest sample</dt><dd>{guide.floor}</dd></div>
      <div><dt>Worked example</dt><dd>{guide.example}</dd></div>
    </dl>
    {guide.spread && <SpreadChart spread={guide.spread} />}
  </div>;
}
