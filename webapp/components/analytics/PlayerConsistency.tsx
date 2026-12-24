import Link from "next/link";
import source from "@/public/data/showcase/nba_consistency_profiles.json";
import type { JoinItem } from "@/lib/analytics/showcaseData";
import { joinedFindingTarget } from "@/lib/analytics/related";
import { Receipt } from "./Receipt";

export type PlayerProfile = { entity: string; key_numbers: Record<string, unknown>; as_of?: string };
type Props = { profile?: PlayerProfile; item: JoinItem; count: string | null };
const method = source.methodology;
const lists = [
  { label: "Lowest variability", rows: source.most_consistent_top15 },
  { label: "Highest variability", rows: source.least_consistent_top15 },
];

function validCV(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

// The original badge was joined by name. Verify it against the atlas ID and
// the published observation before bringing any component values onto a card.
function match(profile: PlayerProfile | undefined, item: JoinItem) {
  const id = profile?.key_numbers.player_id;
  if (!profile || !Number.isSafeInteger(id) || !source.as_of || profile.as_of !== source.as_of ||
      !item.source_artifact.endsWith("/nba_consistency_profiles.json")) return null;
  const hits = lists.flatMap(list => list.rows.flatMap((row, index) =>
    row.player_id === id ? [{ row, list, index }] : []));
  if (hits.length !== 1) return null;
  const { row } = hits[0];
  if (profile.entity !== row.player_name || !validCV(row.composite_cv_shrunk) ||
      !Number.isSafeInteger(row.games) || row.games < method.min_qualifying_games_floor ||
      item.detail !== `games=${row.games}` || item.value !== `composite_cv_shrunk=${row.composite_cv_shrunk}`) return null;
  return hits[0];
}

function format(value: unknown) {
  return validCV(value) ? value.toFixed(4) : "Unavailable";
}

export function PlayerConsistency({ profile, item, count }: Props) {
  const hit = match(profile, item);
  const target = joinedFindingTarget(item.source_artifact);
  const row = hit?.row;
  const weight = row?.shrink_weight;
  const components = [
    ["Points", row?.pts_cv_shrunk],
    ["Rebounds", row?.reb_cv_shrunk],
    ["Assists", row?.ast_cv_shrunk],
  ] as const;
  return (
    <article aria-label="Game-to-game variability" style={{ background: "var(--paper-tint)", border: "1px solid var(--rule)",
      borderRadius: 10, padding: "14px 16px", color: "var(--ink-2)", fontSize: 13, lineHeight: 1.5 }}>
      <h3 style={{ fontSize: 17, color: "var(--ink)", margin: "0 0 4px" }}>Game-to-game variability</h3>
      {hit && row ? <>
        <p>{hit.list.label} list, position {hit.index + 1} of {hit.list.rows.length}. The source lists both
          extremes among {source.input_coverage.players_meeting_floor} eligible players.</p>
        <strong style={{ display: "block", marginTop: 10, fontSize: 16, color: "var(--ink)" }}>
          Composite CV {format(row.composite_cv_shrunk)}
        </strong>
        <dl aria-label="Blended coefficients of variation per 36 minutes" style={{ display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 72px), 1fr))", gap: 6, margin: "8px 0 12px" }}>
          {components.map(([label, value]) => <div key={label}>
            <dt>{label}</dt>
            <dd style={{ fontSize: validCV(value) ? 15 : 12, fontWeight: 600, margin: 0, color: "var(--ink)" }}>{format(value)}</dd>
          </div>)}
        </dl>
        <p><strong>{row.games} qualifying games.</strong> Players needed at least {method.min_qualifying_games_floor} games
          with {method.min_game_minutes_floor} or more minutes each. The source pools {source.input_coverage.seasons.join(", ")}.</p>
        <p style={{ marginTop: 8 }}>Lower values mean steadier per-36 output. Each coefficient of variation (CV)
          starts with the sample standard deviation divided by the mean. The composite gives the available blended CVs equal weight.</p>
        <p style={{ marginTop: 8 }}>{validCV(weight) && weight <= 1
          ? <>The player's own CV gets <strong>{(weight * 100).toFixed(1)}%</strong> of the weight for each stat.
            The rest comes from the average CV among qualifying players for that stat.</>
          : "Each CV includes the qualifying league average. The player weight is unavailable."}</p>
        <p style={{ marginTop: 8 }}>Small averages can inflate CVs. These historical figures do not measure skill
          or predict future games. They make no adjustment for opponent, rest, role or venue.</p>
      </> : <p>The consistency badge could not be verified against this profile and source snapshot.</p>}
      {count && <p style={{ marginTop: 8 }}>{count}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        {row && <div style={{ padding: "10px 3px" }}>
          <Receipt sourceArtifact={item.source_artifact} verdict="descriptive_only" label="Composite CV"
            value={format(row.composite_cv_shrunk)} asOf={source.as_of} n={row.games} corpus="qualifying games" />
        </div>}
        {target && <Link href={target.href} prefetch={false} style={{ display: "inline-flex", alignItems: "center",
          minHeight: 44, fontSize: 12, fontWeight: 600 }}>Read {target.kind === "analysis" ? "analysis" : "source module"}</Link>}
      </div>
    </article>
  );
}
