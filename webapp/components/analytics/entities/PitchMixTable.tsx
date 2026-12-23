import type { CSSProperties } from "react";
import { Receipt } from "@/components/analytics/Receipt";
import type { Distribution, PitchMix } from "@/lib/analytics/entityMeasurements";
import { PitchTypeShares } from "./PitchTypeShares";

type Props = Pick<Distribution, "label" | "rows"> & {
  mix: PitchMix;
  sourceArtifact: string;
  asOf?: string;
};

const note: CSSProperties = { fontSize: 13, lineHeight: 1.5, color: "var(--ink-2)", margin: "6px 0" };

export function PitchMixTable({ label, rows, mix, sourceArtifact, asOf }: Props) {
  const shares = new Map(rows.map(row => [row.key, row.share]));
  const { categories, pitches, outcome } = mix;
  return <section style={{ marginTop: 22 }}>
    <h2 className="serif" style={{ fontSize: 20, fontWeight: 500, marginBottom: 9 }}>{label}</h2>
    <p style={note}>
      {pitches ? `Share of all ${pitches.toLocaleString("en-US")} pitches in this profile.` : "Pitch count unavailable."}
      {" "}Each bar runs from 0% to 100%. Shares are rounded separately.
    </p>
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
      <caption className="sr-only">{label} distribution</caption>
      <tbody>{categories.map(([key, name]) => {
        const share = shares.get(key);
        return <tr key={key} style={{ borderBottom: "1px solid var(--rule)" }}>
          <th scope="row" style={{ textAlign: "left", fontWeight: 500, padding: "9px 10px 9px 0", width: "30%" }}>{name}</th>
          <td style={{ textAlign: "right" }}>
            {share === undefined ? <span style={{ color: "var(--ink-2)", fontSize: 13 }}>Unavailable</span> :
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span aria-hidden="true" style={{ flex: 1, background: "var(--rule)", borderRadius: 3 }}>
                  <span style={{ display: "block", width: `${share}%`, height: 7, borderRadius: 3, background: "var(--accent)" }} />
                </span>
                <span className="mono" style={{ minWidth: "6ch" }}>{share.toFixed(1)}%</span>
              </span>}
          </td>
        </tr>;
      })}</tbody>
    </table>
    <p style={note}>{outcome
      ? "Statcast groups called strikes, swinging strikes and fouls under Strike. This snapshot cannot separate them."
      : "The count is measured before the pitch. The pitcher is ahead when strikes outnumber balls and behind when balls outnumber strikes."}</p>
    <Receipt sourceArtifact={sourceArtifact} asOf={asOf} n={pitches} verdict="descriptive_only" label={`${label} distribution`} />
    {mix.pitchType && pitches && <PitchTypeShares type={mix.pitchType} pitches={pitches} shares={shares} asOf={asOf} />}
  </section>;
}
