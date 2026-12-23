import Link from "next/link";
import type { MouseEvent } from "react";
import { ambiguousThreePointZero } from "@/lib/analytics/nbaThreePoint";
import { formatMetric, formatPercentile, metricLabel, metricUnit, type ComparisonComparable, type ComparisonEntity } from "@/lib/analytics/comparisonData";

function displayDate(value?: string): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:/.test(value) ? value.slice(0, 10) : value;
}

type PairNavigation = { onPairNavigate?: () => void };

function PairAction({ entity, comparable, pack, onPairNavigate }: PairNavigation & {
  entity: ComparisonEntity; comparable: ComparisonComparable; pack: string;
}) {
  function select(event: MouseEvent<HTMLAnchorElement>) {
    if (!onPairNavigate || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (event.currentTarget.target && event.currentTarget.target !== "_self") return;
    event.preventDefault();
    const url = new URL(window.location.href);
    url.searchParams.set("pack", pack);
    url.searchParams.set("a", entity.slug);
    url.searchParams.set("b", comparable.slug);
    if (url.href !== window.location.href) window.history.pushState(window.history.state, "", url);
    // Same-page pushes do not fire popstate. Apply the new pair immediately.
    onPairNavigate();
  }

  return <Link className="compare-pair-action" prefetch={false} onClick={select}
    aria-label={`Compare with ${entity.name} (${comparable.name})`}
    href={`/analytics/compare?pack=${pack}&a=${entity.slug}&b=${comparable.slug}`}>
    Compare with {entity.name}
  </Link>;
}

export function ProfileHeading({ entity, pack, label, comparables, antipode, hasPackComparables, onPairNavigate }: PairNavigation & { entity: ComparisonEntity; pack: string; label: string; comparables?: ComparisonComparable[]; antipode?: ComparisonComparable; hasPackComparables: boolean }) {
  const asOf = displayDate(entity.asOf);
  return <article className="compare-profile"><span className="compare-profile-label">{label}</span><div className="compare-monogram" aria-hidden="true">{entity.name.slice(0, 1)}</div><h2><Link prefetch={false} href={`/analytics/players/${pack}/${entity.slug}`}>{entity.name}</Link></h2><p>{asOf ? `${asOf === entity.asOf ? "As of" : "Calculated"} ${asOf}` : "No published as-of date"}</p>{entity.floors || entity.status ? <details className="compare-profile-evidence"><summary>Published evidence</summary>{entity.floors ? <p><b>Floors:</b> {entity.floors}</p> : null}{entity.status ? <p><b>Status:</b> {entity.status}</p> : null}</details> : null}<div className="compare-comparables"><span>Closest comparables</span>{comparables?.length ? <ul>{comparables.slice(0, 5).map((item) => <li key={item.slug}><span><Link prefetch={false} href={`/analytics/players/${pack}/${item.slug}`}>{item.name}</Link><b>{item.score.toFixed(3)}</b></span><PairAction entity={entity} comparable={item} pack={pack} onPairNavigate={onPairNavigate} /></li>)}</ul> : <p>{hasPackComparables ? "No published comparable profiles for this profile." : "This pack has no published comparable profiles."}</p>}{antipode ? <div className="compare-antipode"><span>Most distant profile</span><div><Link prefetch={false} href={`/analytics/players/${pack}/${antipode.slug}`}>{antipode.name}</Link><b>{antipode.score.toFixed(3)}</b></div><PairAction entity={entity} comparable={antipode} pack={pack} onPairNavigate={onPairNavigate} /></div> : null}</div></article>;
}

type Measurement = { packKey: string; field: string; entity: ComparisonEntity };

export function MinutesLeader({ packKey, field, entity, includeTeam }: Measurement & { includeTeam?: boolean }) {
  if (packKey !== "nba_teams" || (field !== "top_contributor_minutes" && field !== "top_contributor_pra_per36")) return null;
  const raw = entity.values.top_contributor;
  const name = typeof raw === "string" && raw.trim() ? raw.trim() : "Name not reported";
  return <small className="compare-team-leader">{includeTeam && entity.sourceEntity ? entity.sourceEntity + " / " : ""}{name}</small>;
}

export function MetricRow({ packKey, field, a, b, showRanks = true, nRanked }: {
  packKey: string; field: string; a: ComparisonEntity; b: ComparisonEntity; showRanks?: boolean; nRanked?: number;
}) {
  const unit = metricUnit(field);
  return <tr>
    <th scope="row"><span>{metricLabel(field)}</span>{unit ? <small>{unit}</small> : null}</th>
    <MetricCell packKey={packKey} entity={a} field={field} showRank={showRanks} nRanked={nRanked} />
    <MetricCell packKey={packKey} entity={b} field={field} showRank={showRanks} nRanked={nRanked} />
  </tr>;
}

function MetricCell({ packKey, entity, field, showRank, nRanked }: Measurement & { showRank: boolean; nRanked?: number }) {
  const value = entity.values[field];
  if (ambiguousThreePointZero(packKey, field, value)) {
    return <td><strong>{formatMetric(value, field)}</strong><small className="compare-rank-context">Atlas value</small>
      <span className="compare-rank">Attempts unknown</span></td>;
  }
  const percentile = entity.percentiles[field];
  const raw = typeof value === "number" && Number.isFinite(value);
  const rank = typeof percentile === "number" && Number.isFinite(percentile) && percentile >= 0 && percentile <= 100 ? percentile : undefined;
  const formattedRank = formatPercentile(percentile);
  const ranked = showRank && raw && rank !== undefined && nRanked !== undefined;
  return <td>
    <MinutesLeader packKey={packKey} field={field} entity={entity} />
    <strong>{formatMetric(value, field)}</strong>{ranked ? <><span className="compare-rank">{formattedRank}</span><small className="compare-rank-context">Ranked among {nRanked} profiles</small><span className="compare-bar" role="img" aria-label={`${formattedRank} visual bar`}><i aria-hidden="true" style={{ width: `${rank}%` }} /></span></> : showRank ? <span className="compare-rank">Not ranked</span> : null}</td>;
}
