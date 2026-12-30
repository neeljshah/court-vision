// Rim-deterrence leaderboard -- a transparent on/off metric: does the share
// of opponent shots at the rim drop when this player is on the floor?
// On/off bundles teammates and scheme into the delta -- this is descriptive on-court association, not isolated individual
// causation. Server component, static export, no client JS, verbatim numbers.
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { loadArtifact, type Artifact } from "@/lib/showcase.server";
import { Receipt } from "@/components/analytics/Receipt";
import { findingMetadata } from "@/lib/seo/findings.server";

import { FindingTableRegion } from "@/components/analytics/findings/FindingTableRegion";

import { FindingUnavailable } from "@/components/analytics/findings/FindingUnavailable";
import { FindingTemplate } from "@/components/analytics/findings/FindingTemplate";
import { BeforeAfterRows } from "@/components/analytics/findings/BeforeAfterRows";

export const metadata: Metadata = findingMetadata("rim-deterrence");

type Leader = {
  rank: number;
  player_name: string;
  min_on: number;
  rim_share_allowed_on: number;
  rim_share_allowed_off: number;
  delta: number;
  rim_efg_delta?: number;
};
type SeasonBlock = { season: string; n_qualified: number; min_on_floor: number; leaders: Leader[] };
type RimDeterrenceArtifact = Artifact & {
  headline?: string;
  method?: string;
  metric_definition?: string;
  seasons?: SeasonBlock[];
  observation_window?: { seasons: string[]; note: string };
  confounds?: string[];
  receipt?: { source_parquets: string[] };
};

const h1: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontWeight: 500,
  fontSize: "clamp(2rem,4vw,2.75rem)",
  lineHeight: 1.08,
  letterSpacing: "-.015em",
  color: "var(--ink)",
  marginTop: 8,
};
const lede: CSSProperties = { fontSize: 18, lineHeight: 1.6, color: "var(--ink-2)", maxWidth: 700, marginTop: 16 };
const headline: CSSProperties = {
  marginTop: 20,
  padding: "16px 20px",
  background: "var(--paper-tint)",
  borderLeft: "3px solid var(--accent)",
  borderRadius: "var(--radius-card)",
  maxWidth: 760,
  fontSize: 16,
  fontWeight: 600,
  color: "var(--ink)",
  lineHeight: 1.55,
};
const noteBox: CSSProperties = {
  marginTop: 16,
  padding: "14px 18px",
  background: "var(--paper-tint)",
  borderLeft: "2px solid var(--rule-strong)",
  borderRadius: "var(--radius-card)",
  maxWidth: 700,
  fontSize: 14,
  color: "var(--ink-2)",
  lineHeight: 1.6,
};
const sectionH: CSSProperties = { ...lede, fontSize: 21, fontWeight: 600, color: "var(--ink)", marginTop: 40 };
const th: CSSProperties = {
  textAlign: "left",
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: "var(--ink-3)",
  padding: "8px 14px",
  borderBottom: "1px solid var(--rule-strong)",
  whiteSpace: "nowrap",
};
const td: CSSProperties = {
  fontSize: 14.5,
  color: "var(--ink)",
  padding: "10px 14px",
  borderBottom: "1px solid var(--rule)",
  whiteSpace: "nowrap",
};

/** The season that the chart at the top of the page does not draw, set against the newest list. */
function SeasonChart({ block, newest }: { block: SeasonBlock; newest: SeasonBlock }) {
  const again = block.leaders.filter((r) => newest.leaders.some((x) => x.player_name === r.player_name)).length;
  const percent = (v: number) => `${v.toFixed(1)}%`;
  return (
    <BeforeAfterRows
      id={`rim-${block.season}`}
      title={`${again} of the ${block.leaders.length} players on the ${block.season} list are on the ${newest.season} list too`}
      axis="Opponent shots taken at the rim (%)"
      names={["player off the court", "player on the court"]}
      rows={block.leaders.map((r) => ({ id: r.player_name, label: r.player_name, sub: `${Math.round(r.min_on).toLocaleString()} minutes on`, from: 100 * r.rim_share_allowed_off, to: 100 * r.rim_share_allowed_on, change: 100 * r.delta }))}
      format={percent}
      formatChange={(v) => `${v.toFixed(1)} points`}
      source="rim_deterrence.json"
      caption={`The ${block.leaders.length} largest drops among ${block.n_qualified.toLocaleString()} players with at least ${block.min_on_floor.toLocaleString()} minutes in ${block.season}, largest first. Teammates and opponents are not held constant. A player can miss the other list because he did not play enough, changed team or had a smaller gap; the file does not say which. Points are percentage points. The file has no interval.`}
    />
  );
}

