// StartHere.tsx -- two blocks for the /analytics/ index, both read from published files at build time.
// StartFindings: the three findings that rest on the most distinct games or matches. RejectedStrip:
// how many recorded tests ended in a rejection. Server components.
import Link from "next/link";
import { FINDING_SPECS } from "./findings/findingSpecs";
import { findingAsOf } from "./findings/FindingTemplate";
import { loadArtifact } from "@/lib/showcase.server";

const n = (x: number) => x.toLocaleString("en-US");

/** Findings whose artifact publishes a count of distinct games or matches, largest first. */
export function largestFindings(limit = 3) {
  return Object.entries(FINDING_SPECS).flatMap(([slug, spec]) => {
    const artifact = loadArtifact(spec.artifactId);
    const games = artifact && spec.games?.(artifact);
    return artifact && games ? [{ slug, title: spec.title, found: spec.claim, games, asOf: findingAsOf(artifact) }] : [];
  }).sort((a, b) => b.games - a.games).slice(0, limit);
}

export function StartFindings() {
  return (
    <section aria-labelledby="start-findings" style={{ marginTop: 28 }}>
      <h2 id="start-findings" className="serif" style={{ fontWeight: 500, fontSize: 24 }}>Start with these three findings</h2>
      <p style={{ maxWidth: 680, marginTop: 6, fontSize: 14, lineHeight: 1.5, color: "var(--ink-2)" }}>
        Picked by a rule, not by taste: the three findings that rest on the most separate games or matches. Findings whose files count only rows are left out.
      </p>
      <ol style={{ listStyle: "none", margin: "12px 0 0", padding: 0, display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
        {largestFindings().map((f) => (
          <li key={f.slug} style={{ border: "1px solid var(--rule)", borderRadius: "var(--radius-card)", padding: 16 }}>
            <Link href={`/analytics/findings/${f.slug}/`} prefetch={false} style={{ fontWeight: 600 }}>{f.title}</Link>
            <p style={{ margin: "6px 0", fontSize: 14, lineHeight: 1.5, color: "var(--ink-2)" }}>{f.found}</p>
            <p className="mono" style={{ margin: 0, fontSize: 12, color: "var(--ink-3)" }}>{n(f.games)} games or matches{f.asOf ? `, file dated ${f.asOf}` : ""}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

type Graveyard = { full_history_row_count: number; reject_row_count: number; latest_per_signal_graveyard_count: number; rejects_by_reason_category: Record<string, number>; cumulative_rejects_over_time: { date: string }[] };

export function RejectedStrip() {
  const g = loadArtifact("reject_graveyard") as unknown as Graveyard | null;
  if (!g) return null;
  const figures: [number, string][] = [
    [g.full_history_row_count, "test results recorded, repeats included"],
    [g.reject_row_count, `of them rejections, ${n(g.rejects_by_reason_category.asof_reclaim_sweep)} from one bulk re-check`],
    [g.latest_per_signal_graveyard_count, "separate ideas whose latest result is a rejection"],
  ];
  return (
    <div data-testid="rejected-strip" style={{ marginTop: 12, padding: 16, border: "1px solid var(--rule)", borderRadius: "var(--radius-card)", background: "var(--paper-tint)" }}>
      <dl style={{ margin: 0, display: "grid", gap: "12px 28px", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))" }}>
        {figures.map(([value, label]) => (
          <div key={label} style={{ display: "flex", flexDirection: "column-reverse", justifyContent: "flex-end" }}>
            <dt style={{ fontSize: 14, lineHeight: 1.5, color: "var(--ink-2)" }}>{label}</dt>
            <dd className="mono" style={{ margin: 0, fontSize: 24 }}>{n(value)}</dd>
          </div>
        ))}
      </dl>
      <p style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.5, color: "var(--ink-2)" }}>
        Last rejection recorded {g.cumulative_rejects_over_time.at(-1)?.date}. Passing one test here is not a release.{" "}
        <Link href="/analytics/m/reject_graveyard/" prefetch={false}>See the counts by reason and sport</Link>
      </p>
    </div>
  );
}
