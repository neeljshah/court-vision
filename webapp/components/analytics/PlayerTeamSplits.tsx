import Link from "next/link";
import { normalizeEntityName } from "@/lib/analytics/askEntityIntent";
import { joinedFindingTarget } from "@/lib/analytics/related";
import source from "@/public/data/showcase/ctx_lineup_proxy.json";
import type { PlayerProfile } from "./PlayerConsistency";
import { Receipt } from "./Receipt";

const artifact = "webapp/public/data/showcase/ctx_lineup_proxy.json";
const { min_active: minActive, min_missed: minMissed } = source.floors;
type Row = typeof source.players[number];
const validRate = (value: number) => Number.isFinite(value) && value >= 0 && value <= 1;
const rate = (value: number) => validRate(value) ? `${(value * 100).toFixed(2)}%` : "Unavailable";

// entity_joins has a single slot per profile. The underlying source has
// one observation per (player_id, team_id), with different tenure windows.
export function teamSplits(profile: PlayerProfile | undefined, rows: Row[] = source.players) {
  const id = profile?.key_numbers.player_id;
  if (!profile || !Number.isSafeInteger(id) || !Array.isArray(rows)) return [];
  const matches = rows.filter(row => row?.player_id === id);
  return matches.filter(row =>
    typeof row.player_name === "string" && normalizeEntityName(row.player_name) === normalizeEntityName(profile.entity) &&
    Number.isSafeInteger(row.team_id) && typeof row.team === "string" && /^[A-Z]{3}$/.test(row.team) &&
    matches.filter(other => other.team_id === row.team_id || other.team === row.team).length === 1 &&
    Number.isSafeInteger(row.n_active) && row.n_active >= minActive &&
    Number.isSafeInteger(row.n_missed) && row.n_missed >= minMissed
  ).sort((a, b) => a.team.localeCompare(b.team));
}

export function TeamWindow({ row }: { row: Row }) {
  const { team, win_rate_active: active, win_rate_missed: missed, delta_win_rate: delta, ci95_offset: offsets } = row;
  // All three proportions are independently rounded to four decimal places.
  const valid = validRate(active) && validRate(missed) && Number.isFinite(delta) && Math.abs(delta) <= 1 &&
    Math.abs(active - missed - delta) <= 0.00015;
  const width = valid && Array.isArray(offsets) && offsets.length === 2 && Number.isFinite(offsets[1]) &&
    offsets[1] >= 0 && offsets[0] === -offsets[1] ? offsets[1] : null;
  return <section aria-label={`${team} win rates`} style={{ borderTop: "1px solid var(--rule)", marginTop: 12, paddingTop: 10 }}>
    <h4 style={{ fontWeight: 600, margin: 0, color: "var(--ink)", fontSize: 16 }}>{team}</h4>
    <dl style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, margin: "4px 0 8px" }}>
      {([["Appearance", active, row.n_active], ["No appearance", missed, row.n_missed]] as const).map(([label, value, games]) =>
        <div key={label}><dt>{label}</dt>
          <dd style={{ margin: 0 }}><strong style={{ color: "var(--ink)", display: "block", fontSize: 17 }}>{rate(value)}</strong>
            {games} games</dd>
        </div>)}
    </dl>
    <p><strong>Difference</strong>{" "}{valid ? `${delta > 0 ? "+" : ""}${(delta * 100).toFixed(2)} percentage points` : "Unavailable"}</p>
    <p>95% Wald half-width {width === null ? "unavailable" : `${(width * 100).toFixed(2)} percentage points`}.</p>
    {width !== null && [active, missed].some(value => value === 0 || value === 1) &&
      <p><strong>Use caution.</strong> A 0% or 100% rate contributes zero variance to this formula, which can make the interval too narrow.</p>}
  </section>;
}

export function PlayerTeamSplits({ profile, count }: { profile?: PlayerProfile; count: string | null }) {
  const rows = teamSplits(profile);
  const target = joinedFindingTarget(artifact);
  return <article aria-label="Team win rates by appearance" style={{ background: "var(--paper-tint)", border: "1px solid var(--rule)",
    borderRadius: 10, padding: "14px 16px", color: "var(--ink-2)", fontSize: 13, lineHeight: 1.5, fontVariantNumeric: "tabular-nums" }}>
    <h3 style={{ fontSize: 17, color: "var(--ink)", margin: "0 0 4px" }}>Team win rate with/without this player</h3>
    <p>{source.as_of}. Each split covers team games from the player's first through last appearance for the team shown.</p>
    {rows.length > 0 ? <>
      <p style={{ marginTop: 8 }}>The difference is the win rate with a recorded appearance minus the rate without one.
        Rates and differences round separately.</p>
      {rows.map(row => <TeamWindow key={row.team_id} row={row} />)}
      <p style={{ marginTop: 12 }}>Each team needs at least {minActive} games with an appearance and {minMissed} without.
        The half-width extends each way from the difference. Small samples can make this approximation unreliable.</p>
    </> : <p>No verified team records are available for this profile.</p>}
    <p style={{ marginTop: 8 }}>The log does not say why a player missed a game. Injuries, rest, opponents and replacement
      lineups can differ. These records cannot isolate a player's impact or predict future results.</p>
    {count && <p style={{ marginTop: 8 }}>{count}</p>}
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
      {rows.length > 0 && <div style={{ minWidth: 0, maxWidth: "100%", padding: "10px 3px" }}>
        <Receipt sourceArtifact={artifact} verdict="descriptive_only" label="Team win rates by appearance"
          value={rows.map(row => row.team).join(", ")} asOf={source.as_of} dateKind="window" />
      </div>}
      {target && <Link href={target.href} prefetch={false} style={{ display: "inline-flex", alignItems: "center",
        minHeight: 44, fontSize: 12, fontWeight: 600 }}>Read analysis</Link>}
    </div>
  </article>;
}