function SeasonTable({ block, newest }: { block: SeasonBlock; newest?: SeasonBlock }) {
  return (
    <section style={{ marginTop: 40 }}>
      <p style={sectionH}>{block.season}</p>
      <p style={{ ...lede, fontSize: 14.5, marginTop: 6, color: "var(--ink-3)" }}>
        n qualified (min_on &ge; {block.min_on_floor.toLocaleString()}) = {block.n_qualified.toLocaleString()}
      </p>
      {newest ? <SeasonChart block={block} newest={newest} /> : null}
      <FindingTableRegion label="Published measurements" style={{ marginTop: 16, overflowX: "auto", maxWidth: 760 }}>
        <table className="tnum" style={{ borderCollapse: "collapse", width: "100%", minWidth: 620 }}>
          <thead>
            <tr>
              <th scope="col" style={th}>Rank</th>
              <th scope="col" style={th}>Player</th>
              <th scope="col" style={th}>Min</th>
              <th scope="col" style={th}>Rim share on</th>
              <th scope="col" style={th}>Rim share off</th>
              <th scope="col" style={th}>Delta</th>
            </tr>
          </thead>
          <tbody>
            {block.leaders.map((r) => (
              <tr key={r.player_name}>
                <td style={td} className="mono">{r.rank}</td>
                <td style={{ ...td, fontWeight: 600 }}>{r.player_name}</td>
                <td style={td} className="mono">{r.min_on.toLocaleString()}</td>
                <td style={td} className="mono">{r.rim_share_allowed_on}</td>
                <td style={td} className="mono">{r.rim_share_allowed_off}</td>
                <td style={{ ...td, fontWeight: 600 }} className="mono">
                  {r.delta > 0 ? `+${r.delta}` : r.delta}
                </td>
              </tr>
            ))}
          </tbody>
        </table></FindingTableRegion>
    </section>
  );
}

export default function RimDeterrencePage() {
  const data = loadArtifact("rim_deterrence") as RimDeterrenceArtifact | null;

  if (!data || !data.seasons || data.seasons.length === 0) {
    return (
      <div className="wrap" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <p className="overline">Findings / Rim deterrence</p>
        <h1 style={h1}>Who bends the shot chart: a rim-deterrence leaderboard</h1>
        <FindingUnavailable artifactId="rim_deterrence" />
      </div>
    );
  }

  const win = data.observation_window;

  return (
    <FindingTemplate slug="rim-deterrence" artifact={data}>
      <p style={lede}>{data.method}</p>
      {data.metric_definition ? <p style={{ ...lede, fontSize: 14.5, color: "var(--ink-3)" }}>{data.metric_definition}</p> : null}

      <p style={headline}>{data.headline}</p>

      {data.seasons.map((block, index, all) => (
        <SeasonTable key={block.season} block={block} newest={index > 0 ? all[0] : undefined} />
      ))}

      <div style={{ marginTop: 32, maxWidth: 700 }}>
        <p style={sectionH}>What this list is not</p>
        <p style={lede}>
          We did not compare this list with any outside ranking of defenders. The order reflects who else was on
          the court as well as the player named, and it includes players with little more than the 500-minute minimum.
        </p>
      </div>

      {data.confounds ? (
        <div style={{ marginTop: 24, maxWidth: 700 }}>
          <p style={{ ...lede, fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--ink-3)", marginTop: 0, marginBottom: 8 }}>
            Confounds / notes
          </p>
          <ul style={{ ...lede, marginTop: 0, paddingLeft: 20, fontSize: 14, color: "var(--ink-2)" }}>
            {data.confounds.map((c) => (
              <li key={c}>{c}</li>
            ))}
            <li>Results describe on-court rim attempts and shooting rates in the stated observation window.</li>
          </ul>
        </div>
      ) : null}

      {win ? (
        <div style={{ marginTop: 24, maxWidth: 700 }}>
          <p style={{ ...lede, fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--ink-3)", marginTop: 0, marginBottom: 8 }}>
            Observation window
          </p>
          <p style={{ ...lede, fontSize: 14, marginTop: 0 }}>
            {win.seasons.join(", ")} -- {win.note}.
          </p>
        </div>
      ) : null}

      <div style={{ marginTop: 20 }}>
        <Receipt
          sourceArtifact="scripts/platformkit/analytics_showcase/out/rim_deterrence.json"
          asOf={data.generated_at || undefined}
          dateKind="snapshot"
          label="descriptive_only"
          verdict="descriptive_only"
        />
      </div>
    </FindingTemplate>
  );
}
