import type { CSSProperties } from "react";
import { Receipt } from "@/components/analytics/Receipt";
import type { Distribution, PitchCountSummary } from "@/lib/analytics/entityMeasurements";

type Props = Pick<Distribution, "label" | "rows"> & {
  summary: PitchCountSummary;
  sourceArtifact: string;
  asOf?: string;
};

const note: CSSProperties = { fontSize: 13, color: "var(--ink-2)", lineHeight: 1.5, margin: "6px 0" };
const heading: CSSProperties = { fontSize: 12, fontWeight: 500, color: "var(--ink-2)", padding: "8px 2px" };
const cell: CSSProperties = { padding: "9px 4px", fontVariantNumeric: "tabular-nums" };
const strikes = [0, 1, 2];

function Share({ value, count }: { value: number | null | undefined; count?: string }) {
  if (value == null) return <td style={cell}>
    <span aria-hidden="true">&mdash;</span><span className="sr-only">Unavailable</span>
  </td>;
  const display = `${value.toFixed(2)}%`;
  return <td className="mono" title={count ? `${count}: ${display}` : undefined} style={cell}>
    {display}
    {count && <span aria-hidden="true" style={{ display: "block", marginTop: 4, background: "var(--rule)", borderRadius: 2 }}>
      <span style={{ display: "block", height: 4, width: `${value}%`, background: "var(--accent)", borderRadius: 2 }} />
    </span>}
  </td>;
}

export function PitchCountGrid({ label, rows, summary, sourceArtifact, asOf }: Props) {
  const shares = new Map(rows.map(row => [row.key, row.share]));
  return <section style={{ marginTop: 22 }}>
    <h2 className="serif" style={{ fontWeight: 500, fontSize: 20, marginBottom: 9 }}>{label}</h2>
    <p style={note}>Each cell shows the share of all {summary.pitches.toLocaleString("en-US")} pitches of this type
      {" "}in the snapshot that came at that count. Read balls first, then strikes, before the pitch.</p>
    <table style={{ tableLayout: "fixed", width: "100%", borderCollapse: "collapse", textAlign: "center", fontSize: "clamp(11px, 3.2vw, 14px)" }}>
      <caption className="sr-only">{label} distribution</caption>
      <thead><tr style={{ borderBottom: "1px solid var(--rule-strong)" }}>
        <th scope="col" style={{ ...heading, textAlign: "left" }}>Count</th>
        {strikes.map(s => <th key={s} scope="col" style={heading}>{s} {s === 1 ? "strike" : "strikes"}</th>)}
      </tr></thead>
      <tbody>{[0, 1, 2, 3].map(balls => <tr key={balls} style={{ borderBottom: "1px solid var(--rule)" }}>
        <th scope="row" style={{ ...heading, textAlign: "left" }}>{balls} {balls === 1 ? "ball" : "balls"}</th>
        {strikes.map(s => {
          const key = `${balls}-${s}`;
          return <Share key={key} count={key} value={shares.get(key)} />;
        })}
      </tr>)}</tbody>
      <tfoot><tr style={{ background: "var(--paper-raised)", fontWeight: 600, borderTop: "1px solid var(--rule-strong)" }}>
        <th scope="row" style={{ ...heading, textAlign: "left" }}>Total</th>
        {summary.strikeTotals.map((value, s) => <Share key={s} value={value} />)}
      </tr></tfoot>
    </table>
    <p style={note}>Each total adds the four rounded shares in its column. Rounding can affect the sum.
      {rows.length < 12 && <> The source reports {rows.length} of 12 counts. A dash marks a missing share or an incomplete total.</>}</p>
    <Receipt sourceArtifact={sourceArtifact} asOf={asOf} n={summary.pitches} verdict="descriptive_only" label={`${label} distribution`} />
  </section>;
}
