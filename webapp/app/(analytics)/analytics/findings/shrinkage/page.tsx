// MLB shrinkage exhibit -- a sibling honesty exhibit to mlb-leaderboards (same
// data family: statcast_fuller_v1, 2022-2023 fixed window). Renders an
// empirical-Bayes / James-Stein shrinkage: small-sample rate "leaders" regress
// toward the group mean once a beta-binomial prior is fit per group. Server
// component, static export, no client JS -- reads the staged exhibit at build
// time via the shared loadArtifact() reader and renders every number verbatim,
// never recomputed, never re-rounded (rates are published to 4dp, alpha/beta/
// kappa to 2dp; this page uses String()/raw JSX interpolation only).
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { loadArtifact, type Artifact } from "@/lib/showcase.server";
import { Receipt } from "@/components/analytics/Receipt";
import { findingMetadata } from "@/lib/seo/findings.server";

import { FindingTableRegion } from "@/components/analytics/findings/FindingTableRegion";

import { FindingUnavailable } from "@/components/analytics/findings/FindingUnavailable";
import { FindingTemplate } from "@/components/analytics/findings/FindingTemplate";
import { BeforeAfterRows } from "@/components/analytics/findings/BeforeAfterRows";
import { SHRINKAGE_ROWS } from "@/components/analytics/findings/findingSpecs";

export const metadata: Metadata = findingMetadata("shrinkage");

type Row = { name: string; n: number; raw_rate: number; shrunk_rate: number };
type RegressorRow = Row & { regression: number };
type Group = {
  key: string;
  label: string;
  n_entities: number;
  pooled_mean: number;
  alpha: number;
  beta: number;
  kappa: number;
  floor?: string;
  biggest_regressors: RegressorRow[];
  top_by_shrunk: Row[];
};

type Shrinkage = Artifact & {
  headline?: string;
  method?: string;
  observation_window?: { seasons: string; corpus_id: string; as_of: string; note: string };
  groups?: Group[];
  confounds?: string[];
};

const h1: CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 500, fontSize: "clamp(2rem,4vw,2.75rem)", lineHeight: 1.08, letterSpacing: "-.015em", color: "var(--ink)", marginTop: 8 };
const lede: CSSProperties = { fontSize: 18, lineHeight: 1.6, color: "var(--ink-2)", maxWidth: 700, marginTop: 16 };
const windowChip: CSSProperties = { marginTop: 20, display: "inline-block", padding: "8px 14px", background: "var(--paper-tint)", border: "1px solid var(--rule-strong)", borderRadius: "var(--radius-chip)", fontFamily: "var(--font-mono)", fontSize: 12.5, color: "var(--ink-2)", lineHeight: 1.5 };
const sectionLabel: CSSProperties = { fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--ink-3)", marginTop: 40, marginBottom: 0 };
const h2: CSSProperties = { fontFamily: "var(--font-display)", fontWeight: 500, fontSize: "clamp(1.3rem,2.4vw,1.6rem)", lineHeight: 1.2, color: "var(--ink)", marginTop: 8 };
const caption: CSSProperties = { fontSize: 14.5, lineHeight: 1.6, color: "var(--ink-2)", maxWidth: 700, marginTop: 8 };
const floorNote: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--ink-3)", marginTop: 4 };
const statRow: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--ink-2)", marginTop: 8 };
const th: CSSProperties = { textAlign: "left", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--ink-3)", padding: "8px 14px", borderBottom: "1px solid var(--rule-strong)", whiteSpace: "nowrap" };
const td: CSSProperties = { fontSize: 14.5, color: "var(--ink)", padding: "10px 14px", borderBottom: "1px solid var(--rule)", whiteSpace: "nowrap" };
const tableWrap: CSSProperties = { overflowX: "auto", maxWidth: 700, marginTop: 12 };
const boardHead: CSSProperties = { fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--ink-3)", marginTop: 24, marginBottom: 0 };
const noteBox: CSSProperties = { marginTop: 20, padding: "16px 18px", background: "var(--paper-tint)", borderLeft: "2px solid var(--rule-strong)", borderRadius: "var(--radius-card)", maxWidth: 700 };
const noteBody: CSSProperties = { fontSize: 14.5, lineHeight: 1.6, color: "var(--ink-2)", margin: 0 };
const confoundList: CSSProperties = { marginTop: 12, paddingLeft: 20, maxWidth: 700, fontSize: 14, lineHeight: 1.7, color: "var(--ink-3)" };

