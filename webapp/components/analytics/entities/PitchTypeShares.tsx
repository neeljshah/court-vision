import { Receipt } from "@/components/analytics/Receipt";
import { loadCountContext } from "@/lib/analytics/countContext.server";
import { pitchTypeShares, type PitchTypeProfile } from "@/lib/analytics/pitchTypeShares";

const format = (n: number) => n.toLocaleString("en-US");

function fraction(pct: string, count: number, total: number) {
  return <td style={{ padding: "9px 0 9px 6px" }}>
    <span className="mono" style={{ fontSize: 15 }}>{pct}%</span>
    <span style={{ display: "block", color: "var(--ink-2)", fontSize: 12 }}>{format(count)} of {format(total)}</span>
  </td>;
}

export function PitchTypeShares(profile: PitchTypeProfile) {
  const data = loadCountContext();
  const result = pitchTypeShares(profile, data);
  if (!result) return null;
  const { type, pitches } = profile;
  return <details style={{ marginTop: 14, borderTop: "1px solid var(--rule)", fontSize: 14, lineHeight: 1.5 }}>
    <summary style={{ cursor: "pointer", padding: "12px 0", fontWeight: 600 }}>
      How often was {type} thrown in each count group?
    </summary>
    <p style={{ color: "var(--ink-2)", margin: "0 0 12px" }}>
      Both percentages in a row use the same {type} count. Read the first to see when {type} pitches were thrown.
      Read the second to see what share of pitches with a recorded type in that group were {type}.
    </p>
    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
      <caption className="sr-only">{type} shares by pre-pitch count group</caption>
      <thead><tr>
        <th scope="col" style={{ textAlign: "left" }}>Pitcher</th>
        <th scope="col">Of all {type}</th>
        <th scope="col">Of group</th>
      </tr></thead>
      <tbody>{result.rows.map(row => <tr key={row.label} style={{ borderTop: "1px solid var(--rule)" }}>
        <th scope="row" style={{ textAlign: "left", fontWeight: 500 }}>{row.label}</th>
        {fraction(row.share.toFixed(1), row.count, pitches)}
        {fraction(row.pct.toFixed(2), row.count, row.pitchTypeN)}
      </tr>)}</tbody>
    </table>
    <p style={{ color: "var(--ink-2)", fontSize: 13, margin: "6px 0" }}>
      The group totals exclude {format(result.missing)} pitches without a recorded type across the 2025 Statcast sample.
    </p>
    <Receipt sourceArtifact="webapp/public/data/showcase/mlb_count_leverage.json" asOf={data.asOf}
      dateKind="snapshot" label="Pitch mix by count group" verdict="descriptive_only" />
  </details>;
}
