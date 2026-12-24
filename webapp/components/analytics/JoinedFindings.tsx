// JoinedFindings -- renders entity_joins.json items on an entity card: measured
// figures joined in from other already-committed analytics modules, not new
// computation. Server component, no client JS: every item is static per build,
// same as the rest of the entity page. Supporting evidence, so it renders BELOW
// the Scout note / "what stands out" / reading note, never above them.
import { Receipt } from "./Receipt";
import Link from "next/link";
import { joinedFindingTarget } from "@/lib/analytics/related";
import type { JoinItem } from "@/lib/analytics/showcaseData";
import { scheduleFatigueNotice } from "@/lib/analytics/dataIntegrity";
import { DataIntegrityNotice } from "./DataIntegrityNotice";
import lineup from "@/public/data/showcase/ctx_lineup_proxy.json";
import { PlayerConsistency, type PlayerProfile } from "./PlayerConsistency";
import form from "@/public/data/showcase/nba_form_curves.json";
import box from "@/public/data/showcase/box_value_index.json";

export interface JoinedFindingsProps {
  pack: string;
  items: JoinItem[];
  coverage: Record<string, number>;
  profilesWithFindings?: number;
  profile?: PlayerProfile;
}

function playerCount(count: number | undefined, total: number, description: string) {
  if (!Number.isSafeInteger(total) || count === undefined || !Number.isSafeInteger(count) || count < 1 || count > total) return null;
  return `${count} of ${total} player profiles ${description}.`;
}

function sourceSeasons(seasons: string[] | undefined) {
  return seasons?.length ? `Source seasons include ${seasons.join(", ")}.` : null;
}

// The join keys and coverage keys differ for the team split and form lists.
function playerFinding(key: string, coverage: Record<string, number>) {
  const total = coverage.n_in_pack;
  switch (key) {
    case "ctx_lineup_proxy":
      return {
        count: playerCount(coverage.with_without, total, "show a team split"),
        context: `${lineup.as_of ? lineup.as_of + ". " : ""}The split covers the games from the player's first through last appearance for the team shown.`,
      };
    case "form_curve_badge":
      return {
        count: playerCount(coverage.form_badge, total, "have a form badge across the risers and fallers lists"),
        context: sourceSeasons(form.input_coverage?.seasons),
      };
    case "box_value_badge":
      return {
        count: playerCount(coverage.box_value_badge, total, "have a box value badge"),
        context: sourceSeasons(box.input_coverage?.seasons),
      };
    default:
      return null;
  }
}

function coverageLine(pack: string, coverage: Record<string, number>, profilesWithFindings?: number): string | null {
  const n = coverage.n_in_pack;
  if (!n) return null;
  if (pack === "nba_teams") {
    const joinCount = Object.keys(coverage).filter((k) => k !== "n_in_pack").length;
    return `All ${n} team cards carry these ${joinCount} joins.`;
  }
  if (pack === "nba_players") {
    return playerCount(profilesWithFindings, n, "show at least one finding");
  }
  return `Joined onto ${n} cards in this pack.`;
}

export function JoinedFindings({ pack, items, coverage, profilesWithFindings, profile }: JoinedFindingsProps) {
  if (!items.length) return null;
  const line = coverageLine(pack, coverage, profilesWithFindings);
  const players = pack === "nba_players";
  return (
    <section style={{ marginTop: 28 }}>
      <h2 className="serif" style={{ fontWeight: 500, fontSize: 20, marginBottom: 6 }}>
        Also measured elsewhere
      </h2>
      {line || players ? (
        <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--ink-3)" }}>
          {line}
          {players && <> Profiles can appear in several counts.{" "}
            {items.some(item => item.key.endsWith("_badge")) && "Badges match source lists by exact name, so alternate spellings can be missed. "}
            <a href={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/showcase/entity_joins.json`} download>Coverage data (JSON)</a>
          </>}
        </p>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {items.map((item) => {
          if (players && item.key === "consistency_badge") {
            const count = playerCount(coverage.consistency_badge, coverage.n_in_pack, "have a consistency badge across the two lists");
            return <PlayerConsistency key={item.key} item={item} profile={profile} count={count} />;
          }
          const target = joinedFindingTarget(item.source_artifact);
          const finding = players ? playerFinding(item.key, coverage) : null;
          const withheld = item.key === "schedule_fatigue_tax";
          const displayedValue = withheld ? "ORtg estimate withheld" : item.value;
          const splitAt = players ? displayedValue.indexOf("=") + 1 : 0;
          return (
          <div
            key={item.key}
            style={{ background: "var(--paper-tint)", border: "1px solid var(--rule)", borderRadius: 10, padding: "14px 16px" }}
          >
            <div style={{ fontSize: 12, color: "var(--ink-3)", textTransform: "uppercase", letterSpacing: ".05em", fontWeight: 600 }}>
              {item.label}
            </div>
            <div style={{ fontWeight: 600, fontSize: "1.05rem", lineHeight: 1.3, margin: "8px 0 6px", color: "var(--ink)", overflowWrap: "anywhere" }}>
              {splitAt ? <>{displayedValue.slice(0, splitAt)}<wbr />{displayedValue.slice(splitAt)}</> : displayedValue}
            </div>
            {item.detail && !withheld ? (
              <div style={{ fontSize: 12.5, color: "var(--ink-3)", marginBottom: 8 }}>{item.detail}</div>
            ) : null}
            {(finding?.count || finding?.context) && <p style={{ fontSize: 13, lineHeight: 1.5, color: "var(--ink-2)", marginBottom: 8 }}>
              {finding.count && <strong>{finding.count} </strong>}
              {finding.context}
            </p>}
            {/* The confound is the whole point of this section: always visible, never
                behind a hover, and never truncated. */}
            <div style={{ fontSize: 12.5, color: "var(--ink-3)", lineHeight: 1.5, marginBottom: 8 }}>
              {withheld ? "The historical value is under review. Read the analysis for the published schedule counts and frequencies." : item.confound}
            </div>
            {withheld && <DataIntegrityNotice notices={[scheduleFatigueNotice]} />}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
              {/* Reserve the receipt's negative-margin hit area before actions wrap. */}
              <div style={{ minWidth: 0, maxWidth: "100%", padding: "10px 3px" }}>
                <Receipt sourceArtifact={item.source_artifact} verdict="descriptive_only" label={withheld ? "historical source" : "descriptive_only"} value={displayedValue} />
              </div>
              {target ? <Link href={target.href} prefetch={false} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontSize: 12, fontWeight: 600 }}>Read {target.kind === "analysis" ? "analysis" : "source module"}</Link> : null}
            </div>
          </div>
          );
        })}
      </div>
    </section>
  );
}

export default JoinedFindings;