function signed(v: number): string {
  return v >= 0 ? `+${v}` : String(v);
}

const MOVERS: Record<string, { who: string; unit: string; axis: string }> = {
  umpire_ooz: { who: "umpires", unit: "pitches", axis: "Out-of-zone strike rate (%)" },
  platoon_vs_lhp: { who: "batters", unit: "plate appearances", axis: "On-base rate against left-handed pitching (%)" },
};

/** The two groups that the chart at the top of the page leaves out. */
function MoverChart({ group }: { group: Group }) {
  const words = MOVERS[group.key];
  if (!words) return null;
  const rows = group.biggest_regressors;
  const toward = rows.filter((r) => Math.abs(r.shrunk_rate - group.pooled_mean) < Math.abs(r.raw_rate - group.pooled_mean)).length;
  const largest = Math.max(...rows.map((r) => Math.abs(r.regression)));
  const percent = (v: number) => `${v.toFixed(1)}%`;
  return (
    <BeforeAfterRows
      id={`movers-${group.key}`}
      title={`${toward === rows.length ? `All ${toward}` : `${toward} of the ${rows.length}`} ${words.who} shown move toward the group average of ${percent(100 * group.pooled_mean)}, the largest by ${(100 * largest).toFixed(1)} percentage points`}
      axis={words.axis}
      names={["raw rate", "after shrinkage"]}
      reference={100 * group.pooled_mean}
      rows={rows.map((r) => ({ id: `${r.name}-${r.n}`, label: r.name, sub: `${r.n.toLocaleString()} ${words.unit}`, from: 100 * r.raw_rate, to: 100 * r.shrunk_rate, change: -100 * r.regression }))}
      format={percent}
      formatChange={(v) => `${v.toFixed(1)} points`}
      source="mlb_shrinkage.json"
      caption={`The ${rows.length} ${words.who} whose rate moves most, of ${group.n_entities.toLocaleString()} rows, largest move first. The vertical line is the group average. Chosen because they moved most; not a ranking. Points are percentage points. The file has no interval.`}
    />
  );
}

function RegressorTable({ rows, label }: { rows: RegressorRow[]; label: string }) {
  return (
    <FindingTableRegion label={`${label} biggest regressors`} style={tableWrap}>
      <table className="tnum" style={{ borderCollapse: "collapse", width: "100%", minWidth: 560 }}>
        <thead>
          <tr>
            <th scope="col" style={th}>Name</th>
            <th scope="col" style={th}>n</th>
            <th scope="col" style={th}>Raw rate</th>
            <th scope="col" style={th}>Shrunk rate</th>
            <th scope="col" style={th}>Raw minus shrunk</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.name}-${i}`}>
              <th scope="row" style={td}>{r.name}</th>
              <td style={td} className="mono">{r.n.toLocaleString()}</td>
              <td style={td} className="mono">{r.raw_rate}</td>
              <td style={{ ...td, fontWeight: 600 }} className="mono">{r.shrunk_rate}</td>
              <td style={td} className="mono">{signed(r.regression)}</td>
            </tr>
          ))}
        </tbody>
      </table></FindingTableRegion>
  );
}

function ShrunkTable({ rows, label }: { rows: Row[]; label: string }) {
  return (
    <FindingTableRegion label={`${label} shrunk leaderboard`} style={tableWrap}>
      <table className="tnum" style={{ borderCollapse: "collapse", width: "100%", minWidth: 480 }}>
        <thead>
          <tr>
            <th scope="col" style={th}>Name</th>
            <th scope="col" style={th}>n</th>
            <th scope="col" style={th}>Raw rate</th>
            <th scope="col" style={th}>Shrunk rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.name}-${i}`}>
              <th scope="row" style={td}>{r.name}</th>
              <td style={td} className="mono">{r.n.toLocaleString()}</td>
              <td style={td} className="mono">{r.raw_rate}</td>
              <td style={{ ...td, fontWeight: 600 }} className="mono">{r.shrunk_rate}</td>
            </tr>
          ))}
        </tbody>
      </table></FindingTableRegion>
  );
}

