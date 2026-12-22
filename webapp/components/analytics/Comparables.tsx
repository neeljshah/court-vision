// Comparables -- "Most similar in this pack" sidebar box on an entity card.
// The published five come from entity_comparables.json. NBA player profiles
// can also show a separate field omission at static export time. Only 4
// of 7 packs are covered (nba_players, nba_teams, mlb_batters, soccer); the
// caller renders this box only when the entity has an entry.
import Link from "next/link";
import { Receipt } from "./Receipt";
import type { ComparableItem } from "@/lib/analytics/showcaseData";
import type { WithoutThrees } from "@/lib/analytics/nbaSimilarity";
import { THREE_POINT_ZERO_NOTE } from "@/lib/analytics/nbaThreePoint";

export interface ComparablesProps {
  pack: string;
  fieldsUsed: string[];
  similar: ComparableItem[];
  antipode: ComparableItem;
  withoutThrees?: WithoutThrees | null;
  generatedAt?: string;
}

function humanize(field: string): string {
  return field.replace(/_/g, " ");
}

function ThreePointComparison({ result }: { result: WithoutThrees }) {
  const { retained, matches, population, asOf, fieldCount } = result;
  return (
    <details style={{ borderTop: "1px solid var(--rule)", marginTop: 12, fontSize: 13, lineHeight: 1.5 }}>
      <summary style={{ cursor: "pointer", padding: "12px 0 2px", color: "var(--ink)", fontWeight: 600 }}>
        Without three-point percentage
        <span style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 6, color: "var(--ink-2)" }}>
          <span aria-hidden="true" style={{ display: "flex", gap: 3 }}>
            {matches.map((item, i) => <span key={item.slug} style={{
              width: 11, height: 6, borderRadius: 2, background: i < retained ? "var(--accent)" : "var(--rule)",
            }} />)}
          </span>
          {retained} of {matches.length} names {retained === 1 ? "remains" : "remain"}
        </span>
      </summary>
      <p style={{ margin: "10px 0", color: "var(--ink-2)" }}>
        {THREE_POINT_ZERO_NOTE} This comparison removes three-point percentage for all {population} players, including those with recorded makes.
      </p>
      <ol aria-label="Closest matches without three-point percentage" style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {matches.map((item, i) => (
          <li key={item.slug} style={{ borderTop: "1px solid var(--rule)" }}>
            <Link href={`/analytics/players/nba_players/${item.slug}/`} prefetch={false}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", textDecoration: "none" }}>
              <span className="mono" style={{ color: "var(--ink-3)" }}>{i + 1}</span>
              <span style={{ flex: 1, overflowWrap: "anywhere", fontSize: 14 }}>
                <span style={{ textDecoration: "underline" }}>{item.name}</span>
                <span style={{ display: "block", fontSize: 12, color: item.previous ? "var(--ink-2)" : "var(--accent)" }}>
                  {item.previous ? `Previously #${item.previous}` : "New to the five"}
                </span>
              </span>
              <span className="mono" style={{ color: "var(--ink-2)" }}>{item.score.toFixed(3)}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p style={{ margin: "10px 0 4px", color: "var(--ink-2)" }}>
        Player data through {asOf}. We standardized the {fieldCount} remaining fields across the same players and ordered them by cosine similarity before rounding.
        Games, minutes and seasons still count.
      </p>
      <a href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/showcase/atlas_nba_manifest.json`} download
        style={{ display: "inline-block", textDecoration: "underline", padding: "9px 0" }}>Player data (JSON)</a>
    </details>
  );
}

export function Comparables({ pack, fieldsUsed, similar, antipode, withoutThrees, generatedAt }: ComparablesProps) {
  if (!similar.length) return null;
  const fieldsList = fieldsUsed.map(humanize).join(", ");
  return (
    <div style={{ background: "var(--paper-raised)", border: "1px solid var(--rule)", borderRadius: 10, padding: 18, boxShadow: "var(--shadow-card)", marginBottom: 20 }}>
      <h2 className="serif" style={{ fontWeight: 500, fontSize: 20, marginBottom: 10 }}>Most similar in this pack</h2>
      {similar.slice(0, 5).map((item) => (
        <Link
          key={item.slug}
          href={`/analytics/players/${pack}/${item.slug}`}
          style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "9px 0", borderBottom: "1px solid var(--rule)", fontSize: 14 }}
        >
          <span>{item.name}</span>
          <span className="mono" style={{ fontSize: 12, color: "var(--ink-3)" }}>{item.score}</span>
        </Link>
      ))}
      <div style={{ marginTop: 10, fontSize: 13, color: "var(--ink-3)" }}>
        Least alike:{" "}
        <Link href={`/analytics/players/${pack}/${antipode.slug}`} style={{ textDecoration: "underline", textUnderlineOffset: 2 }}>{antipode.name}</Link>{" "}
        <span className="mono">{antipode.score}</span>
      </div>
      <p style={{ marginTop: 10, fontSize: 12.5, color: "var(--ink-3)", lineHeight: 1.5 }}>
        Cosine similarity over {fieldsUsed.length} shared fields in this pack -- {fieldsList}. Alike in these numbers only; not a ranking, not a prediction.
      </p>
      <Receipt sourceArtifact="webapp/public/data/showcase/entity_comparables.json" asOf={generatedAt}
        dateKind="snapshot" verdict="descriptive_only" label="descriptive_only" />
      {pack === "nba_players" && withoutThrees && <ThreePointComparison result={withoutThrees} />}
    </div>
  );
}

export default Comparables;
