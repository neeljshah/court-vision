import Link from "next/link";
import form from "@/public/data/showcase/nba_form_curves.json";
import box from "@/public/data/showcase/box_value_index.json";
import { buildNbaFormRows } from "@/lib/analytics/nbaFormEndpoints";
import { joinedFindingTarget } from "@/lib/analytics/related";
import type { JoinItem } from "@/lib/analytics/showcaseData";
import type { PlayerProfile } from "./PlayerConsistency";
import { Receipt } from "./Receipt";

type Props = { profile?: PlayerProfile; item: JoinItem; count: string | null };
const lists = [
  { key: "top_movers_risers", label: "Risers", rows: form.top_movers_risers },
  { key: "top_movers_fallers", label: "Fallers", rows: form.top_movers_fallers },
];

function minutes(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " minutes"
    : "minutes unavailable";
}

// Neither public list includes IDs. Only expand a unique, exact-name match
// that reproduces the existing badge's list, position, value and support.
function formFinding(profile: PlayerProfile, item: JoinItem) {
  if (!item.source_artifact.endsWith("/nba_form_curves.json")) return null;
  const hits = lists.flatMap(list => list.rows.flatMap((row, i) =>
    row.player_name === profile.entity ? [{ list, row, position: i + 1 }] : []));
  if (hits.length !== 1) return null;
  const { list, row, position } = hits[0];
  const data = buildNbaFormRows({ [list.key]: [row] })[0];
  if (!data || item.label !== `Form curve mover -- ${list.key} #${position}`) return null;
  const { first, last, games, qual_minutes, source_delta, endpoint_days, delta } = data.values;
  const start = data.bindingValues?.first_window_end;
  const end = data.bindingValues?.last_window_end;
  if (games === null || games < 20 || item.detail !== `n_qual_games=${games}` ||
      source_delta === null || first === null || last === null || delta === null ||
      Math.abs(source_delta - delta) > 0.001001 || endpoint_days === null ||
      typeof start !== "string" || typeof end !== "string" || (profile.as_of && end > profile.as_of)) return null;
  const value = (source_delta >= 0 ? "+" : "") + source_delta.toFixed(3);
  if (item.value !== `delta=${value}`) return null;
  return {
    label: "Published form change", value, games, corpus: "qualifying games",
    period: `ends ${start} and ${end}`,
    body: <>
      <p>Position {position} of {list.rows.length} on the {list.label} list. The source selects both extremes
        among {form.input_coverage.movers_eligible} eligible player IDs.</p>
      <dl style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, margin: "10px 0" }}>
        {([["First", start, first], ["Last", end, last]] as const).map(([label, date, score]) =>
          <div key={label}>
            <dt>{label} window ended <time style={{ display: "block" }} dateTime={date}>{date}</time></dt>
            <dd style={{ fontSize: 17, color: "var(--ink)", fontWeight: 600, margin: 0 }}>{score.toFixed(3)}</dd>
          </div>)}
      </dl>
      <p>Change equals last minus first. The source rounds each value separately.</p>
      <p style={{ marginTop: 8 }}>Each score combines box stats per 36 minutes over 10 games with at least
        8 minutes each and 120 minutes in total. Windows can overlap.</p>
      <p style={{ marginTop: 8 }}><strong>{games} qualifying games</strong> ({minutes(qual_minutes)}) across the
        full sample, including games outside these windows. The minimum was 20 games. Source seasons include {form.input_coverage.seasons.join(", ")}.</p>
      <p style={{ marginTop: 8 }}>The two scores cannot show a current streak or predict future games.
        They make no adjustment for age, role or opponents. A player's record can span multiple IDs.</p>
    </>,
  };
}

function indexFinding(profile: PlayerProfile, item: JoinItem) {
  if (!item.source_artifact.endsWith("/box_value_index.json")) return null;
  const hits = box.top_30.filter(row => row.player_name === profile.entity);
  if (hits.length !== 1) return null;
  const row = hits[0];
  const { games, rank, box_value_index_per36: score } = row;
  if (!Number.isSafeInteger(games) || games < 1 || !Number.isFinite(score) || box.top_30[rank - 1] !== row ||
      item.label !== `Box Value Index -- top_30 #${rank}` || item.detail !== `games=${games}` ||
      item.value !== `box_value_index_per36=${score}`) return null;
  const { career_games, career_minutes } = profile.key_numbers;
  const known = typeof career_games === "number" && Number.isSafeInteger(career_games) && career_games >= 0;
  const period = box.input_coverage.seasons.join(", ");
  return {
    label: "Index per 36 minutes", value: score.toFixed(3), games, corpus: "index game records", period,
    body: <>
      <p>Entry {rank} of {box.input_coverage.players_meeting_minutes_floor} with at least {box.methodology.minutes_floor_total} minutes.
        The source publishes the top {box.top_30.length} entries across {period}.</p>
      <p style={{ marginTop: 8 }}><strong>Index</strong> / {games} game records, {minutes(row.total_min)}.</p>
      <p><strong>Profile</strong> / {known ? `${career_games} games` : "game count unavailable"}, {minutes(career_minutes)}.</p>
      <p style={{ marginTop: 8 }}>{known && career_games !== games && <strong>The counts differ. </strong>}
        The index counts records by player ID and name. The profile counts games with minutes played by ID.
        Alternate spellings can split one player across entries. The rank applies only to this entry.</p>
      <p style={{ marginTop: 8 }}>The index uses fixed weights for box score stats. Only steals and blocks
        represent defense. It makes no adjustment for pace, position or team record and cannot isolate player impact.</p>
    </>,
  };
}

export function PlayerBoxFinding({ profile, item, count }: Props) {
  const isForm = item.key === "form_curve_badge";
  const title = isForm ? "Change in 10-game form" : "Box Value Index";
  const finding = profile && (isForm ? formFinding(profile, item) : indexFinding(profile, item));
  const target = joinedFindingTarget(item.source_artifact);
  return (
    <article aria-label={title} style={{ background: "var(--paper-tint)", border: "1px solid var(--rule)",
      borderRadius: 10, padding: "14px 16px", color: "var(--ink-2)", fontSize: 13, lineHeight: 1.5, fontVariantNumeric: "tabular-nums" }}>
      <h3 style={{ fontSize: 17, color: "var(--ink)", margin: "0 0 4px" }}>{title}</h3>
      {finding ? <>
        <p style={{ fontSize: 15, color: "var(--ink)", marginBottom: 6 }}>{finding.label} <strong>{finding.value}</strong></p>
        {finding.body}
      </> : <p>This badge could not be verified against the profile and source snapshot.</p>}
      {count && <p style={{ marginTop: 8 }}>{count}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        {finding && <div style={{ minWidth: 0, maxWidth: "100%", padding: "10px 3px" }}>
          <Receipt sourceArtifact={item.source_artifact} verdict="descriptive_only" label={finding.label}
            value={finding.value} n={finding.games} corpus={finding.corpus} asOf={finding.period} dateKind="window" />
        </div>}
        {target && <Link href={target.href} prefetch={false} style={{ display: "inline-flex", alignItems: "center",
          minHeight: 44, fontSize: 12, fontWeight: 600 }}>Read {target.kind === "analysis" ? "analysis" : "source module"}</Link>}
      </div>
    </article>
  );
}