export default function ShrinkagePage() {
  const data = loadArtifact("mlb_shrinkage") as Shrinkage | null;

  if (!data || !data.groups?.length) {
    return (
      <div className="wrap" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <p className="overline">Findings / Shrinkage</p>
        <h1 style={h1}>When the leaderboard regresses to the mean</h1>
        <FindingUnavailable artifactId="mlb_shrinkage" />
      </div>
    );
  }

  const { observation_window, groups, confounds, generated_at } = data;
  const sourceArtifact = (data.source_artifact as string | undefined) || "scripts/platformkit/analytics_showcase/out/mlb_shrinkage.json";

  return (
    <FindingTemplate slug="shrinkage" artifact={data}>
      <p style={lede}>Published rates before and after empirical-Bayes shrinkage in a fixed 2022-2023 slice. Rates on either side of the pooled mean move toward it under the fitted prior.</p>

      <div style={noteBox}>
        <p style={noteBody}>
          How to read this: every rate below is pulled toward its group&apos;s pooled mean by an amount
          that depends on how few trials back it. Fit a beta-binomial prior per group (pooled mean m,
          concentration kappa = alpha + beta), then replace each raw rate with the posterior mean
          (k+alpha)/(n+alpha+beta). A row with tens of thousands of trials barely moves; a row with
          a few hundred can move a lot. This is a modeling choice &mdash; that the underlying rates are exchangeable
          draws from one shared prior &mdash; not a newly discovered truth about any one name.
        </p>
      </div>

      {observation_window ? (
        <p style={windowChip}>
          Window: {observation_window.seasons.replace("_", "-")} Statcast slice ({observation_window.corpus_id}) &mdash; {observation_window.note}.
        </p>
      ) : null}

      {groups.map((g) => (
        <div key={g.key}>
          <p style={sectionLabel}>{SHRINKAGE_ROWS[g.key] ?? g.key.replace(/_/g, " ")}</p>
          <h2 style={h2}>{g.label}</h2>
          <p style={statRow}>
            pooled mean {g.pooled_mean} &middot; kappa {g.kappa} &middot; alpha {g.alpha} &middot; beta {g.beta} &middot; {g.key === "catcher_ooz" ? `${g.n_entities.toLocaleString()} source rows; distinct catcher identities unavailable` : `${g.n_entities.toLocaleString()} rows`}
          </p>
          {g.floor ? <p style={floorNote}>floor: {g.floor}</p> : null}
          {g.key === "catcher_ooz" ? <p style={caption}>The source publishes names without catcher IDs. Repeated display names remain separate rows with their own support and rates; they cannot establish how many distinct people are represented.</p> : null}

          <p style={boardHead}>Biggest regressors</p>
          <p style={caption}>Published rows with the largest absolute gaps. Raw minus shrunk is the source-reported difference in rate units: negative means shrinkage raised the rate; positive means it lowered it. A gap of 0.01 equals one percentage point.</p>
          <MoverChart group={g} />
          <RegressorTable rows={g.biggest_regressors} label={g.label} />

          <p style={boardHead}>Leaderboard after shrinkage</p>
          <p style={caption}>Published selection ordered by shrunk rate under this fitted prior. This is not a validated ranking of skill.</p>
          <ShrunkTable rows={g.top_by_shrunk} label={g.label} />
        </div>
      ))}

      {confounds?.length ? (
        <>
          <p style={sectionLabel}>Confounds</p>
          <ul style={confoundList}>{confounds.map((c, i) => <li key={i}>{c}</li>)}</ul>
        </>
      ) : null}

      <div style={{ marginTop: 24 }}>
        <Receipt sourceArtifact={sourceArtifact} asOf={generated_at || undefined} dateKind="snapshot" label="descriptive_only" verdict="descriptive_only" />
      </div>

      <p style={{ ...lede, marginTop: 32 }}>
        Descriptive statistical exhibit only. The shrunk rate is a regularized estimate under a modeling
        assumption, not a validated forecast-quality finding.
      </p>
    </FindingTemplate>
  );
}
