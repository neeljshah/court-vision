// StartHere.tsx -- two blocks for the /analytics/ index, both read from published files at build time.
// StartFindings: the three findings that rest on the most distinct games or matches. RejectedStrip:
// how many recorded tests ended in a reject or a defer, as a card of the results band. Server components.
import Link from "next/link";
import { FINDING_NUMBERS } from "./findings/findingNumbers";
import { FINDING_SPECS } from "./findings/findingSpecs";
import { findingAsOf } from "./findings/FindingTemplate";
import { loadArtifact } from "@/lib/showcase.server";

const n = (x: number) => x.toLocaleString("en-US");

/** Findings whose artifact publishes a count of distinct games or matches, largest first. */
export function largestFindings(limit = 3) {
  return Object.entries(FINDING_SPECS).flatMap(([slug, spec]) => {
    const artifact = loadArtifact(spec.artifactId);
    const games = artifact && spec.games?.(artifact);
    return artifact && games ? [{ slug, title: spec.title, found: spec.claim, numbers: FINDING_NUMBERS[slug]?.(artifact), games, asOf: findingAsOf(artifact) }] : [];
  }).sort((a, b) => b.games - a.games).slice(0, limit);
}

export function StartFindings() {
  return (
    <section id="start" aria-labelledby="start-findings" className="an-section">
      <h2 id="start-findings">Start with these three findings</h2>
      <p className="an-lede">
        Picked by a rule, not by taste: the three findings that rest on the most separate games or matches. Findings whose files count only rows are left out.
      </p>
      <ol className="an-cards">
        {largestFindings().map((f) => (
          <li key={f.slug} className="an-card">
            <Link href={`/analytics/findings/${f.slug}/`} prefetch={false}>{f.title}</Link>
            <p>{f.found}</p>
            {f.numbers ? <p>{f.numbers}</p> : null}
            <p className="an-meta">{n(f.games)} games or matches{f.asOf ? `, file dated ${f.asOf}` : ""}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

type Graveyard = { full_history_row_count: number; reject_row_count: number; latest_per_signal_graveyard_count: number; rejects_by_reason_category: Record<string, number>; cumulative_rejects_over_time: { date: string }[] };

/** The recorded tests as one bar in three parts, a card of the results band (IndexResults.tsx). */
export function RejectedStrip() {
  const g = loadArtifact("reject_graveyard") as unknown as Graveyard | null;
  if (!g) return null;
  const all = g.full_history_row_count;
  const bulk = g.rejects_by_reason_category.asof_reclaim_sweep;
  const parts: [string, number, string][] = [
    ["var(--series-1)", bulk, "rejected in one bulk re-check"],
    ["var(--series-2)", g.reject_row_count - bulk, "rejected or deferred in separate tests"],
    ["var(--null)", all - g.reject_row_count, "any other result, passes included"],
  ];
  return (
    <article className="an-panel" data-testid="rejected-strip" aria-labelledby="res-tests">
      <h3 id="res-tests">{n(g.reject_row_count)} of {n(all)} recorded tests of new ideas ended in a reject or a defer</h3>
      <p className="an-text">
        The tests cover fewer ideas than that, because many were run again: {n(g.latest_per_signal_graveyard_count)} separate ideas have one of these as their latest result. A defer is a decision put off. Passing one test here is not a release.
      </p>
      <div className="an-stack" aria-hidden="true">
        {parts.map(([color, value, label]) => <i key={label} style={{ width: `${(value / all) * 100}%`, background: color }} />)}
      </div>
      <ul className="an-key">
        {parts.map(([color, value, label]) => <li key={label}><i aria-hidden="true" style={{ background: color }} /><b>{n(value)}</b> {label}</li>)}
      </ul>
      <p className="an-meta">{n(all)} recorded results, repeats included. Last rejection recorded {g.cumulative_rejects_over_time.at(-1)?.date}.</p>
      <p className="an-more"><Link href="/analytics/m/reject_graveyard/" prefetch={false}>The counts by reason and sport</Link></p>
    </article>
  );
}
