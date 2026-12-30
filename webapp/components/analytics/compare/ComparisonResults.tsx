import Link from "next/link";
import { Fragment } from "react";
import { formatMetric, formatPercentile, metricLabel, type ComparisonEntity, type ComparisonPack } from "@/lib/analytics/comparisonData";
import { matchupInsights, sharedMeasuredAxisCount } from "@/lib/analytics/matchupInsights";
import { mlbAtlasFamily } from "@/lib/analytics/mlbAtlasFamily";
import { type TennisSurface } from "@/lib/analytics/tennisSurfaceComparison";
import { TennisSurfaceComparison } from "./TennisSurfaceComparison";
import { PitchCountComparison } from "./PitchCountComparison";
import { PitchResultComparison } from "./PitchResultComparison";
import { SoccerVenueComparison } from "./SoccerVenueComparison";
import { CalibrationComparison } from "./CalibrationComparison";
import { MetricRow, MinutesLeader, ProfileHeading } from "./CompareResultParts";
import { ambiguousThreePointZero, isPlayerThreePoint, THREE_POINT_FIELD, THREE_POINT_RANK_NOTE, THREE_POINT_ZERO_NOTE } from "@/lib/analytics/nbaThreePoint";
import { PlayerMinutes } from "./PlayerMinutes";
import { TeamMeetings } from "./TeamMeetings";
import { BatterPitchSpeeds } from "./BatterPitchSpeeds";
import { ComparableContext } from "./ComparableContext";
import { sharedPercentileLadder } from "@/lib/analytics/percentileLadder";
import { PercentileBar } from "@/components/analytics/PercentileBar";
import { MLB_BATTER_PITCH_NOTE, MLB_BATTER_SUPPORT_NOTE } from "@/lib/analytics/entityObservationContext";

function publicPath(path: string): string { return `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/showcase/${path}`; }
function rankedCount(pack: ComparisonPack, field: string): number | undefined { const value = pack.nRankedByMetric?.[field]; return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : undefined; }
function pitchType(value: unknown): string { return typeof value === "string" && value.trim() ? value.trim() : "Not reported"; }

export function ComparisonResults({ pack, a, b, manifest, sport, surface, onSurfaceChange, onPairNavigate }: { onPairNavigate?: () => void; pack: ComparisonPack; a: ComparisonEntity; b: ComparisonEntity; manifest: string; sport?: string; surface: TennisSurface; onSurfaceChange: (surface: TennisSurface) => void }) {
  if (pack.key === "calibration") return <CalibrationComparison a={a} b={b} sourceHref={publicPath(manifest)} />;
  const aFamily = pack.key === "mlb_pitch" ? mlbAtlasFamily(a.sourceEntity) : undefined;
  const bFamily = pack.key === "mlb_pitch" ? mlbAtlasFamily(b.sourceEntity) : undefined;
  const mixedMlbAtlas = pack.key === "mlb_pitch" && (!aFamily || aFamily !== bFamily);
  const rawMlbAtlas = pack.key === "mlb_pitch" && !mixedMlbAtlas;
  const topPitchContext = rawMlbAtlas && (aFamily === "team" || aFamily === "count");
  const batterPitchContext = pack.key === "mlb_batters";
  const pitchTypeKey = batterPitchContext ? "top_pitch_type_seen" : "top_pitch_type";
  const pitchShareKey = `${pitchTypeKey}_pct`;
  const metricKeys = rawMlbAtlas && aFamily === "pitch_type"
    ? [...new Set([...pack.metricKeys, "velo_p10", "velo_p50", "velo_p90"])]
    : topPitchContext || batterPitchContext ? [...new Set([...pack.metricKeys.filter((key) => key !== pitchTypeKey), pitchShareKey])] : pack.metricKeys;
  const insights = matchupInsights(pack, a, b), axisCount = sharedMeasuredAxisCount(pack, a, b);
  const ladder = sharedPercentileLadder(pack, a, b);
  const uncertain = [a, b].filter(player => ambiguousThreePointZero(pack.key, THREE_POINT_FIELD, player.values[THREE_POINT_FIELD]));
  return <><div className="compare-profiles" aria-label="Compared profiles"><ProfileHeading onPairNavigate={onPairNavigate} entity={a} pack={pack.key} label="Profile A" comparables={pack.comparablesByEntity?.[a.slug]} antipode={pack.antipodeByEntity?.[a.slug]} hasPackComparables={Boolean(pack.comparablesByEntity)} /><div className="compare-versus" aria-hidden="true">vs</div><ProfileHeading onPairNavigate={onPairNavigate} entity={b} pack={pack.key} label="Profile B" comparables={pack.comparablesByEntity?.[b.slug]} antipode={pack.antipodeByEntity?.[b.slug]} hasPackComparables={Boolean(pack.comparablesByEntity)} /></div>
    <ComparableContext pack={pack} />
    {pack.key === "nba_teams" ? <TeamMeetings a={a.sourceEntity} b={b.sourceEntity} sourceHref={publicPath("nba_matchup_grid.json")} /> : null}
    {pack.key === "nba_players" ? <PlayerMinutes a={a} b={b} sourceHref={publicPath(manifest)} /> : null}
    {batterPitchContext ? <BatterPitchSpeeds a={a} b={b} sourceHref={publicPath(manifest)} /> : null}
    {batterPitchContext ? <p className="compare-note">{MLB_BATTER_SUPPORT_NOTE}</p> : null}
    {mixedMlbAtlas ? <p className="compare-empty" role="status">Choose two pitch types, two teams, or two count states to compare recorded MLB atlas values.</p> : null}
    {pack.key === "tennis" ? <TennisSurfaceComparison a={a} b={b} surface={surface} onSurfaceChange={onSurfaceChange} sourceHref={publicPath(manifest)} nRankedByMetric={pack.nRankedByMetric} /> : null}{pack.key === "soccer" ? <SoccerVenueComparison a={a} b={b} sourceHref={publicPath(manifest)} /> : null}{rawMlbAtlas ? <><PitchCountComparison a={a} b={b} sourceHref={publicPath(manifest)} /><PitchResultComparison a={a} b={b} sourceHref={publicPath(manifest)} /></> : null}
    {!mixedMlbAtlas && !rawMlbAtlas ? <><section className="compare-insights" aria-labelledby="compare-insights-title"><div className="compare-insights-heading"><div><span className="compare-section-label">Measured contrasts</span><h2 id="compare-insights-title">Largest measured differences</h2></div><span className="compare-overlap">{axisCount} {axisCount === 1 ? "measurement" : "measurements"} with published ranks for both profiles</span></div>
      <p className="compare-insights-intro">Largest percentile gaps among fields ranked for both profiles. Values stay tied to the published historical corpus.</p>
      {pack.key === "nba_players" && pack.metricKeys.includes(THREE_POINT_FIELD) && <p className="compare-insights-intro">
        {uncertain.length > 0 && <><strong>Three-point percentage excluded from gaps for {uncertain.map(player => player.name).join(" and ")}.</strong> {THREE_POINT_ZERO_NOTE} </>}
        {THREE_POINT_RANK_NOTE}
      </p>}
      {pack.key === "nba_teams" && <div className="compare-team-context">
        <p><strong>Each team leader</strong> logged the most total minutes for that team across the covered seasons.
          PRA / 36 combines the player&apos;s points, rebounds and assists per 36 minutes for that team. Ranks compare team profiles.</p>
        <p><strong>Points per game and the pace proxy</strong> cover the latest season in the sample.
          The game total covers all seasons. The pace proxy estimates possessions per team game from the box score.</p>
      </div>}
      {insights.length ? <div className="compare-insight-grid">{insights.map((insight) => { const nRanked = rankedCount(pack, insight.field); return <article className="compare-insight" key={insight.field}><div className="compare-insight-top"><strong>{insight.label}</strong><span>{Math.round(insight.gap)} pt gap</span></div><div className="compare-insight-values"><span><MinutesLeader packKey={pack.key} field={insight.field} entity={a} /><b>{insight.aValue}</b><small>{a.name} - {formatPercentile(insight.aPercentile)}</small></span><span><MinutesLeader packKey={pack.key} field={insight.field} entity={b} /><b>{insight.bValue}</b><small>{b.name} - {formatPercentile(insight.bPercentile)}</small></span></div>{nRanked ? <small className="compare-rank-context">Ranked among {nRanked} {isPlayerThreePoint(pack.key, insight.field) ? "published profiles" : "profiles with this measurement"}.</small> : null}</article>; })}</div> : <p className="compare-empty">No shared ranked measurements for this pair.</p>}</section>
    <section className="compare-ladder" aria-labelledby="compare-ladder-title">
      <div><span className="compare-section-label">Within-pack ranks</span><h2 id="compare-ladder-title">Percentile ladder</h2></div>
      <p>Gaps are measured in percentile points, largest first.</p>
      {ladder.length ? <div className="compare-ladder-list">
        {ladder.map(({ field, aPercentile, bPercentile, gap }) => {
          const nRanked = rankedCount(pack, field);
          const sides = [{ entity: a, pct: aPercentile }, { entity: b, pct: bPercentile }];
          return <article key={field}>
            <div className="compare-ladder-label"><strong>{metricLabel(field)}</strong><span>{Math.round(gap)} pt gap</span></div>
            <dl className="compare-ladder-bars">
              {sides.map(({ entity, pct }) => <Fragment key={entity.slug}>
                <dt>{entity.name}<MinutesLeader packKey={pack.key} field={field} entity={entity} includeTeam /></dt>
                <dd>
                  <b>{formatMetric(entity.values[field], field)}</b>
                  <PercentileBar pct={pct} nRanked={nRanked} published={isPlayerThreePoint(pack.key, field)} />
                </dd>
              </Fragment>)}
            </dl>
          </article>;
        })}
      </div> : <p className="compare-empty">No shared ranked axes are published for this pair.</p>}
    </section></> : null}
    {!mixedMlbAtlas ? (metricKeys.length ? <div className="compare-table-wrap"><table className="compare-table"><caption>{rawMlbAtlas ? "Published raw values" : "Published values and within-pack percentile ranks"}</caption><thead><tr><th scope="col">Metric</th><th scope="col"><span>Profile A</span>{a.name}</th><th scope="col"><span>Profile B</span>{b.name}</th></tr></thead><tbody>{metricKeys.map((key) => <Fragment key={key}>{(topPitchContext || batterPitchContext) && key === pitchShareKey ? <tr><th scope="row"><span>{batterPitchContext ? "Most-seen pitch type" : "Most common pitch type"}</span></th><td><strong>{pitchType(a.values[pitchTypeKey])}</strong></td><td><strong>{pitchType(b.values[pitchTypeKey])}</strong></td></tr> : null}<MetricRow packKey={pack.key} field={key} a={a} b={b} showRanks={!rawMlbAtlas} nRanked={rankedCount(pack, key)} /></Fragment>)}</tbody></table></div> : <p className="compare-empty">This pack has no published within-pack percentile fields, so it cannot show a ranked comparison.</p>) : null}
    <p className="compare-note">{pack.key === "mlb_pitch" ? "Raw records are shown only for same-family MLB atlas pairs. Source percentiles mix pitch types, teams, and count states, so ranks and percentile gaps are omitted." : "Percentiles are within this pack only. Higher means a higher raw measured value, never better. Corpus labels describe the years represented by the card; they are not projections."}{rawMlbAtlas && aFamily === "pitch_type" ? " Release speed P10, P50 (median), and P90 are the 10th, 50th, and 90th percentiles of recorded release speeds, excluding missing values, within each pitch type; they are not rankings across types. The number of recorded speeds is not published separately; pitch totals can include missing speeds. The source cutoff is the latest game date in the pull, not a complete observation interval." : null}</p><p className="compare-sources">Sources: <a href={publicPath(manifest)} target="_blank" rel="noreferrer">raw manifest</a>, <a href={publicPath("entity_percentiles.json")} target="_blank" rel="noreferrer">raw percentiles</a>, and <a href={publicPath("entity_comparables.json")} target="_blank" rel="noreferrer">raw comparables</a>. <Link href={sport === "nba" ? "/analytics/research/nba-matchup-profile-contrast/" : sport ? `/analytics/browse/?sport=${sport}` : "/analytics/browse/"}>More {sport === "nba" ? "NBA profile research" : "library analysis"}</Link></p>
    {topPitchContext ? <p className="compare-note">{aFamily === "team"
      ? "Most common pitch type and its share describe pitch frequency within each pitching team."
      : "The top pitch share uses all pitches within each count subset, including those without a recorded type."}</p> : null}
    {batterPitchContext ? <p className="compare-note">{MLB_BATTER_PITCH_NOTE} The most-seen pitch categories can differ between batters.</p> : null}
  </>;
}
